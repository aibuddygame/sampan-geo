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
  discrepancies?: string[]; // Specific claims/facts that conflicted
}

export interface CompetitorItem {
  competitorId?: string; // Present when matched to a configured CompetitorTarget
  name: string;
  domain?: string;
}

export interface PromptEngineOutcome {
  scan_id: string;
  run_id: string;
  engine: AiEngineId;
  prompt_id: string;
  query: string;
  topic?: PromptTopic;
  mentioned: boolean; // Target brand or alias mentioned in response
  cited: boolean; // Target domain cited in response/sources
  citedUrls: string[];
  rankPosition?: number | null;
  rawExcerpt: string;
  accuracy: AccuracyJudgment;
  sentiment: SentimentJudgment;
  competitors: CompetitorItem[];
}

export interface ScanRecord {
  id: string;
  scanned_at: number; // Epoch timestamp in ms
}
