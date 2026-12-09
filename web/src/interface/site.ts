export type PromptTopic =
  | "awareness"
  | "consideration"
  | "comparison"
  | "decision"
  | "support";

export type AiEngineId =
  | "chatgpt"
  | "gemini"
  | "claude"
  | "copilot"
  | "grok"
  | "vx";

export interface MonitoredPrompt {
  id: string;
  query: string;
  enabled: boolean;
  topic?: PromptTopic;
  createdAt: number; // timestamp in ms
}

export interface CompetitorTarget {
  id: string;
  name: string;
  domain?: string; // e.g., "competitor.com"
  aliases?: string[];
}

export interface BrandFactBaseline {
  summary: string; // 1-3 line product / value proposition
  keyFacts: string[]; // e.g., pricing tiers, core features, availability
}

export interface SiteConfig {
  updatedAt: number;
  domain: string; // e.g., "example.com"
  brandName: string;
  brandAliases: string[]; // Catch unlinked mentions, abbreviations, variants

  prompts: MonitoredPrompt[]; // Enforce length <= 20 in UI/validation

  // 3. Optional context for Share of Voice & Accuracy checks
  competitors: CompetitorTarget[];
  baseline: BrandFactBaseline;

  // 4. Optional tracking preferences
  enabledEngines: AiEngineId[];
}

export const MAX_MONITORED_PROMPTS = 20;
