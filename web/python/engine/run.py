from datetime import datetime, timezone
import json
from typing import Any
from urllib.parse import urlparse
from bson import ObjectId
from openai.types.chat import (
    ChatCompletionAssistantMessageParam,
    ChatCompletionMessageFunctionToolCall,
    ChatCompletionMessageParam,
    ChatCompletionSystemMessageParam,
    ChatCompletionToolMessageParam,
    ChatCompletionMessageFunctionToolCallParam,
)

from extract import run_extract_page
from helper import normalize_domain, strip_think_blocks
from llm import VLLM_MODEL, llm_client
from web import run_web_search


def _extract_urls(text: str, telemetry_list: list[dict[str, Any]]) -> list[str]:
    urls: list[str] = []
    seen: set[str] = set()

    def add_url(raw: str | None) -> None:
        if not raw or not isinstance(raw, str):
            return
        cleaned = raw.strip().rstrip(".,);]}>\"'")
        if cleaned.startswith(("http://", "https://")) and cleaned not in seen:
            seen.add(cleaned)
            urls.append(cleaned)

    import re

    for match in re.findall(r"https?://[^\s\]\)\"'>]+", text or ""):
        add_url(match)

    for tel in telemetry_list:
        if not isinstance(tel, dict):
            continue
        add_url(tel.get("url"))
        for item in tel.get("results") or []:
            if isinstance(item, dict):
                add_url(item.get("url"))

    return urls


def _url_matches_domain(url: str, target_domain: str | None) -> bool:
    if not target_domain:
        return False
    host = (urlparse(url).hostname or "").lower().removeprefix("www.")
    norm_target = target_domain.lower().removeprefix("www.")
    return host == norm_target or host.endswith(f".{norm_target}")


def build_system_prompt() -> str:
    now = datetime.now(timezone.utc)
    today_str = now.strftime("%B %d, %Y")
    return f"""You are a helpful AI assistant equipped with `web_search` and `fetch_page` tools.
Current date: {today_str}.

Guidelines:
- `web_search` uses keyword/phrase search (like a search engine, not a full sentence). Keep queries short, specific, and free of outdated year assumptions—use the current year ({now.year}) when recency matters.
- Use `fetch_page` with a clear `topic` when a search result looks promising and you need deeper details.
- Cite sources inline using exact URLs from your `web_search` or `fetch_page` results (e.g., `[Source Name](https://...)` or `https://...`) for factual claims, stats, or recommendations drawn from them.
- Never invent, guess, or modify URLs; only use URLs returned by your tools, and omit citations for general knowledge not tied to a retrieved source.
- Answer clearly and concisely based on the sources you gather, noting trade-offs or uncertainty rather than declaring a single "best" product unconditionally."""


