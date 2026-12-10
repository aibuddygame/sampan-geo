export type ContentMatchStatus =
  | "visible"
  | "partially_visible"
  | "not_visible"
  | "blocked_or_error";

export type ContentDifferenceType =
  | "missing"
  | "mismatch"
  | "outdated"
  | "hidden_or_gated"
  | "extra_context";

export type ContentDifferenceSeverity = "high" | "medium" | "low";

export interface ExpectedContentItem {
  id: string;
  label?: string;
  expectedText: string;
  required?: boolean;
}

export interface ContentAnalysisRequest {
  url: string;
  /** Structured expected content points to verify against what the AI agent sees */
  expectedItems?: ExpectedContentItem[];
  /** Optional free-form expected content specification */
  expectedContent?: string;
  /** Optional engine or agent profile to emulate when fetching/parsing */
  engine?: string;
}

export interface ContentDifference {
  id: string;
  type: ContentDifferenceType;
  severity: ContentDifferenceSeverity;
  expectedSummary: string;
  observedSummary: string;
  recommendation?: string;
}

export interface ContentItemVerification {
  itemId: string;
  label?: string;
  expectedText: string;
  seenByAgent: boolean;
  matchedExcerpt?: string;
  confidence?: number; // 0 to 1
  notes?: string;
}

export interface ContentAnalysisReport {
  id: string;
  url: string;
  analyzedAt: string; // ISO timestamp
  engine?: string;
  /** Overall verdict on whether expected content is visible to the AI agent */
  status: ContentMatchStatus;
  canBeSeenByAi: boolean;
  summary: string;
  /** Excerpt or normalized text actually observed by the AI agent */
  observedExcerpt?: string;
  /** Per-item verification breakdown when expected items are provided */
  itemResults: ContentItemVerification[];
  /** Specific differences between expected and observed content */
  differences: ContentDifference[];
}

export interface ContentAnalysisApiResponse {
  report: ContentAnalysisReport;
}
