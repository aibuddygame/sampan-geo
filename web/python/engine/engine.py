import json
import os
import re
import uuid
from dataclasses import asdict
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urlparse

from openai.types.chat import (
    ChatCompletionMessageParam,
    ChatCompletionSystemMessageParam,
    ChatCompletionToolParam,
    ChatCompletionToolUnionParam,
    ChatCompletionUserMessageParam,
)
from pymongo import ASCENDING, DESCENDING, MongoClient

from helper import normalize_domain, strip_think_blocks
from interface.data import (
    AccuracyJudgment,
    AccuracyStatus,
    AiEngineId,
    CompetitorItem,
    PromptEngineOutcome,
    PromptTopic,
    ScanRecord,
    SentimentJudgment,
    SentimentLabel,
)
from llm import VLLM_MODEL, llm_client

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DB", "geo_aeo_lab")
CONFIG_COLLECTION = os.getenv("CONFIG_COLLECTION", "geo_site_configs")
CONFIG_DOC_ID = os.getenv("CONFIG_DOC_ID", "default_poc")

MAX_STEPS = 8
MAX_TOOL_TEXT_CHARS = 5000
MAX_ANS_CHARS = 20000

VALID_ENGINES: set[str] = {"chatgpt", "gemini", "claude", "copilot", "grok", "vx"}
VALID_TOPICS: set[str] = {
    "awareness",
    "consideration",
    "comparison",
    "decision",
    "support",
}
VALID_SENTIMENTS: set[str] = {"positive", "neutral", "negative", "mixed"}
VALID_ACCURACY: set[str] = {"accurate", "partial", "inaccurate", "unverified"}

_mongo_client = MongoClient(MONGO_URI)
_db = _mongo_client[MONGO_DB]

_db.scans.create_index([("scanned_at", DESCENDING)])
_db.scan_outcomes.create_index([("scan_id", ASCENDING)])
_db.scan_outcomes.create_index([("prompt_id", ASCENDING), ("engine", ASCENDING)])
_db.scan_outcomes.create_index([("run_id", ASCENDING)])

TOOLS: list[ChatCompletionToolUnionParam] = [
    ChatCompletionToolParam(
        type="function",
        function={
            "name": "web_search",
            "description": "Search the web using short keyword phrases (not full sentences). Returns titles, URLs, and snippets.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "Short keyword search query (3-7 words). Include the current year only if freshness matters.",
                    }
                },
                "required": ["query"],
                "additionalProperties": False,
            },
        },
    ),
    ChatCompletionToolParam(
        type="function",
        function={
            "name": "fetch_page",
            "description": "Fetch and extract readable text from a specific URL.",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {
                        "type": "string",
                        "description": "Full http or https URL to read.",
                    },
                    "topic": {
                        "type": "string",
                        "description": "What specific information or angle to extract from the page.",
                    },
                },
                "required": ["url", "topic"],
                "additionalProperties": False,
            },
        },
    ),
]


def _url_matches_domain(url: str, target_domain: str | None) -> bool:
    if not target_domain:
        return False
    host = (urlparse(url).hostname or "").lower().removeprefix("www.")
    norm_target = target_domain.lower().removeprefix("www.")
    return host == norm_target or host.endswith(f".{norm_target}")


def _detect_mentioned(
    answer: str,
    brand_name: str,
    aliases: list[str],
    target_domain: str | None,
    cited_urls: list[str],
) -> bool:
    haystack = (answer or "").lower()
    terms = [
        t.strip().lower()
        for t in [brand_name, *aliases, target_domain or ""]
        if t and t.strip()
    ]
    if any(re.search(rf"(?<!\w){re.escape(term)}(?!\w)", haystack) for term in terms):
        return True
    return any(_url_matches_domain(u, target_domain) for u in cited_urls)


