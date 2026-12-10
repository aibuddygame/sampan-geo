export type ActivePage = "home" | "seo" | "aeo" | "dashboard";

export type DashboardPage =
  | "setup"
  | "overview"
  | "visibility"
  | "share-of-voice"
  | "sentiment"
  | "trace"
  | "governance"
  // tools
  | "keyword"
  | "agent"
  | "content";

export interface DashboardItem {
  id: DashboardPage;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  group: "setup" | "kpis" | "tools";
}
