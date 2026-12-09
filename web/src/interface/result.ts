import { AiEngineId, PromptTopic } from "./site";

export type SentimentLabel = "positive" | "neutral" | "negative" | "mixed";

export type AccuracyStatus =
  | "accurate"
  | "partial"
  | "inaccurate"
  | "unverified";

export interface SentimentJudgment {
  label: SentimentLabel;
  explanation: string; // LLM judge reasoning for tone/framing
}

export interface AccuracyJudgment {
  status: AccuracyStatus;
  explanation: string; // LLM judge reasoning against BrandFactBaseline
  discrepancies: string[]; // Specific claims/facts that conflicted
}

export interface CompetitorItem {
  name: string;
  competitor_id?: string | null; // Present when matched to a configured CompetitorTarget
  domain?: string | null;
}

export interface PromptEngineOutcome {
  scan_id: string;
  run_id: string;
  engine: AiEngineId;
  prompt_id: string;
  query: string;
  mentioned: boolean; // Target brand or alias mentioned in response
  cited: boolean; // Target domain cited in response/sources
  raw_excerpt: string;
  accuracy: AccuracyJudgment;
  sentiment: SentimentJudgment;
  topic?: PromptTopic | null;
  cited_urls: string[];
  rank_position?: number | null;
  competitors: CompetitorItem[];
}

export interface ScanRecord {
  id: string;
  scanned_at: number; // Epoch timestamp in ms
}
