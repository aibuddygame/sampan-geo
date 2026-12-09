"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { StatsSummary } from "@/src/hook/stats";
import type { PromptEngineOutcome, ScanRecord } from "@/src/interface/result";
import type { MonitoredPrompt } from "@/src/interface/site";
import type { RunDocument, RunStepDocument } from "@/app/api/geo-runs/route";
import { useSiteConfig } from "@/src/hook/site";

export interface AgentActivityPageProps {
  scans: ScanRecord[];
  runs: RunDocument[];
  steps: RunStepDocument[];
  outcomes: PromptEngineOutcome[];
  summary: StatsSummary;
  loading?: boolean;
  error?: string | null;
  refresh: () => void | Promise<void>;
}

function formatDateTime(value?: string | number | Date | null): string {
  if (value === undefined || value === null || value === "") return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getSearchQuery(step: RunStepDocument): string | null {
  if (step.tool_name !== "web_search") return null;
  const q = step.arguments?.query;
  return typeof q === "string" && q.trim() ? q.trim() : null;
}

function getFetchUrl(step: RunStepDocument): string | null {
  if (step.tool_name !== "fetch_page") return null;
  const url = step.arguments?.url;
  return typeof url === "string" && url.trim() ? url.trim() : null;
}

function getFetchTopic(step: RunStepDocument): string | null {
  if (step.tool_name !== "fetch_page") return null;
  const topic = step.arguments?.topic;
  return typeof topic === "string" && topic.trim() ? topic.trim() : null;
}

function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return rawUrl;
  }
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