def _parse_json_object(raw: str) -> dict[str, Any]:
    cleaned = (strip_think_blocks(raw) or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else {}
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if not match:
            return {}
        try:
            parsed = json.loads(match.group(0))
            return parsed if isinstance(parsed, dict) else {}
        except json.JSONDecodeError:
            return {}


def _call_json_judge(*, system_instruction: str, prompt: str) -> dict[str, Any]:
    messages: list[ChatCompletionMessageParam] = [
        ChatCompletionSystemMessageParam(role="system", content=system_instruction),
        ChatCompletionUserMessageParam(role="user", content=prompt),
    ]
    resp = llm_client.chat.completions.create(
        model=VLLM_MODEL,
        messages=messages,
        temperature=0.1,
        response_format={"type": "json_object"},
        extra_body={"chat_template_kwargs": {"enable_thinking": False}},
    )
    return _parse_json_object(resp.choices[0].message.content or "")


def _judge_sentiment(
    *,
    query: str,
    answer: str,
    brand_name: str,
    aliases: list[str],
    target_domain: str | None,
) -> SentimentJudgment:
    prompt = f"""Evaluate ONLY the sentiment and recommendation framing toward the target brand in the AI response. Return ONLY a valid JSON object.

Target Brand: {brand_name or "(unknown)"}
Brand Aliases: {", ".join(aliases) if aliases else "(none)"}
Target Domain: {target_domain or "(none)"}
Prompt Asked: {query}

Sentiment Rubric (do NOT default to "neutral" when endorsement or criticism is present):
- "positive": Recommends, favors, or highlights clear strengths/benefits/fit of the target brand (including answering a "best" or recommendation prompt with the target brand, or praising it while noting minor trade-offs).
- "negative": Warns against, criticizes, highlights major flaws/drawbacks, or steers users away from the target brand.
- "mixed": Contains both substantial positive endorsement/strengths AND substantial criticism/drawbacks of roughly equal weight.
- "neutral": Purely matter-of-fact mention, factual listing, or balanced comparison where the target brand is neither recommended/praised nor criticized/discouraged (or is not meaningfully evaluated).

AI Response:
{answer[:MAX_ANS_CHARS]}

Return JSON with this exact schema:
{{
  "label": "positive" | "neutral" | "negative" | "mixed",
  "explanation": "Concise explanation of how the response frames or recommends the target brand."
}}"""

    data = _call_json_judge(
        system_instruction=(
            "You are a strict GEO sentiment judge. Distinguish genuine endorsement or "
            "favorable framing from purely neutral mentions. Output valid JSON only."
        ),
        prompt=prompt,
    )
    raw_label = str(data.get("label") or "neutral").lower()
    label: SentimentLabel = (
        raw_label if raw_label in VALID_SENTIMENTS else "neutral"  # type: ignore[assignment]
    )
    return SentimentJudgment(
        label=label,
        explanation=str(
            data.get("explanation") or "No sentiment explanation provided."
        ).strip(),
    )


def _judge_accuracy(
    *,
    query: str,
    answer: str,
    brand_name: str,
    aliases: list[str],
    target_domain: str | None,
    baseline: dict[str, Any],
) -> AccuracyJudgment:
    baseline_summary = str(baseline.get("summary") or "").strip()
    raw_facts = baseline.get("keyFacts") or baseline.get("key_facts") or []
    key_facts = [str(f).strip() for f in raw_facts if str(f).strip()]

    prompt = f"""Evaluate ONLY the factual accuracy of claims about the target brand against the baseline. Return ONLY a valid JSON object.

Target Brand: {brand_name or "(unknown)"}
Brand Aliases: {", ".join(aliases) if aliases else "(none)"}
Target Domain: {target_domain or "(none)"}
Prompt Asked: {query}

Brand Fact Baseline Summary:
{baseline_summary or "(none provided)"}

Brand Key Facts:
{json.dumps(key_facts)}

AI Response:
{answer[:MAX_ANS_CHARS]}

Return JSON with this exact schema:
{{
  "status": "accurate" | "partial" | "inaccurate" | "unverified",
  "explanation": "Concise explanation comparing claims against the Brand Fact Baseline.",
  "discrepancies": ["List any specific factual conflicts or unsupported claims"]
}}"""

    data = _call_json_judge(
        system_instruction="You are a strict, objective factual accuracy judge for GEO monitoring. Output valid JSON only.",
        prompt=prompt,
    )
    raw_status = str(data.get("status") or "unverified").lower()
    status: AccuracyStatus = (
        raw_status if raw_status in VALID_ACCURACY else "unverified"  # type: ignore[assignment]
    )
    raw_disc = data.get("discrepancies")
    discrepancies = (
        [str(d).strip() for d in raw_disc if str(d).strip()]
        if isinstance(raw_disc, list)
        else []
    )
    return AccuracyJudgment(
        status=status,
        explanation=str(
            data.get("explanation") or "No accuracy explanation provided."
        ).strip(),
        discrepancies=discrepancies,
    )


def _extract_competitors(
    *,
    query: str,
    answer: str,
    configured_competitors: list[dict[str, Any]],
) -> list[CompetitorItem]:
    configured_list = [
        {
            "competitor_id": c.get("id") or c.get("competitorId"),
            "name": str(c.get("name") or "").strip(),
            "domain": normalize_domain(c.get("domain")),
        }
        for c in configured_competitors
        if str(c.get("name") or "").strip() or c.get("domain")
    ]

    prompt = f"""Extract ONLY competitor brands or products mentioned or recommended in the AI response. Return ONLY a valid JSON object.

Prompt Asked: {query}

Known Competitors:
{json.dumps(configured_list)}

AI Response:
{answer[:MAX_ANS_CHARS]}

Return JSON with this exact schema:
{{
  "competitors": [
    {{
      "name": "Competitor brand name mentioned or recommended in response",
      "domain": "optional domain if known or null",
      "competitor_id": "matching id from Known Competitors if matched, else null"
    }}
  ]
}}"""

    data = _call_json_judge(
        system_instruction="You are a strict entity extractor for GEO competitor tracking. Output valid JSON only.",
        prompt=prompt,
    )

    configured_by_name = {c["name"].lower(): c for c in configured_list if c["name"]}
    configured_by_domain = {c["domain"]: c for c in configured_list if c["domain"]}

    competitors: list[CompetitorItem] = []
    seen_keys: set[str] = set()
    raw_comps = data.get("competitors")
    if isinstance(raw_comps, list):
        for item in raw_comps:
            if not isinstance(item, dict):
                continue
            name = str(item.get("name") or "").strip()
            domain = normalize_domain(item.get("domain"))
            comp_id = item.get("competitor_id") or item.get("competitorId")
            if not comp_id:
                matched = configured_by_domain.get(
                    domain or ""
                ) or configured_by_name.get(name.lower())
                if matched:
                    comp_id = matched.get("competitor_id")
                    if not name:
                        name = matched["name"]
                    if not domain:
                        domain = matched.get("domain")
            if not name and not domain:
                continue
            final_name = name or domain or ""
            dedupe_key = f"{final_name.lower()}|{domain or ''}"
            if dedupe_key in seen_keys:
                continue
            seen_keys.add(dedupe_key)
            competitors.append(
                CompetitorItem(
                    name=final_name,
                    competitor_id=str(comp_id) if comp_id else None,
                    domain=domain,
                )
            )

    return competitors


def _judge_answer(
    *,
    query: str,
    answer: str,
    brand_name: str,
    aliases: list[str],
    target_domain: str | None,
    baseline: dict[str, Any],
    configured_competitors: list[dict[str, Any]],
) -> tuple[SentimentJudgment, AccuracyJudgment, list[CompetitorItem]]:
    sentiment = _judge_sentiment(
        query=query,
        answer=answer,
        brand_name=brand_name,
        aliases=aliases,
        target_domain=target_domain,
    )
    accuracy = _judge_accuracy(
        query=query,
        answer=answer,
        brand_name=brand_name,
        aliases=aliases,
        target_domain=target_domain,
        baseline=baseline,
    )
    competitors = _extract_competitors(
        query=query,
        answer=answer,
        configured_competitors=configured_competitors,
    )
    return sentiment, accuracy, competitors


def _execute_agent_for_prompt(
    *,
    query: str,
    target_domain: str | None,
    engine: AiEngineId,
    scan_id: str,
    prompt_id: str,
) -> tuple[str, str, list[str], int | None]:
    from server import execute_agent_run

    run_id, final_answer, cited_urls, rank_position, _ = execute_agent_run(
        db=_db,
        question=query,
        target_url=f"https://{target_domain}" if target_domain else None,
        target_domain=target_domain,
        tools=TOOLS,
        max_steps=MAX_STEPS,
        max_tool_text_chars=MAX_TOOL_TEXT_CHARS,
        scan_id=scan_id,
        prompt_id=prompt_id,
        engine=engine,
    )
    return run_id, final_answer, cited_urls, rank_position


def internal_scan() -> dict[str, Any]:
    print("[scan] Starting scan, loading site configuration...", flush=True)
    config_doc = _db[CONFIG_COLLECTION].find_one({})
    if not config_doc:
        print("[scan] Error: No site configuration found.", flush=True)
        raise ValueError("No site configuration yet")

    target_domain = normalize_domain(config_doc.get("domain"))
    brand_name = str(
        config_doc.get("brandName")
        or config_doc.get("brand_name")
        or target_domain
        or ""
    ).strip()
    aliases = [
        str(a).strip()
        for a in (
            config_doc.get("brandAliases") or config_doc.get("brand_aliases") or []
        )
        if str(a).strip()
    ]
    baseline = (
        config_doc.get("baseline")
        if isinstance(config_doc.get("baseline"), dict)
        else {}
    )
    configured_competitors = (
        config_doc.get("competitors")
        if isinstance(config_doc.get("competitors"), list)
        else []
    )

    raw_engines = (
        config_doc.get("enabledEngines")
        or config_doc.get("enabled_engines")
        or ["chatgpt"]
    )
    engines: list[AiEngineId] = [e for e in raw_engines if e in VALID_ENGINES]  # type: ignore[misc]
    if not engines:
        engines = ["chatgpt"]

    raw_prompts = (
        config_doc.get("prompts") if isinstance(config_doc.get("prompts"), list) else []
    )
    prompts_to_scan = [
        p
        for p in raw_prompts
        if isinstance(p, dict)
        and p.get("enabled", True) is not False
        and str(p.get("query") or "").strip()
    ]
    if not prompts_to_scan:
        print("[scan] Error: No enabled prompts found to scan.", flush=True)
        raise ValueError("No enabled prompts found to scan.")

    scanned_at = int(datetime.now(timezone.utc).timestamp() * 1000)
    scan_id = f"scan_{scanned_at}_{uuid.uuid4().hex[:8]}"
    scan_record = ScanRecord(id=scan_id, scanned_at=scanned_at)

    total_tasks = len(prompts_to_scan) * len(engines)
    completed_tasks = 0

    print(
        f"[scan:{scan_id}] Target='{brand_name or target_domain}' ({target_domain}) | "
        f"Prompts={len(prompts_to_scan)} | Engines={engines} | Total runs={total_tasks}",
        flush=True,
    )

    outcomes: list[PromptEngineOutcome] = []

    for p_idx, prompt in enumerate(prompts_to_scan, start=1):
        prompt_id = str(prompt.get("id") or uuid.uuid4().hex[:8])
        query = str(prompt.get("query") or "").strip()
        raw_topic = str(prompt.get("topic") or "").strip().lower()
        topic: PromptTopic | None = raw_topic if raw_topic in VALID_TOPICS else None  # type: ignore[assignment]

        print(
            f'[scan:{scan_id}] Prompt {p_idx}/{len(prompts_to_scan)} ({prompt_id}): "{query}"',
            flush=True,
        )

        for engine in engines:
            completed_tasks += 1
            print(
                f"[scan:{scan_id}] ({completed_tasks}/{total_tasks}) [{engine}] Running agent...",
                flush=True,
            )
            run_id, answer, cited_urls, rank_position = _execute_agent_for_prompt(
                query=query,
                target_domain=target_domain,
                engine=engine,
                scan_id=scan_id,
                prompt_id=prompt_id,
            )
            cited = any(_url_matches_domain(u, target_domain) for u in cited_urls)
            mentioned = _detect_mentioned(
                answer=answer,
                brand_name=brand_name,
                aliases=aliases,
                target_domain=target_domain,
                cited_urls=cited_urls,
            )

            print(
                f"[scan:{scan_id}] ({completed_tasks}/{total_tasks}) [{engine}] [run:{run_id}] "
                f"mentioned={mentioned}, cited={cited}, urls={len(cited_urls)} — Judging response...",
                flush=True,
            )
            sentiment, accuracy, competitors = _judge_answer(
                query=query,
                answer=answer,
                brand_name=brand_name,
                aliases=aliases,
                target_domain=target_domain,
                baseline=baseline,
                configured_competitors=configured_competitors,
            )
            print(
                f"[scan:{scan_id}] ({completed_tasks}/{total_tasks}) [{engine}] [run:{run_id}] "
                f"Done -> sentiment={sentiment.label}, accuracy={accuracy.status}, competitors={len(competitors)}",
                flush=True,
            )

            outcomes.append(
                PromptEngineOutcome(
                    scan_id=scan_id,
                    run_id=run_id,
                    engine=engine,
                    prompt_id=prompt_id,
                    query=query,
                    topic=topic,
                    mentioned=mentioned,
                    cited=cited,
                    cited_urls=cited_urls,
                    rank_position=rank_position,
                    raw_excerpt=answer,
                    accuracy=accuracy,
                    sentiment=sentiment,
                    competitors=competitors,
                )
            )

    print(
        f"[scan:{scan_id}] Saving scan record and {len(outcomes)} outcomes to MongoDB...",
        flush=True,
    )
    _db.scans.insert_one(asdict(scan_record))
    if outcomes:
        _db.scan_outcomes.insert_many([asdict(o) for o in outcomes])

    print(f"[scan:{scan_id}] Completed successfully.", flush=True)

    return {
        "scan": asdict(scan_record),
        "outcomes_count": len(outcomes),
        "outcomes": [asdict(o) for o in outcomes],
    }
