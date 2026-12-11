export interface ExpectedContentItem {
  id: string;
  label?: string;
  expectedText: string;
  required?: boolean;
}

export type ReaderMethodId = "static_html" | "js_rendered" | "cleaned_main";

export interface ExtractedPageSnapshot {
  method: ReaderMethodId;
  methodLabel: string;
  ok: boolean;
  statusCode?: number;
  error?: string;
  title?: string;
  textLength: number;
  excerpt: string;
  fullText: string;
}

export interface ItemCheckResult {
  itemId: string;
  label: string;
  status: "found" | "partial" | "missing";
  evidence?: string;
  note?: string;
}

export interface MethodLlmEvaluation {
  method: ReaderMethodId;
  methodLabel: string;
  summary: string;
  itemResults: ItemCheckResult[];
  differencesFromExpected: string[];
  suggestedFixes: string[];
}

export interface ContentAnalysisReport {
  url: string;
  analyzedAt: string;
  snapshots: ExtractedPageSnapshot[];
  evaluations: MethodLlmEvaluation[];
  crossMethodNotes: string[];
}

export interface MethodLlmEvaluation {
  method: ReaderMethodId;
  methodLabel: string;
  redFlag?: boolean;
  summary: string;
  itemResults: ItemCheckResult[];
  differencesFromExpected: string[];
  suggestedFixes: string[];
}
