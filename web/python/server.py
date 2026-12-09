import json
import os
from datetime import datetime, timezone
from typing import Any
import uvicorn

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pymongo import ASCENDING, MongoClient
from engine.engine import internal_scan
from openai.types.chat import ChatCompletionToolParam, ChatCompletionToolUnionParam
from engine.run import execute_agent_run

# ---------------------------------------------------------------------------
# Config & MongoDB Setup (Local vLLM + Localhost MongoDB)
# ---------------------------------------------------------------------------
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DB", "geo_aeo_lab")

MAX_STEPS = 8
MAX_TOOL_TEXT_CHARS = 5000


mongo_client = MongoClient(MONGO_URI)
db = mongo_client[MONGO_DB]

db.runs.create_index([("created_at", -1)])
db.steps.create_index([("run_id", ASCENDING), ("seq", ASCENDING)])

app = FastAPI(title="GEO / AEO Agent Backend (vLLM)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:30100"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request Schemas
# ---------------------------------------------------------------------------
class CreateRunRequest(BaseModel):
    question: str = Field(..., min_length=1)
    target_url: str | None = None
    max_results: int = Field(default=5, ge=1, le=10)


# ---------------------------------------------------------------------------
# Tool Definitions & Prompt
# ---------------------------------------------------------------------------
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


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.post("/api/runs")
def create_and_execute_run(req: CreateRunRequest):
    try:
        run_id, final_answer, _, _, step_count = execute_agent_run(
            db=db,
            question=req.question,
            target_url=req.target_url,
            tools=TOOLS,
            max_steps=MAX_STEPS,
            max_tool_text_chars=MAX_TOOL_TEXT_CHARS,
        )
        return {
            "run_id": run_id,
            "status": "completed",
            "final_answer": final_answer,
            "step_count": step_count,
        }
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"{type(exc).__name__}: {exc}"
        ) from exc


@app.post("/api/scans")
def start_scan():
    print("Start scanning")
    return internal_scan()


@app.get("/api/runs/{run_id}")
def get_run_detail(run_id: str):
    try:
        oid = ObjectId(run_id)
    except InvalidId as exc:
        raise HTTPException(status_code=400, detail="Invalid run_id") from exc

    run = db.runs.find_one({"_id": oid})
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    steps = list(db.steps.find({"run_id": run_id}).sort("seq", ASCENDING))
    for s in steps:
        s["id"] = str(s.pop("_id"))

    run["id"] = str(run.pop("_id"))
    return {"run": run, "steps": steps}


if __name__ == "__main__":
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "30200"))
    reload = os.getenv("RELOAD", "true").lower() == "true"
    uvicorn.run("server:app", host=host, port=port, reload=reload)