def execute_agent_run(
    *,
    db: Any,
    question: str,
    target_url: str | None = None,
    target_domain: str | None = None,
    tools: list[Any],
    max_steps: int = 8,
    max_tool_text_chars: int = 5000,
    scan_id: str | None = None,
    prompt_id: str | None = None,
    engine: str | None = None,
) -> tuple[str, str, list[str], int | None, int]:
    """Creates a run in `db.runs`, logs steps in `db.steps`, and returns:
    (run_id, final_answer, cited_urls, rank_position, step_count)
    """
    system_prompt = build_system_prompt()
    resolved_domain = target_domain or normalize_domain(target_url)
    now = datetime.now(timezone.utc)

    run_doc: dict[str, Any] = {
        "target_url": target_url,
        "target_domain": resolved_domain,
        "question": question,
        "model": VLLM_MODEL,
        "status": "running",
        "final_answer": None,
        "step_count": 0,
        "error": None,
        "created_at": now,
        "completed_at": None,
    }
    if scan_id is not None:
        run_doc["scan_id"] = scan_id
    if prompt_id is not None:
        run_doc["prompt_id"] = prompt_id
    if engine is not None:
        run_doc["engine"] = engine

    run_oid: ObjectId = db.runs.insert_one(run_doc).inserted_id
    run_id = str(run_oid)

    messages: list[ChatCompletionMessageParam] = [
        ChatCompletionSystemMessageParam(role="system", content=system_prompt),
        {"role": "user", "content": question},
    ]

    telemetries: list[dict[str, Any]] = []
    seq = 0
    final_answer = ""

    try:
        for _ in range(max_steps):
            response = llm_client.chat.completions.create(
                model=VLLM_MODEL,
                messages=messages,
                tools=tools,
                tool_choice="auto",
                temperature=0.2,
            )
            msg = response.choices[0].message
            tool_calls = msg.tool_calls or []
            clean_content = strip_think_blocks(msg.content) or ""

            assistant_entry: ChatCompletionAssistantMessageParam = {
                "role": "assistant",
                "content": clean_content,
            }
            function_tool_calls: list[ChatCompletionMessageFunctionToolCall] = []
            if tool_calls:
                assistant_tool_calls: list[
                    ChatCompletionMessageFunctionToolCallParam
                ] = []
                for tc in tool_calls:
                    if isinstance(tc, ChatCompletionMessageFunctionToolCall):
                        function_tool_calls.append(tc)
                        assistant_tool_calls.append(
                            {
                                "id": tc.id,
                                "type": "function",
                                "function": {
                                    "name": tc.function.name,
                                    "arguments": tc.function.arguments,
                                },
                            }
                        )
                if assistant_tool_calls:
                    assistant_entry["tool_calls"] = assistant_tool_calls
            messages.append(assistant_entry)

            if not function_tool_calls:
                final_answer = clean_content
                break

            for tc in function_tool_calls:
                seq += 1
                tool_name = tc.function.name
                try:
                    args = json.loads(tc.function.arguments or "{}")
                except json.JSONDecodeError:
                    args = {}

                if tool_name == "web_search":
                    search_query = str(args.get("query", "")).strip()
                    model_output, telemetry = run_web_search(
                        query=search_query,
                        target_domain=resolved_domain,
                    )
                elif tool_name in ("fetch_page", "extract_page"):
                    url = str(args.get("url", "")).strip()
                    topic = str(args.get("topic") or question).strip()
                    model_output, telemetry = run_extract_page(
                        url=url,
                        topic=topic,
                        target_domain=resolved_domain,
                    )
                else:
                    model_output = json.dumps({"error": f"Unknown tool: {tool_name}"})
                    telemetry = {"error": f"Unknown tool: {tool_name}"}

                if isinstance(telemetry, dict):
                    telemetries.append(telemetry)

                db.steps.insert_one(
                    {
                        "run_id": run_id,
                        "seq": seq,
                        "tool_call_id": tc.id,
                        "tool_name": tool_name,
                        "arguments": args,
                        "model_output": model_output,
                        "telemetry": telemetry,
                        "created_at": datetime.now(timezone.utc),
                    }
                )

                tool_msg: ChatCompletionToolMessageParam = {
                    "role": "tool",
                    "tool_call_id": tc.id,
                    "content": model_output[:max_tool_text_chars],
                }
                messages.append(tool_msg)

        if not final_answer:
            wrap_resp = llm_client.chat.completions.create(
                model=VLLM_MODEL,
                messages=messages,
                temperature=0.2,
            )
            final_answer = (
                strip_think_blocks(wrap_resp.choices[0].message.content) or ""
            )

        cited_urls = _extract_urls(final_answer, telemetries)
        rank_position: int | None = None
        for idx, url in enumerate(cited_urls, start=1):
            if _url_matches_domain(url, resolved_domain):
                rank_position = idx
                break

        db.runs.update_one(
            {"_id": run_oid},
            {
                "$set": {
                    "status": "completed",
                    "final_answer": final_answer,
                    "step_count": seq,
                    "completed_at": datetime.now(timezone.utc),
                }
            },
        )
        return run_id, final_answer, cited_urls, rank_position, seq

    except Exception as exc:
        err_msg = f"{type(exc).__name__}: {exc}"
        db.runs.update_one(
            {"_id": run_oid},
            {
                "$set": {
                    "status": "failed",
                    "error": err_msg,
                    "step_count": seq,
                    "completed_at": datetime.now(timezone.utc),
                }
            },
        )
        raise
