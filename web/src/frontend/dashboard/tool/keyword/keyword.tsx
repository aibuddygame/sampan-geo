"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from "recharts";
import type { StatsSummary } from "@/src/hook/stats";
import type { PromptEngineOutcome, ScanRecord } from "@/src/interface/result";
import type { MonitoredPrompt } from "@/src/interface/site";
import type { RunDocument, RunStepDocument } from "@/app/api/geo-runs/route";
import { useSiteConfig } from "@/src/hook/site";

export interface KeywordAnalysisPageProps {
  scans: ScanRecord[];
  runs: RunDocument[];
  steps: RunStepDocument[];
  outcomes: PromptEngineOutcome[];
  summary: StatsSummary;
  loading?: boolean;
  error?: string | null;
  refresh: () => void | Promise<void>;
}

interface EnrichedSearchStep {
  id: string;
  runId: string;
  seq: number;
  phrase: string;
  normalizedPhrase: string;
  promptId: string;
  promptQuery: string;
  topic: string;
  engine: string;
  completedAt: number;
  completedLabel: string;
  modelOutput: unknown;
}

interface WordTreemapNode {
  name: string;
  size: number;
  topCategory: string;
  fill: string;
  [key: string]: unknown;
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "for",
  "nor",
  "of",
  "in",
  "on",
  "at",
  "to",
  "from",
  "by",
  "with",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "how",
  "what",
  "when",
  "where",
  "why",
  "which",
  "who",
  "vs",
  "versus",
]);

const TOPIC_COLORS: Record<string, string> = {
  awareness: "#06b6d4",
  consideration: "#38bdf8",
  comparison: "#10b981",
  decision: "#f59e0b",
  support: "#a78bfa",
  general: "#64748b",
};

function extractSearchPhrase(step: RunStepDocument): string | null {
  if (step.tool_name !== "web_search") return null;
  const raw =
    step.arguments?.query ??
    step.arguments?.q ??
    step.arguments?.search_query ??
    step.arguments?.phrase;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseTimestamp(
  ...candidates: Array<string | number | Date | null | undefined>
): number {
  for (const val of candidates) {
    if (val === undefined || val === null || val === "") continue;
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      return val;
    }
    const ms = new Date(val as string | Date).getTime();
    if (!Number.isNaN(ms) && ms > 0) return ms;
  }
  return 0;
}

function formatDateTime(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return "—";
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatPayload(payload: unknown): string {
  if (payload == null) return "—";
  if (typeof payload === "string") {
    try {
      return JSON.stringify(JSON.parse(payload), null, 2);
    } catch {
      return payload;
    }
  }
  try {
    return JSON.stringify(payload, null, 2);
  } catch {
    return String(payload);
  }
}

function tokenizeKeywords(phrase: string): string[] {
  return phrase
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ""))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

interface CustomTreemapContentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  name?: string;
  size?: number;
  fill?: string;
}

function WordTreemapCell({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  name = "",
  size = 0,
  fill = "#38bdf8",
}: CustomTreemapContentProps) {
  if (width <= 2 || height <= 2 || !name) return null;

  const isLarge = width >= 110 && height >= 52;
  const showLabel = width >= 36 && height >= 20;
  const showCount = width >= 42 && height >= 36;
  const fontSize = isLarge ? 14 : 12;
  const charWidth = isLarge ? 8 : 7;
  const maxChars = Math.max(3, Math.floor((width - 16) / charWidth));
  const truncated =
    name.length > maxChars ? `${name.slice(0, maxChars).trim()}…` : name;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={fill}
        fillOpacity={0.86}
        stroke="#020617"
        strokeWidth={2.5}
        rx={5}
      />
      {showLabel && (
        <text
          x={x + 10}
          y={y + 20}
          fill="#ffffff"
          stroke="#020617"
          strokeWidth={3}
          paintOrder="stroke"
          fontSize={fontSize}
          fontWeight={700}
          style={{ userSelect: "none" }}
        >
          {truncated}
        </text>
      )}
      {showCount && (
        <text
          x={x + 10}
          y={y + (isLarge ? 38 : 35)}
          fill="#f8fafc"
          stroke="#020617"
          strokeWidth={2.5}
          paintOrder="stroke"
          fontSize={11}
          fontWeight={600}
          style={{ userSelect: "none" }}
        >
          {size}×
        </text>
      )}
    </g>
  );
}