export default function AgentActivityPage({
  runs = [],
  steps,
  outcomes = [],
  summary,
  loading = false,
  error = null,
  refresh: onRefresh,
}: AgentActivityPageProps) {
  const config = useSiteConfig();

  const [engineFilter, setEngineFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedPromptKey, setExpandedPromptKey] = useState<string | null>(
    null,
  );
  const [expandedStepIds, setExpandedStepIds] = useState<
    Record<string, boolean>
  >({});
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);

  const configuredPrompts = useMemo<MonitoredPrompt[]>(
    () => config?.prompts ?? [],
    [config],
  );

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

  const runById = useMemo(() => {
    const map = new Map<string, RunDocument>();
    for (const r of runs) {
      if (r.id) map.set(r.id, r);
    }
    return map;
  }, [runs]);

  const selectedRunDetails = useMemo(() => {
    if (!selectedRunId) return null;
    const run = runById.get(selectedRunId) ?? null;
    const runSteps = steps
      .filter((s) => s.run_id === selectedRunId)
      .sort((a, b) => a.seq - b.seq);
    const outcome = outcomes.find((o) => o.run_id === selectedRunId) ?? null;

    return {
      runId: selectedRunId,
      run,
      steps: runSteps,
      outcome,
    };
  }, [selectedRunId, runById, steps, outcomes]);

  const promptActivityRows = useMemo(() => {
    const promptById = new Map<string, MonitoredPrompt>();
    for (const p of configuredPrompts) {
      promptById.set(p.id, p);
    }

    const metaByRunId = new Map<
      string,
      { promptId?: string; query?: string; engine?: string }
    >();
    for (const o of outcomes) {
      if (o.run_id) {
        metaByRunId.set(o.run_id, {
          promptId: o.prompt_id,
          query: o.query,
          engine: o.engine,
        });
      }
    }

    const grouped = new Map<
      string,
      {
        key: string;
        promptId: string;
        query: string;
        topic?: string | null;
        runIds: Set<string>;
        engines: Set<string>;
        searchCount: number;
        visitedCount: number;
        visitedUrls: Set<string>;
        visitedDomains: Set<string>;
        searchQueries: string[];
        steps: RunStepDocument[];
      }
    >();

    const ensureEntry = (
      rawPromptId: string | undefined,
      rawQuery: string | undefined,
      topic?: string | null,
    ) => {
      const matchedCfg = rawPromptId ? promptById.get(rawPromptId) : undefined;
      const key =
        matchedCfg?.id ||
        (rawPromptId && rawPromptId.trim()) ||
        (rawQuery && rawQuery.trim()) ||
        "unassigned-prompt";

      const existing = grouped.get(key);
      if (existing) {
        if (!existing.topic && (matchedCfg?.topic || topic)) {
          existing.topic = matchedCfg?.topic || topic;
        }
        return existing;
      }

      const entry = {
        key,
        promptId: matchedCfg?.id || rawPromptId || "—",
        query: matchedCfg?.query || rawQuery || "Unattributed Agent Run",
        topic: matchedCfg?.topic ?? topic ?? null,
        runIds: new Set<string>(),
        engines: new Set<string>(),
        searchCount: 0,
        visitedCount: 0,
        visitedUrls: new Set<string>(),
        visitedDomains: new Set<string>(),
        searchQueries: [] as string[],
        steps: [] as RunStepDocument[],
      };
      grouped.set(key, entry);
      return entry;
    };

    for (const p of configuredPrompts) {
      ensureEntry(p.id, p.query, p.topic);
    }

    for (const r of runs) {
      const outcomeMeta = r.id ? metaByRunId.get(r.id) : undefined;
      const promptId = r.prompt_id || outcomeMeta?.promptId;
      const query = r.question || outcomeMeta?.query;
      const entry = ensureEntry(promptId, query);
      if (r.id) entry.runIds.add(r.id);
      const eng = r.engine || outcomeMeta?.engine;
      if (eng) entry.engines.add(String(eng));
    }

    for (const step of steps) {
      if (step.tool_name !== "web_search" && step.tool_name !== "fetch_page") {
        continue;
      }

      const run = step.run_id ? runById.get(step.run_id) : undefined;
      const outcomeMeta = step.run_id
        ? metaByRunId.get(step.run_id)
        : undefined;
      const engineName = run?.engine || outcomeMeta?.engine;

      if (
        engineFilter !== "all" &&
        (!engineName || String(engineName) !== engineFilter)
      ) {
        continue;
      }

      const entry = ensureEntry(
        run?.prompt_id || outcomeMeta?.promptId,
        run?.question || outcomeMeta?.query,
      );

      if (step.run_id) entry.runIds.add(step.run_id);
      if (engineName) entry.engines.add(String(engineName));
      entry.steps.push(step);

      if (step.tool_name === "web_search") {
        entry.searchCount += 1;
        const sq = getSearchQuery(step);
        if (sq) entry.searchQueries.push(sq);
      } else if (step.tool_name === "fetch_page") {
        entry.visitedCount += 1;
        const url = getFetchUrl(step);
        if (url) {
          entry.visitedUrls.add(url);
          entry.visitedDomains.add(getHostname(url));
        }
      }
    }

    return Array.from(grouped.values())
      .map((row) => ({
        ...row,
        sortedSteps: [...row.steps].sort((a, b) => {
          if (a.run_id === b.run_id) return a.seq - b.seq;
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        }),
        visitedDomainCount: row.visitedDomains.size,
      }))
      .filter((row) => {
        if (engineFilter !== "all" && row.steps.length === 0) {
          return false;
        }
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          row.query.toLowerCase().includes(q) ||
          row.promptId.toLowerCase().includes(q) ||
          Array.from(row.visitedDomains).some((d) =>
            d.toLowerCase().includes(q),
          ) ||
          row.searchQueries.some((sq) => sq.toLowerCase().includes(q))
        );
      })
      .sort(
        (a, b) =>
          b.searchCount + b.visitedCount - (a.searchCount + a.visitedCount),
      );
  }, [
    configuredPrompts,
    runs,
    runById,
    steps,
    outcomes,
    engineFilter,
    searchQuery,
  ]);

  const totals = useMemo(() => {
    let totalSearches = 0;
    let totalSitesVisited = 0;
    const allDomains = new Set<string>();

    for (const row of promptActivityRows) {
      totalSearches += row.searchCount;
      totalSitesVisited += row.visitedCount;
      for (const d of row.visitedDomains) allDomains.add(d);
    }

    const activePrompts = promptActivityRows.filter(
      (r) => r.searchCount > 0 || r.visitedCount > 0,
    ).length;

    return {
      totalSearches,
      totalSitesVisited,
      uniqueDomains: allDomains.size,
      activePrompts,
    };
  }, [promptActivityRows]);

  const chartData = useMemo(() => {
    return promptActivityRows.slice(0, 10).map((row, idx) => ({
      label:
        row.query.length > 26
          ? `${row.query.slice(0, 26).trim()}…`
          : row.query || `Prompt ${idx + 1}`,
      fullQuery: row.query,
      webSearches: row.searchCount,
      sitesVisited: row.visitedCount,
    }));
  }, [promptActivityRows]);

  const toggleStepExpand = (stepId: string) => {
    setExpandedStepIds((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  if (loading && steps.length === 0 && configuredPrompts.length === 0) {
    return (
      <div className="flex-1 p-6 bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="text-sm text-slate-400">
          Loading agent search &amp; site visit activity...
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
              Failed to load agent activity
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
      {/* Header & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-slate-50">
              Agent Activity
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              Traces
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            How many web searches (
            <code className="text-slate-300">web_search</code>) the AI agent ran
            and how many websites (
            <code className="text-slate-300">fetch_page</code>) it visited for
            each prompt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter prompt, domain, query..."
            aria-label="Filter agent activity"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />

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

      {/* Selected Run Inspector Drawer / Panel */}
      {selectedRunDetails && (
        <div className="rounded-xl bg-slate-900/95 border border-cyan-500/30 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-cyan-300">
                  Run Inspector
                </span>
                <span className="font-mono text-xs text-slate-200">
                  {selectedRunDetails.runId}
                </span>
                {selectedRunDetails.run?.status && (
                  <span className="px-2 py-0.5 rounded text-[11px] bg-slate-800 text-slate-300">
                    {selectedRunDetails.run.status}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">
                {selectedRunDetails.run?.question ||
                  selectedRunDetails.outcome?.query ||
                  "Agent run trace"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedRunId(null)}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-slate-950/80 border border-slate-800/80 p-2.5">
              <div className="text-[11px] text-slate-400">Model / Engine</div>
              <div className="text-slate-200 font-medium mt-0.5">
                {selectedRunDetails.run?.model || "—"}{" "}
                {selectedRunDetails.run?.engine
                  ? `(${selectedRunDetails.run.engine})`
                  : selectedRunDetails.outcome?.engine
                    ? `(${selectedRunDetails.outcome.engine})`
                    : ""}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/80 border border-slate-800/80 p-2.5">
              <div className="text-[11px] text-slate-400">Steps in Run</div>
              <div className="text-slate-200 font-medium mt-0.5">
                {selectedRunDetails.steps.length}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/80 border border-slate-800/80 p-2.5">
              <div className="text-[11px] text-slate-400">Created</div>
              <div className="text-slate-200 font-medium mt-0.5">
                {formatDateTime(selectedRunDetails.run?.created_at)}
              </div>
            </div>
          </div>

          {selectedRunDetails.run?.final_answer && (
            <div className="rounded-lg bg-slate-950/80 border border-slate-800/80 p-3 text-xs">
              <div className="text-[11px] font-medium text-slate-400 mb-1">
                Final Answer
              </div>
              <p className="text-slate-200 whitespace-pre-wrap">
                {selectedRunDetails.run.final_answer}
              </p>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-200">
              Execution Steps ({selectedRunDetails.steps.length})
            </div>
            {selectedRunDetails.steps.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {selectedRunDetails.steps.map((st) => (
                  <div
                    key={st.id}
                    className="rounded-lg bg-slate-950/90 border border-slate-800 p-2.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400">
                          #{st.seq}
                        </span>
                        <span className="font-mono text-[11px] text-cyan-300">
                          {st.tool_name}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(st.created_at)}
                      </span>
                    </div>
                    <pre className="max-h-32 overflow-auto rounded bg-slate-900 border border-slate-800/80 p-2 font-mono text-[11px] text-slate-200">
                      {formatPayload(st.arguments)}
                    </pre>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No step records found for this run.
              </p>
            )}
          </div>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Web Searches</div>
          <div className="text-2xl font-semibold text-sky-400 mt-1">
            {totals.totalSearches}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            <code className="text-slate-300">web_search</code> calls across{" "}
            {promptActivityRows.length} prompts
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Websites Visited</div>
          <div className="text-2xl font-semibold text-emerald-400 mt-1">
            {totals.totalSitesVisited}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            <code className="text-slate-300">fetch_page</code> calls (
            {totals.uniqueDomains} unique domains)
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Prompts With Activity</div>
          <div className="text-2xl font-semibold text-cyan-400 mt-1">
            {totals.activePrompts}{" "}
            <span className="text-sm font-normal text-slate-400">
              / {promptActivityRows.length}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {summary.totalRuns} total runs recorded
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Logged Tool Steps</div>
          <div className="text-2xl font-semibold text-indigo-400 mt-1">
            {totals.totalSearches + totals.totalSitesVisited}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Search &amp; page fetch steps
          </div>
        </div>
      </div>

      {/* Per-Prompt Search & Site Visit Chart */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="mb-3">
          <h2 className="text-sm font-medium text-slate-100">
            Web Searches &amp; Websites Visited per Prompt
          </h2>
          <p className="text-xs text-slate-400">
            <code className="text-slate-300">web_search</code> and{" "}
            <code className="text-slate-300">fetch_page</code> counts for each
            prompt
          </p>
        </div>

        <div className="h-64 w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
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
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="webSearches"
                  name="Web Searches (web_search)"
                  fill="#38bdf8"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="sitesVisited"
                  name="Websites Visited (fetch_page)"
                  fill="#34d399"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              No agent search or site visit data available yet.
            </div>
          )}
        </div>
      </div>

      {/* Per-Prompt Activity Table & Step Inspector */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-slate-100">
            Prompt Activity Breakdown
          </h2>
          <span className="text-xs text-slate-400">
            {promptActivityRows.length} prompts
          </span>
        </div>

        {promptActivityRows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Prompt</th>
                  <th className="py-2 px-2 font-medium">Web Searches</th>
                  <th className="py-2 px-2 font-medium">Websites Visited</th>
                  <th className="py-2 px-2 font-medium">Unique Domains</th>
                  <th className="py-2 px-2 font-medium">Runs</th>
                  <th className="py-2 pl-2 font-medium">Steps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {promptActivityRows.map((row) => {
                  const isExpanded = expandedPromptKey === row.key;
                  const domainsList = Array.from(row.visitedDomains);

                  return (
                    <React.Fragment key={row.key}>
                      <tr className="hover:bg-slate-800/30 transition">
                        <td className="py-2.5 pr-3 text-slate-200 max-w-md">
                          <div className="truncate font-medium">
                            {row.query}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 truncate">
                            {row.promptId}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-sky-300 font-medium whitespace-nowrap">
                          {row.searchCount}
                        </td>
                        <td className="py-2.5 px-2 text-emerald-300 font-medium whitespace-nowrap">
                          {row.visitedCount}
                        </td>
                        <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">
                          {row.visitedDomainCount}
                        </td>
                        <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">
                          {row.runIds.size}
                        </td>
                        <td className="py-2.5 pl-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPromptKey(isExpanded ? null : row.key)
                            }
                            className="text-[11px] font-medium text-cyan-300 hover:underline"
                          >
                            {isExpanded
                              ? "Hide"
                              : `Inspect (${row.sortedSteps.length})`}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-950/70">
                          <td colSpan={6} className="p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="text-slate-400">
                                Visited sites:{" "}
                                <span className="text-slate-200">
                                  {domainsList.length > 0
                                    ? domainsList.join(", ")
                                    : "None recorded"}
                                </span>
                              </div>
                              {row.searchQueries.length > 0 && (
                                <div className="text-slate-400">
                                  Search queries:{" "}
                                  <span className="text-sky-300">
                                    {row.searchQueries.join(" · ")}
                                  </span>
                                </div>
                              )}
                            </div>

                            {row.sortedSteps.length > 0 ? (
                              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                {row.sortedSteps.map((st) => {
                                  const stepOpen = Boolean(
                                    expandedStepIds[st.id],
                                  );
                                  const url = getFetchUrl(st);
                                  const topic = getFetchTopic(st);
                                  const sq = getSearchQuery(st);

                                  return (
                                    <div
                                      key={st.id}
                                      className="rounded-lg border border-slate-800 bg-slate-900/90"
                                    >
                                      <div className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 text-left text-xs">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            toggleStepExpand(st.id)
                                          }
                                          className="flex flex-wrap items-center gap-2 min-w-0 flex-1 text-left"
                                        >
                                          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">
                                            #{st.seq}
                                          </span>
                                          <span className="rounded bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                                            {st.tool_name}
                                          </span>
                                          <span className="text-slate-300 truncate max-w-md">
                                            {sq
                                              ? `query: "${sq}"`
                                              : url
                                                ? topic
                                                  ? `${url} · ${topic}`
                                                  : url
                                                : st.tool_call_id}
                                          </span>
                                        </button>

                                        <div className="flex items-center gap-2.5 text-[11px] text-slate-400">
                                          {st.run_id && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setSelectedRunId(st.run_id)
                                              }
                                              className="font-mono text-cyan-300 hover:underline"
                                            >
                                              Run {st.run_id.slice(0, 8)}…
                                            </button>
                                          )}
                                          <span>
                                            {formatDateTime(st.created_at)}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              toggleStepExpand(st.id)
                                            }
                                            className="text-slate-200 hover:underline"
                                          >
                                            {stepOpen ? "Hide" : "Details"}
                                          </button>
                                        </div>
                                      </div>

                                      {stepOpen && (
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 border-t border-slate-800 p-3 text-xs">
                                          <div>
                                            <div className="mb-1 text-[11px] font-medium text-slate-400">
                                              Arguments
                                            </div>
                                            <pre className="max-h-48 overflow-auto rounded bg-slate-950 border border-slate-800 p-2.5 font-mono text-[11px] text-slate-200">
                                              {formatPayload(st.arguments)}
                                            </pre>
                                          </div>
                                          <div>
                                            <div className="mb-1 text-[11px] font-medium text-slate-400">
                                              Model Output
                                            </div>
                                            <pre className="max-h-48 overflow-auto rounded bg-slate-950 border border-slate-800 p-2.5 font-mono text-[11px] text-emerald-200/90">
                                              {formatPayload(st.model_output)}
                                            </pre>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500">
                                No search or page fetch steps recorded for this
                                prompt yet.
                              </p>
                            )}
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
            No prompt activity matches your current filters.
          </p>
        )}
      </div>
    </div>
  );
}
