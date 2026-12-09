from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

PromptTopic = Literal[
    "awareness",
    "consideration",
    "comparison",
    "decision",
    "support",
]

AiEngineId = Literal[
    "chatgpt",
    "gemini",
    "claude",
    "copilot",
    "grok",
    "vx",
]

SentimentLabel = Literal["positive", "neutral", "negative", "mixed"]
AccuracyStatus = Literal["accurate", "partial", "inaccurate", "unverified"]


@dataclass
class SentimentJudgment:
    label: SentimentLabel
    explanation: str  # LLM judge reasoning for tone/framing


@dataclass
class AccuracyJudgment:
    status: AccuracyStatus
    explanation: str  # LLM judge reasoning against BrandFactBaseline
    discrepancies: list[str] = field(
        default_factory=list
    )  # Specific claims/facts that conflicted


@dataclass
class CompetitorItem:
    name: str
    competitor_id: str | None = (
        None  # Present when matched to a configured CompetitorTarget
    )
    domain: str | None = None


@dataclass
class PromptEngineOutcome:
    scan_id: str
    run_id: str
    engine: AiEngineId
    prompt_id: str
    query: str
    mentioned: bool  # Target brand or alias mentioned in response
    cited: bool  # Target domain cited in response/sources
    raw_excerpt: str
    accuracy: AccuracyJudgment
    sentiment: SentimentJudgment
    topic: PromptTopic | None = None
    cited_urls: list[str] = field(default_factory=list)
    rank_position: int | None = None
    competitors: list[CompetitorItem] = field(default_factory=list)


@dataclass
class ScanRecord:
    id: str
    scanned_at: int  # Epoch timestamp in ms