export default function KeywordAnalysisPage({
  scans = [],
  runs = [],
  steps = [],
  outcomes = [],
  loading = false,
  error = null,
  refresh: onRefresh,
}: KeywordAnalysisPageProps) {
  const config = useSiteConfig();

  const [engineFilter, setEngineFilter] = useState<string>("all");
  const [promptFilter, setPromptFilter] = useState<string>("all");
  const [searchText, setSearchText] = useState<string>("");
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const availableEngines = useMemo<string[]>(() => {
    const set = new Set<string>();
    for (const e of config?.enabledEngines ?? []) {
      if (e) set.add(e);
    }
    for (const r of runs) {
      if (r.engine) set.add(String(r.engine));
    }
    for (const o of outcomes) {
      if (o.engine) set.add(o.engine);
    }
    return Array.from(set);
  }, [config, runs, outcomes]);

  const enrichedSearches = useMemo<EnrichedSearchStep[]>(() => {
    const promptById = new Map<string, MonitoredPrompt>();
    for (const p of config?.prompts ?? []) {
      promptById.set(p.id, p);
    }

    const runById = new Map<string, RunDocument>();
    for (const r of runs) {
      if (r.id) runById.set(r.id, r);
    }

    const outcomeByRunId = new Map<string, PromptEngineOutcome>();
    for (const o of outcomes) {
      if (o.run_id && !outcomeByRunId.has(o.run_id)) {
        outcomeByRunId.set(o.run_id, o);
      }
    }

    const scanById = new Map<string, ScanRecord>();
    for (const s of scans) {
      if (s.id) scanById.set(s.id, s);
    }

    const list: EnrichedSearchStep[] = [];

    for (const step of steps) {
      if (step.tool_name !== "web_search") continue;
      const phrase = extractSearchPhrase(step);
      if (!phrase) continue;

      const run = step.run_id ? runById.get(step.run_id) : undefined;
      const outcome = step.run_id ? outcomeByRunId.get(step.run_id) : undefined;
      const promptId =
        run?.prompt_id || outcome?.prompt_id || "unassigned-prompt";
      const cfgPrompt = promptById.get(promptId);
      const scan = outcome?.scan_id ? scanById.get(outcome.scan_id) : undefined;

      const promptQuery =
        cfgPrompt?.query ||
        run?.question ||
        outcome?.query ||
        "Unattributed Prompt";
      const engine = String(run?.engine || outcome?.engine || "unknown");
      const topic = cfgPrompt?.topic || outcome?.topic || "general";

      const completedAt = parseTimestamp(
        step.created_at,
        run?.created_at,
        scan?.scanned_at,
      );

      list.push({
        id: step.id,
        runId: step.run_id || "—",
        seq: step.seq,
        phrase,
        normalizedPhrase: phrase.toLowerCase(),
        promptId,
        promptQuery,
        topic,
        engine,
        completedAt,
        completedLabel: formatDateTime(completedAt),
        modelOutput: step.model_output,
      });
    }

    return list.sort((a, b) => b.completedAt - a.completedAt);
  }, [steps, runs, outcomes, scans, config]);

  const promptOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of enrichedSearches) {
      if (!map.has(item.promptId)) {
        map.set(item.promptId, item.promptQuery);
      }
    }
    return Array.from(map.entries()).map(([id, query]) => ({ id, query }));
  }, [enrichedSearches]);

  const filteredSearches = useMemo<EnrichedSearchStep[]>(() => {
    const q = searchText.trim().toLowerCase();
    return enrichedSearches.filter((item) => {
      if (engineFilter !== "all" && item.engine !== engineFilter) return false;
      if (promptFilter !== "all" && item.promptId !== promptFilter)
        return false;
      if (!q) return true;
      return (
        item.normalizedPhrase.includes(q) ||
        item.promptQuery.toLowerCase().includes(q) ||
        item.runId.toLowerCase().includes(q) ||
        item.engine.toLowerCase().includes(q)
      );
    });
  }, [enrichedSearches, engineFilter, promptFilter, searchText]);

  const kpis = useMemo(() => {
    const uniquePhrases = new Set<string>();
    const uniqueWords = new Set<string>();
    const uniqueRuns = new Set<string>();
    let totalWords = 0;

    for (const s of filteredSearches) {
      uniquePhrases.add(s.normalizedPhrase);
      if (s.runId && s.runId !== "—") uniqueRuns.add(s.runId);
      const words = s.phrase.split(/\s+/).filter(Boolean);
      totalWords += words.length;
      for (const tok of tokenizeKeywords(s.phrase)) {
        uniqueWords.add(tok);
      }
    }

    return {
      totalSearches: filteredSearches.length,
      uniquePhrases: uniquePhrases.size,
      uniqueWords: uniqueWords.size,
      avgWords:
        filteredSearches.length > 0
          ? (totalWords / filteredSearches.length).toFixed(1)
          : "0.0",
      coveredRuns: uniqueRuns.size,
    };
  }, [filteredSearches]);

  // Treemap data: common search words sized by frequency
  const wordTreemapData = useMemo<WordTreemapNode[]>(() => {
    const wordStats = new Map<
      string,
      { count: number; topicCounts: Map<string, number> }
    >();

    for (const s of filteredSearches) {
      for (const word of tokenizeKeywords(s.phrase)) {
        const cur = wordStats.get(word) ?? {
          count: 0,
          topicCounts: new Map<string, number>(),
        };
        cur.count += 1;
        cur.topicCounts.set(s.topic, (cur.topicCounts.get(s.topic) ?? 0) + 1);
        wordStats.set(word, cur);
      }
    }

    return Array.from(wordStats.entries())
      .map(([word, stat]) => {
        let topCategory = "general";
        let maxTopicCount = 0;
        for (const [topic, c] of stat.topicCounts.entries()) {
          if (c > maxTopicCount) {
            maxTopicCount = c;
            topCategory = topic;
          }
        }
        return {
          name: word,
          size: stat.count,
          topCategory,
          fill: TOPIC_COLORS[topCategory] ?? TOPIC_COLORS.general,
        };
      })
      .sort((a, b) => b.size - a.size)
      .slice(0, 28);
  }, [filteredSearches]);

  const activeLegendTopics = useMemo(() => {
    const set = new Set<string>();
    for (const item of wordTreemapData) {
      set.add(item.topCategory);
    }
    return Array.from(set);
  }, [wordTreemapData]);

  // Top exact search phrases bar chart
  const topPhrasesChart = useMemo(() => {
    const counts = new Map<string, { phrase: string; count: number }>();
    for (const s of filteredSearches) {
      const cur = counts.get(s.normalizedPhrase) ?? {
        phrase: s.phrase,
        count: 0,
      };
      cur.count += 1;
      counts.set(s.normalizedPhrase, cur);
    }

    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map((item) => ({
        label:
          item.phrase.length > 28
            ? `${item.phrase.slice(0, 28).trim()}…`
            : item.phrase,
        fullPhrase: item.phrase,
        count: item.count,
      }));
  }, [filteredSearches]);

  // Search activity over time chart
  const searchesOverTimeChart = useMemo(() => {
    const buckets = new Map<
      string,
      { dayKey: string; label: string; count: number }
    >();

    for (const s of filteredSearches) {
      if (!s.completedAt) continue;
      const d = new Date(s.completedAt);
      const dayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        "0",
      )}-${String(d.getDate()).padStart(2, "0")}`;
      const label = d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
      const cur = buckets.get(dayKey) ?? { dayKey, label, count: 0 };
      cur.count += 1;
      buckets.set(dayKey, cur);
    }

    return Array.from(buckets.values())
      .sort((a, b) => a.dayKey.localeCompare(b.dayKey))
      .map(({ label, count }) => ({ label, count }));
  }, [filteredSearches]);

  if (loading && steps.length === 0) {
    return (
      <div className="flex-1 p-6 bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="text-sm text-slate-400">
          Analyzing AI agent web_search queries...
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
              Failed to load keyword analysis
            </p>
            <p className="text-xs text-rose-200/80 mt-1">{error}</p>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={() => void onRefresh()}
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
      {/* Header & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-slate-50">
              Keyword Analysis
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              web_search
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Search phrases issued by the AI agent (
            <code className="text-slate-300">tool_name = Web search</code>),
            mapped by <code className="text-slate-300">run_id</code> to prompts
            and completion timestamps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Filter search phrase or prompt..."
            aria-label="Filter search phrases"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />

          <select
            value={promptFilter}
            onChange={(e) => setPromptFilter(e.target.value)}
            aria-label="Filter by prompt"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 max-w-56"
          >
            <option value="all">All Prompts ({promptOptions.length})</option>
            {promptOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.query}
              </option>
            ))}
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

          {onRefresh && (
            <button
              type="button"
              onClick={() => void onRefresh()}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
            >
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Web Search Queries</div>
          <div className="text-2xl font-semibold text-sky-400 mt-1">
            {kpis.totalSearches}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            <code className="text-slate-300">web_search</code> steps matched
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Common Search Words</div>
          <div className="text-2xl font-semibold text-emerald-400 mt-1">
            {kpis.uniqueWords}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Distinct keywords across {kpis.uniquePhrases} phrases
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Avg. Query Length</div>
          <div className="text-2xl font-semibold text-cyan-400 mt-1">
            {kpis.avgWords}{" "}
            <span className="text-sm font-normal text-slate-400">words</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Across {kpis.coveredRuns} runs
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Unique Search Phrases</div>
          <div className="text-2xl font-semibold text-indigo-400 mt-1">
            {kpis.uniquePhrases}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Linked via <code className="text-slate-300">run_id</code>
          </div>
        </div>
      </div>

      {/* Treemap: Common Search Words (Larger = More Common) */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-slate-100">
              Common Search Words Treemap
            </h2>
            <p className="text-xs text-slate-400">
              More frequent search words appear in larger blocks; colored by
              dominant prompt topic
            </p>
          </div>

          {activeLegendTopics.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
              {activeLegendTopics.map((topic) => (
                <span key={topic} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm inline-block"
                    style={{
                      backgroundColor:
                        TOPIC_COLORS[topic] ?? TOPIC_COLORS.general,
                    }}
                  />
                  <span className="capitalize">{topic}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="h-72 w-full">
          {wordTreemapData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <Treemap
                data={wordTreemapData}
                dataKey="size"
                nameKey="name"
                stroke="#020617"
                isAnimationActive={false}
                content={<WordTreemapCell />}
              >
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "0.5rem",
                    fontSize: "12px",
                    color: "#f8fafc",
                  }}
                  formatter={(value: unknown, _name: unknown, props) => {
                    const payload = props?.payload as
                      | WordTreemapNode
                      | undefined;
                    return [
                      `${String(value)} occurrence${Number(value) === 1 ? "" : "s"} (${payload?.topCategory ?? "general"})`,
                      payload?.name ?? "Word",
                    ];
                  }}
                />
              </Treemap>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              No <code className="text-slate-400">web_search</code> words
              available for the treemap.
            </div>
          )}
        </div>
      </div>

      {/* Supporting Charts: Top Search Phrases & Searches Over Time */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Top Search Phrases
            </h2>
            <p className="text-xs text-slate-400">
              Most frequently executed{" "}
              <code className="text-slate-300">query</code> strings
            </p>
          </div>
          <div className="h-64 w-full">
            {topPhrasesChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topPhrasesChart}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    stroke="#334155"
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={145}
                    tick={{ fill: "#cbd5e1", fontSize: 11 }}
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
                  <Bar
                    dataKey="count"
                    name="Searches"
                    fill="#38bdf8"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No search phrases recorded yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Search Queries Over Time
            </h2>
            <p className="text-xs text-slate-400">
              Daily count of <code className="text-slate-300">web_search</code>{" "}
              steps completed
            </p>
          </div>
          <div className="h-64 w-full">
            {searchesOverTimeChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={searchesOverTimeChart}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    stroke="#334155"
                  />
                  <YAxis
                    allowDecimals={false}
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
                  <Bar
                    dataKey="count"
                    name="Web Searches"
                    fill="#34d399"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No timestamped search history available yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Search Phrase Log Connected to Prompt & Completion Time */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-medium text-slate-100">
              Search Phrase Log
            </h2>
            <p className="text-xs text-slate-400">
              Each <code className="text-slate-300">web_search</code> query
              linked by <code className="text-slate-300">run_id</code> to its
              monitored prompt and date/time
            </p>
          </div>
          <span className="text-xs text-slate-400">
            {filteredSearches.length} searches
          </span>
        </div>

        {filteredSearches.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Search Phrase</th>
                  <th className="py-2 px-2 font-medium">Prompt</th>
                  <th className="py-2 px-2 font-medium">Engine</th>
                  <th className="py-2 px-2 font-medium">Run ID</th>
                  <th className="py-2 px-2 font-medium">Completed At</th>
                  <th className="py-2 pl-2 font-medium">Results</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredSearches.map((item) => {
                  const isOpen = expandedRowId === item.id;
                  return (
                    <React.Fragment key={item.id}>
                      <tr className="hover:bg-slate-800/30 transition">
                        <td className="py-2.5 pr-3 text-sky-300 font-medium">
                          {item.phrase}
                        </td>
                        <td className="py-2.5 px-2 text-slate-200 max-w-xs">
                          <div className="truncate">{item.promptQuery}</div>
                        </td>
                        <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">
                          {item.engine}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                          {item.runId !== "—"
                            ? `${item.runId.slice(0, 8)}…`
                            : "—"}
                        </td>
                        <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">
                          {item.completedLabel}
                        </td>
                        <td className="py-2.5 pl-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRowId(isOpen ? null : item.id)
                            }
                            className="text-[11px] font-medium text-cyan-300 hover:underline"
                          >
                            {isOpen ? "Hide" : "Output"}
                          </button>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr className="bg-slate-950/70">
                          <td colSpan={6} className="p-3.5 space-y-2 text-xs">
                            <div className="flex flex-wrap gap-4 text-[11px] text-slate-400">
                              <span>
                                Full Run ID:{" "}
                                <code className="text-slate-200">
                                  {item.runId}
                                </code>
                              </span>
                              <span>
                                Step Seq:{" "}
                                <code className="text-slate-200">
                                  #{item.seq}
                                </code>
                              </span>
                              <span>
                                Category:{" "}
                                <code className="text-slate-200">
                                  {item.topic}
                                </code>
                              </span>
                            </div>
                            <pre className="max-h-56 overflow-auto rounded bg-slate-900 border border-slate-800 p-2.5 font-mono text-[11px] text-emerald-200/90">
                              {formatPayload(item.modelOutput)}
                            </pre>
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
            No <code className="text-slate-400">web_search</code> queries match
            the current filters.
          </p>
        )}
      </div>
    </div>
  );
}
