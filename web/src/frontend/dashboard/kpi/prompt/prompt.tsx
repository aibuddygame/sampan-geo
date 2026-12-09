"use client";

import React, { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { StatsSummary } from "@/src/hook/stats";
import type { PromptEngineOutcome, ScanRecord } from "@/src/interface/result";
import type { MonitoredPrompt, PromptTopic } from "@/src/interface/site";
import type { RunDocument } from "@/app/api/geo-runs/route";
import { useSiteConfig } from "@/src/hook/site";

export interface PromptGovernancePageProps {
  scans: ScanRecord[];
  runs?: RunDocument[];
  outcomes: PromptEngineOutcome[];
  summary: StatsSummary;
  loading?: boolean;
  error?: string | null;
  refresh: () => void | Promise<void>;
  onSelectRun?: (runId: string) => void;
}

type StatusFilter = "all" | "active" | "disabled" | "unconfigured";

const TOPIC_LABELS: Record<string, string> = {
  awareness: "Awareness",
  consideration: "Consideration",
  comparison: "Comparison",
  decision: "Decision",
  support: "Support",
  unassigned: "Unassigned",
};

const CATEGORY_COLORS = [
  "#38bdf8",
  "#34d399",
  "#a78bfa",
  "#fbbf24",
  "#fb7185",
  "#2dd4bf",
];

function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

function formatDate(ts?: number): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return "—";
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(ts?: number): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return "—";
  return new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTimeAxis(ts: number, fallbackIndex: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return `#${fallbackIndex + 1}`;
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PromptGovernancePage({
  scans,
  runs = [],
  outcomes,
  summary,
  loading = false,
  error = null,
  refresh,
  onSelectRun,
}: PromptGovernancePageProps) {
  const config = useSiteConfig();

  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [engineFilter, setEngineFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedPromptKey, setExpandedPromptKey] = useState<string | null>(
    null,
  );

  const configuredPrompts = useMemo<MonitoredPrompt[]>(
    () => config?.prompts ?? [],
    [config],
  );

  const availableEngines = useMemo<string[]>(() => {
    const set = new Set<string>();
    for (const e of config?.enabledEngines ?? []) {
      if (e) set.add(e);
    }
    for (const o of outcomes) {
      if (o.engine) set.add(o.engine);
    }
    return Array.from(set);
  }, [config, outcomes]);

  const availableTopics = useMemo<string[]>(() => {
    const set = new Set<string>([
      "awareness",
      "consideration",
      "comparison",
      "decision",
      "support",
    ]);
    for (const p of configuredPrompts) {
      if (p.topic) set.add(p.topic);
    }
    for (const o of outcomes) {
      if (o.topic) set.add(o.topic);
    }
    set.add("unassigned");
    return Array.from(set);
  }, [configuredPrompts, outcomes]);

  const engineFilteredOutcomes = useMemo(() => {
    if (engineFilter === "all") return outcomes;
    return outcomes.filter((o) => o.engine === engineFilter);
  }, [outcomes, engineFilter]);

  const runCountByPrompt = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const r of runs) {
      const key = r.prompt_id || "";
      if (!key) continue;
      const set = map.get(key) ?? new Set<string>();
      if (r.id) set.add(r.id);
      map.set(key, set);
    }
    return map;
  }, [runs]);

  const promptRows = useMemo(() => {
    const promptById = new Map<string, MonitoredPrompt>();
    for (const p of configuredPrompts) {
      promptById.set(p.id, p);
    }

    const grouped = new Map<
      string,
      {
        key: string;
        promptId: string;
        query: string;
        topic: string;
        enabled: boolean | null;
        isConfigured: boolean;
        createdAt?: number;
        outcomes: PromptEngineOutcome[];
        ranks: number[];
      }
    >();

    for (const p of configuredPrompts) {
      grouped.set(p.id, {
        key: p.id,
        promptId: p.id,
        query: p.query,
        topic: p.topic ?? "unassigned",
        enabled: p.enabled,
        isConfigured: true,
        createdAt: p.createdAt,
        outcomes: [],
        ranks: [],
      });
    }

    for (const o of engineFilteredOutcomes) {
      const matchedCfg = o.prompt_id ? promptById.get(o.prompt_id) : undefined;
      const key = matchedCfg ? matchedCfg.id : o.prompt_id || o.query;

      const cur = grouped.get(key) ?? {
        key,
        promptId: o.prompt_id || "—",
        query: matchedCfg?.query || o.query,
        topic: matchedCfg?.topic || o.topic || "unassigned",
        enabled: matchedCfg ? matchedCfg.enabled : null,
        isConfigured: Boolean(matchedCfg),
        createdAt: matchedCfg?.createdAt,
        outcomes: [],
        ranks: [],
      };

      if (!cur.topic || cur.topic === "unassigned") {
        cur.topic = matchedCfg?.topic || o.topic || "unassigned";
      }

      cur.outcomes.push(o);
      if (typeof o.rank_position === "number") {
        cur.ranks.push(o.rank_position);
      }
      grouped.set(key, cur);
    }

    return Array.from(grouped.values()).map((row) => {
      const total = row.outcomes.length;
      const mentioned = row.outcomes.filter((o) => o.mentioned).length;
      const cited = row.outcomes.filter((o) => o.cited).length;
      const accurate = row.outcomes.filter(
        (o) => o.accuracy?.status === "accurate",
      ).length;
      const issues = row.outcomes.filter(
        (o) =>
          o.accuracy?.status === "inaccurate" ||
          o.accuracy?.status === "partial" ||
          o.sentiment?.label === "negative",
      ).length;

      const enginesCovered = Array.from(
        new Set(row.outcomes.map((o) => o.engine).filter(Boolean)),
      );

      const runIds = new Set<string>(
        row.promptId && row.promptId !== "—"
          ? Array.from(runCountByPrompt.get(row.promptId) ?? [])
          : [],
      );
      for (const o of row.outcomes) {
        if (o.run_id) runIds.add(o.run_id);
      }

      return {
        ...row,
        total,
        mentioned,
        cited,
        accurate,
        issues,
        enginesCovered,
        runCount: runIds.size,
        mentionRate: total > 0 ? mentioned / total : 0,
        citationRate: total > 0 ? cited / total : 0,
        accuracyRate: total > 0 ? accurate / total : 0,
        avgRank:
          row.ranks.length > 0
            ? `#${(
                row.ranks.reduce((a, b) => a + b, 0) / row.ranks.length
              ).toFixed(1)}`
            : "—",
      };
    });
  }, [configuredPrompts, engineFilteredOutcomes, runCountByPrompt]);

  const filteredPrompts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return promptRows.filter((p) => {
      if (topicFilter !== "all" && p.topic !== topicFilter) return false;

      if (statusFilter === "active" && (!p.isConfigured || !p.enabled)) {
        return false;
      }
      if (statusFilter === "disabled" && (!p.isConfigured || p.enabled)) {
        return false;
      }
      if (statusFilter === "unconfigured" && p.isConfigured) {
        return false;
      }

      if (engineFilter !== "all" && p.total === 0) {
        return false;
      }

      if (!q) return true;
      return (
        p.query.toLowerCase().includes(q) ||
        p.promptId.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q)
      );
    });
  }, [promptRows, topicFilter, statusFilter, engineFilter, searchQuery]);

  const activeCategories = useMemo(() => {
    const set = new Set<string>();
    for (const row of filteredPrompts) {
      if (row.outcomes.length > 0) {
        set.add(row.topic || "unassigned");
      }
    }
    return Array.from(set);
  }, [filteredPrompts]);

  const { mentionTimeline, citationTimeline, accuracyTimeline } =
    useMemo(() => {
      const scanTsById = new Map<string, number>();
      for (const s of scans) {
        if (s.id && typeof s.scanned_at === "number" && s.scanned_at > 0) {
          scanTsById.set(s.id, s.scanned_at);
        }
      }

      const matchingOutcomes: {
        outcome: PromptEngineOutcome;
        category: string;
        timeKey: string;
        ts: number;
      }[] = [];

      for (const row of filteredPrompts) {
        const category = row.topic || "unassigned";
        for (const o of row.outcomes) {
          const ts = scanTsById.get(o.scan_id) ?? 0;
          const timeKey = o.scan_id || String(ts);
          matchingOutcomes.push({ outcome: o, category, timeKey, ts });
        }
      }

      const pointsMap = new Map<
        string,
        {
          timeKey: string;
          ts: number;
          byCategory: Map<
            string,
            {
              total: number;
              mentioned: number;
              cited: number;
              accurate: number;
              evaluatedTotal: number;
            }
          >;
        }
      >();

      for (const item of matchingOutcomes) {
        const pt = pointsMap.get(item.timeKey) ?? {
          timeKey: item.timeKey,
          ts: item.ts,
          byCategory: new Map(),
        };
        if (item.ts > 0 && pt.ts === 0) {
          pt.ts = item.ts;
        }

        const catStats = pt.byCategory.get(item.category) ?? {
          total: 0,
          mentioned: 0,
          cited: 0,
          accurate: 0,
          evaluatedTotal: 0,
        };

        catStats.total += 1;
        if (item.outcome.mentioned) catStats.mentioned += 1;
        if (item.outcome.cited) catStats.cited += 1;

        const status = item.outcome.accuracy?.status;
        if (status !== "unverified") {
          catStats.evaluatedTotal += 1;
          if (status === "accurate") {
            catStats.accurate += 1;
          }
        }

        pt.byCategory.set(item.category, catStats);
        pointsMap.set(item.timeKey, pt);
      }

      const sortedPoints = Array.from(pointsMap.values()).sort(
        (a, b) => a.ts - b.ts,
      );

      const mentionSeries = sortedPoints.map((pt, idx) => {
        const row: Record<string, string | number | null> = {
          time: formatTimeAxis(pt.ts, idx),
        };
        for (const cat of activeCategories) {
          const stats = pt.byCategory.get(cat);
          row[cat] =
            stats && stats.total > 0
              ? Math.round((stats.mentioned / stats.total) * 100)
              : null;
        }
        return row;
      });

      const citationSeries = sortedPoints.map((pt, idx) => {
        const row: Record<string, string | number | null> = {
          time: formatTimeAxis(pt.ts, idx),
        };
        for (const cat of activeCategories) {
          const stats = pt.byCategory.get(cat);
          row[cat] =
            stats && stats.total > 0
              ? Math.round((stats.cited / stats.total) * 100)
              : null;
        }
        return row;
      });

      const accuracySeries = sortedPoints.map((pt, idx) => {
        const row: Record<string, string | number | null> = {
          time: formatTimeAxis(pt.ts, idx),
        };
        for (const cat of activeCategories) {
          const stats = pt.byCategory.get(cat);
          row[cat] =
            stats && stats.evaluatedTotal > 0
              ? Math.round((stats.accurate / stats.evaluatedTotal) * 100)
              : null;
        }
        return row;
      });

      return {
        mentionTimeline: mentionSeries,
        citationTimeline: citationSeries,
        accuracyTimeline: accuracySeries,
      };
    }, [scans, filteredPrompts, activeCategories]);

  const activeCount = useMemo(
    () => configuredPrompts.filter((p) => p.enabled).length,
    [configuredPrompts],
  );
  const disabledCount = useMemo(
    () => configuredPrompts.filter((p) => !p.enabled).length,
    [configuredPrompts],
  );
  const unconfiguredCount = useMemo(
    () => promptRows.filter((p) => !p.isConfigured).length,
    [promptRows],
  );
  const topicsCoveredCount = useMemo(
    () =>
      new Set(
        configuredPrompts
          .map((p) => p.topic)
          .filter((t): t is PromptTopic => Boolean(t)),
      ).size,
    [configuredPrompts],
  );

  const changelogItems = useMemo(() => {
    const items: {
      id: string;
      ts: number;
      type: "Config Updated" | "Prompt Created" | "Scan Recorded";
      title: string;
      detail: string;
    }[] = [];

    if (config?.updatedAt) {
      items.push({
        id: `cfg-${config.updatedAt}`,
        ts: config.updatedAt,
        type: "Config Updated",
        title: `${config.brandName || config.domain || "Site"} taxonomy & settings`,
        detail: `${configuredPrompts.length}/20 prompts · ${
          (config.enabledEngines ?? []).length
        } engines enabled`,
      });
    }

    for (const p of configuredPrompts) {
      if (p.createdAt) {
        items.push({
          id: `prompt-${p.id}`,
          ts: p.createdAt,
          type: "Prompt Created",
          title: p.query,
          detail: `${TOPIC_LABELS[p.topic ?? "unassigned"] ?? p.topic} · ${
            p.enabled ? "Active" : "Disabled"
          }`,
        });
      }
    }

    for (const s of scans) {
      if (s.scanned_at) {
        items.push({
          id: `scan-${s.id}`,
          ts: s.scanned_at,
          type: "Scan Recorded",
          title: `Scan ${s.id ? `${s.id.slice(0, 8)}…` : ""}`,
          detail: "Evaluation run snapshot",
        });
      }
    }

    return items.sort((a, b) => b.ts - a.ts).slice(0, 12);
  }, [config, configuredPrompts, scans]);

  if (loading && outcomes.length === 0 && configuredPrompts.length === 0) {
    return (
      <div className="flex-1 p-6 bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="text-sm text-slate-400">
          Loading prompt taxonomy &amp; governance data...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 p-6 bg-slate-950 text-slate-200">
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-rose-300">
              Failed to load prompt governance data
            </p>
            <p className="text-xs text-rose-200/80 mt-1">{error}</p>
          </div>
          {refresh && (
            <button
              type="button"
              onClick={() => void refresh()}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 border border-slate-700 transition"
            >
              Retry
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-slate-950 text-slate-100 p-6 space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-slate-50">
              Prompt Governance
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              Taxonomy &amp; Log
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Prompt taxonomy, topic coverage, per-prompt performance, and
            creation/scan history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search prompt or ID..."
            aria-label="Search prompts"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />

          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Filter by topic"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Topics</option>
            {availableTopics.map((topic) => (
              <option key={topic} value={topic}>
                {TOPIC_LABELS[topic] ?? topic}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            aria-label="Filter by prompt status"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active ({activeCount})</option>
            <option value="disabled">Disabled ({disabledCount})</option>
            <option value="unconfigured">
              Unconfigured ({unconfiguredCount})
            </option>
          </select>

          <select
            value={engineFilter}
            onChange={(e) => setEngineFilter(e.target.value)}
            aria-label="Filter by AI engine"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Engines ({availableEngines.length})</option>
            {availableEngines.map((eng) => (
              <option key={eng} value={eng}>
                {eng}
              </option>
            ))}
          </select>

          {refresh && (
            <button
              type="button"
              onClick={() => void refresh()}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
            >
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Configured Prompts</div>
          <div className="text-2xl font-semibold text-slate-50 mt-1">
            {configuredPrompts.length}{" "}
            <span className="text-sm font-normal text-slate-400">/ 20</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {activeCount} active · {disabledCount} disabled
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Topic Coverage</div>
          <div className="text-2xl font-semibold text-cyan-400 mt-1">
            {topicsCoveredCount}{" "}
            <span className="text-sm font-normal text-slate-400">/ 5</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {unconfiguredCount > 0
              ? `${unconfiguredCount} unconfigured prompt IDs in runs`
              : "All tracked prompt IDs in config"}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Overall Mention Rate</div>
          <div className="text-2xl font-semibold text-sky-400 mt-1">
            {formatPercent(summary.mentionRate)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {summary.mentionCount} of {summary.totalOutcomes} outcomes
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Overall Citation Rate</div>
          <div className="text-2xl font-semibold text-emerald-400 mt-1">
            {formatPercent(summary.citationRate)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {summary.citationCount} domain citations
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="mb-3">
          <h2 className="text-sm font-medium text-slate-100">
            Mention Rate by Category Over Time
          </h2>
          <p className="text-xs text-slate-400">
            Mention share (%) per topic over time
          </p>
        </div>

        <div className="h-64 w-full">
          {mentionTimeline.length > 0 && activeCategories.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={mentionTimeline}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="time"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  stroke="#334155"
                />
                <YAxis
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  stroke="#334155"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "0.5rem",
                    fontSize: "12px",
                    color: "#f8fafc",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                {activeCategories.map((cat, idx) => (
                  <Line
                    key={cat}
                    type="monotone"
                    dataKey={cat}
                    name={TOPIC_LABELS[cat] ?? cat}
                    stroke={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              No mention rate time-series data available.
            </div>
          )}
        </div>
      </div>

      {/* Charts Grid: Three Time-Series Line Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Chart 1: Mention Rate by Category Over Time */}

        {/* Chart 2: Citation Rate by Category Over Time */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Citation Rate by Category Over Time
            </h2>
            <p className="text-xs text-slate-400">
              Citation share (%) per topic over time
            </p>
          </div>

          <div className="h-64 w-full">
            {citationTimeline.length > 0 && activeCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={citationTimeline}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    stroke="#334155"
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    stroke="#334155"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  {activeCategories.map((cat, idx) => (
                    <Line
                      key={cat}
                      type="monotone"
                      dataKey={cat}
                      name={TOPIC_LABELS[cat] ?? cat}
                      stroke={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No citation rate time-series data available.
              </div>
            )}
          </div>
        </div>

        {/* Chart 3: Accurate Rate by Category Over Time (unverified ignored) */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Accuracy Rate by Category Over Time
            </h2>
            <p className="text-xs text-slate-400">
              Accurate share (%) per topic over time (unverified ignored)
            </p>
          </div>

          <div className="h-64 w-full">
            {accuracyTimeline.length > 0 && activeCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={accuracyTimeline}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="time"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    stroke="#334155"
                  />
                  <YAxis
                    domain={[0, 100]}
                    unit="%"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    stroke="#334155"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  {activeCategories.map((cat, idx) => (
                    <Line
                      key={cat}
                      type="monotone"
                      dataKey={cat}
                      name={TOPIC_LABELS[cat] ?? cat}
                      stroke={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No accuracy rate time-series data available.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Prompt Inventory & Performance Table */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-slate-100">
            Prompt Taxonomy &amp; Performance
          </h2>
          <span className="text-xs text-slate-400">
            {filteredPrompts.length} of {promptRows.length} prompts
          </span>
        </div>

        {filteredPrompts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Prompt</th>
                  <th className="py-2 px-2 font-medium">Topic</th>
                  <th className="py-2 px-2 font-medium">Status</th>
                  <th className="py-2 px-2 font-medium">Mentioned</th>
                  <th className="py-2 px-2 font-medium">Cited</th>
                  <th className="py-2 px-2 font-medium">Avg Rank</th>
                  <th className="py-2 px-2 font-medium">Created</th>
                  <th className="py-2 pl-2 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredPrompts.map((p) => {
                  const isExpanded = expandedPromptKey === p.key;

                  return (
                    <React.Fragment key={p.key}>
                      <tr className="hover:bg-slate-800/30 transition">
                        <td className="py-2.5 pr-3 text-slate-200 max-w-md">
                          <div className="truncate font-medium">{p.query}</div>
                          <div className="font-mono text-[11px] text-slate-500 truncate">
                            {p.promptId}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">
                          {TOPIC_LABELS[p.topic] ?? p.topic}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          {!p.isConfigured ? (
                            <span className="px-2 py-0.5 rounded text-[11px] bg-amber-500/15 text-amber-300">
                              Unconfigured
                            </span>
                          ) : p.enabled ? (
                            <span className="px-2 py-0.5 rounded text-[11px] bg-emerald-500/15 text-emerald-300">
                              Active
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[11px] bg-slate-800 text-slate-400">
                              Disabled
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-sky-300 font-medium whitespace-nowrap">
                          {p.total > 0
                            ? `${formatPercent(p.mentionRate)} (${p.mentioned}/${p.total})`
                            : "—"}
                        </td>
                        <td className="py-2.5 px-2 text-emerald-300 font-medium whitespace-nowrap">
                          {p.total > 0
                            ? `${formatPercent(p.citationRate)} (${p.cited}/${p.total})`
                            : "—"}
                        </td>
                        <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">
                          {p.avgRank}
                        </td>
                        <td className="py-2.5 px-2 text-slate-400 whitespace-nowrap">
                          {formatDate(p.createdAt)}
                        </td>
                        <td className="py-2.5 pl-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPromptKey(isExpanded ? null : p.key)
                            }
                            className="text-[11px] font-medium text-cyan-300 hover:underline"
                          >
                            {isExpanded ? "Hide" : "Inspect"}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-950/70">
                          <td colSpan={8} className="p-4">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                              <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3 space-y-1.5">
                                <div className="font-medium text-slate-200">
                                  Governance Metadata
                                </div>
                                <div className="text-slate-400">
                                  Prompt ID:{" "}
                                  <span className="font-mono text-slate-200">
                                    {p.promptId}
                                  </span>
                                </div>
                                <div className="text-slate-400">
                                  Runs:{" "}
                                  <span className="text-slate-200">
                                    {p.runCount}
                                  </span>{" "}
                                  · Outcomes:{" "}
                                  <span className="text-slate-200">
                                    {p.total}
                                  </span>
                                </div>
                                <div className="text-slate-400">
                                  Engines:{" "}
                                  <span className="text-slate-200">
                                    {p.enginesCovered.length > 0
                                      ? p.enginesCovered.join(", ")
                                      : "None yet"}
                                  </span>
                                </div>
                                <div className="text-slate-400">
                                  Accuracy / Sentiment Flags:{" "}
                                  <span className="text-amber-300">
                                    {p.issues}
                                  </span>
                                </div>
                              </div>

                              <div className="lg:col-span-2 rounded-lg bg-slate-900/90 border border-slate-800 p-3 space-y-2">
                                <div className="font-medium text-slate-200">
                                  Recent Evaluated Outcomes ({p.outcomes.length}
                                  )
                                </div>
                                {p.outcomes.length > 0 ? (
                                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                                    {p.outcomes.slice(0, 6).map((o) => (
                                      <div
                                        key={`${o.scan_id}-${o.run_id}-${o.engine}`}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-950/80 border border-slate-800/80 px-2.5 py-1.5"
                                      >
                                        <div className="flex items-center gap-2">
                                          <span className="font-medium text-slate-200">
                                            {o.engine}
                                          </span>
                                          <span className="px-1.5 py-0.5 rounded text-[11px] bg-slate-800 text-slate-300 capitalize">
                                            {o.accuracy?.status ?? "unverified"}
                                          </span>
                                          <span className="px-1.5 py-0.5 rounded text-[11px] bg-slate-800 text-slate-300 capitalize">
                                            {o.sentiment?.label ?? "neutral"}
                                          </span>
                                        </div>

                                        {o.run_id &&
                                          (onSelectRun ? (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                onSelectRun(o.run_id)
                                              }
                                              className="font-mono text-[11px] text-cyan-300 hover:underline"
                                            >
                                              Run {o.run_id.slice(0, 8)}…
                                            </button>
                                          ) : (
                                            <span className="font-mono text-[11px] text-slate-400">
                                              {o.run_id.slice(0, 8)}…
                                            </span>
                                          ))}
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-slate-500">
                                    No outcomes recorded for this prompt yet.
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-6 text-center">
            No prompts match the current filters.
          </p>
        )}
      </div>

      {/* Activity & History Timeline */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-medium text-slate-100">
              Config, Prompt Creation &amp; Scan Log
            </h2>
            <p className="text-xs text-slate-400">
              Chronological events from config timestamps, prompt creation, and
              recorded scans
            </p>
          </div>
          {config?.updatedAt && (
            <span className="text-xs text-slate-400">
              Config updated {formatDateTime(config.updatedAt)}
            </span>
          )}
        </div>

        {changelogItems.length > 0 ? (
          <ul className="space-y-2">
            {changelogItems.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-slate-950/70 border border-slate-800/70 px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="shrink-0 px-2 py-0.5 rounded text-[11px] bg-slate-800 text-cyan-300 font-medium">
                    {item.type}
                  </span>
                  <span className="text-slate-200 truncate">{item.title}</span>
                  <span className="hidden sm:inline text-slate-500 truncate">
                    · {item.detail}
                  </span>
                </div>
                <span className="shrink-0 text-slate-400">
                  {formatDateTime(item.ts)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500 py-6 text-center">
            No history events available yet.
          </p>
        )}
      </div>
    </div>
  );
}
