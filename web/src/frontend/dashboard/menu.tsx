"use client";

import { useEffect, useState } from "react";
import { DashboardItem, DashboardPage } from "@/src/interface/page";
import { motion } from "framer-motion";
import {
  SlidersHorizontal,
  Quote,
  Users,
  MessageSquareHeart,
  TerminalSquare,
  LayoutDashboard,
  ChevronRight,
  Play,
  Globe,
  Search,
  Bot,
  FileText,
} from "lucide-react";

const SCAN_ENDPOINT = "http://localhost:30200/api/scans";

export const NAV_ITEMS: DashboardItem[] = [
  {
    id: "setup",
    label: "Site & Prompts Setup",
    shortDesc: "Monitored site & prompts",
    icon: SlidersHorizontal,
    badge: "Setup",
    group: "setup",
  },
  {
    id: "overview",
    label: "Overview",
    shortDesc: "Executive GEO pulse",
    icon: LayoutDashboard,
    group: "kpis",
  },
  {
    id: "visibility",
    label: "Visibility & Citations",
    shortDesc: "Citation & mention rates",
    icon: Quote,
    badge: "Core",
    group: "kpis",
  },
  {
    id: "share-of-voice",
    label: "Share of Voice",
    shortDesc: "Competitor & co-citation",
    icon: Users,
    group: "kpis",
  },
  {
    id: "sentiment",
    label: "Sentiment & Accuracy",
    shortDesc: "Framing & factuality",
    icon: MessageSquareHeart,
    group: "kpis",
  },
  {
    id: "trace",
    label: "Agent Activity",
    shortDesc: "Web searches & sites visited per prompt",
    icon: Globe,
    group: "kpis",
  },
  {
    id: "governance",
    label: "Prompt Governance",
    shortDesc: "Taxonomy & change log",
    icon: TerminalSquare,
    group: "kpis",
  },
  {
    id: "keyword",
    label: "Keyword Analysis",
    shortDesc: "Search keyword analysis",
    icon: Search,
    group: "tools",
  },
  {
    id: "agent",
    label: "Agent Analysis",
    shortDesc: "Agent action analysis",
    icon: Bot,
    group: "tools",
  },
  {
    id: "content",
    label: "Content Analysis",
    shortDesc: "Webpage content analysis",
    icon: FileText,
    group: "tools",
  },
];

const setupItems = NAV_ITEMS.filter((item) => item.group === "setup");
const kpiItems = NAV_ITEMS.filter((item) => item.group === "kpis");
const toolItems = NAV_ITEMS.filter((item) => item.group === "tools");

function handleRunScan() {
  fetch(SCAN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
}

const DashboardMenu: React.FC<{
  page: DashboardPage;
  setPage: (x: DashboardPage) => void;
  version: string;
}> = function ({ page, setPage, version }) {
  const [showRunScan, setShowRunScan] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key.toLowerCase() === "t") {
        setShowRunScan((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const renderNavButton = (item: DashboardItem) => {
    const Icon = item.icon;
    const isActive = page === item.id;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => setPage(item.id)}
        className={`relative w-full text-left px-2.5 py-1.5 rounded-xl border transition-colors flex items-center justify-between gap-2.5 ${
          isActive
            ? "text-white border-sky-500/30 bg-slate-950/60"
            : "text-slate-300 border-transparent hover:bg-slate-950/50 hover:border-slate-800"
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="activeNavPill"
            transition={{
              type: "spring",
              stiffness: 420,
              damping: 32,
            }}
            className="absolute inset-0 rounded-xl bg-sky-500/15 ring-1 ring-sky-500/40 pointer-events-none"
          />
        )}

        <span className="relative z-10 flex items-center gap-2.5 min-w-0">
          <Icon
            className={`h-4 w-4 shrink-0 ${
              isActive ? "text-sky-400" : "text-slate-400"
            }`}
          />
          <span className="truncate">
            <span className="block text-[13px] font-medium leading-tight truncate">
              {item.label}
            </span>
            <span className="block text-[11px] text-slate-400 leading-tight truncate">
              {item.shortDesc}
            </span>
          </span>
        </span>

        <span className="relative z-10 flex items-center gap-1 shrink-0">
          {item.badge && (
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/30">
              {item.badge}
            </span>
          )}
          <ChevronRight
            className={`h-3.5 w-3.5 ${
              isActive ? "text-sky-300" : "text-slate-500"
            }`}
          />
        </span>
      </button>
    );
  };

  return (
    <aside className="w-72 shrink-0 h-full border-r border-slate-800 bg-slate-900/75 flex flex-col justify-between p-3 overflow-y-auto">
      <div className="space-y-2 min-h-0">
        {/* Setup Group */}
        <div className="space-y-1">
          <p className="px-2.5 pt-0.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Setup
          </p>
          <nav aria-label="GEO Setup Navigation" className="space-y-1">
            {setupItems.map(renderNavButton)}
          </nav>
        </div>

        <div className="border-t border-slate-800/90 my-1.5" />

        {/* KPIs Group */}
        <div className="space-y-1">
          <p className="px-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            KPIs
          </p>
          <nav aria-label="GEO KPIs Navigation" className="space-y-0.5">
            {kpiItems.map(renderNavButton)}
          </nav>
        </div>

        <div className="border-t border-slate-800/90 my-1.5" />

        {/* Tools Group */}
        <div className="space-y-1">
          <p className="px-2.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Tools
          </p>
          <nav aria-label="GEO Tools Navigation" className="space-y-0.5">
            {toolItems.map(renderNavButton)}
          </nav>
        </div>
      </div>

      {/* Sidebar Footer Status */}
      <div className="shrink-0 rounded-2xl bg-slate-950/80 border border-slate-800 px-3 py-2.5 space-y-2 mt-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-slate-400">AnswerTrace</span>
          <span className="font-mono text-[11px] text-slate-300">
            v{version}
          </span>
        </div>

        {showRunScan && (
          <button
            type="button"
            onClick={handleRunScan}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-60 border border-sky-500/35 text-sky-300 text-xs font-medium py-1.5 px-2.5 transition-colors cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Run Scan</span>
          </button>
        )}
      </div>
    </aside>
  );
};

export default DashboardMenu;
