"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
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

export interface OverviewPageProps {
  scans: ScanRecord[];
  runs: RunDocument[];
  steps: RunStepDocument[];
  outcomes: PromptEngineOutcome[];
  summary: StatsSummary;
  loading?: boolean;
  error?: string | null;
  refresh: () => void | Promise<void>;
}

const TOPIC_LABELS: Record<string, string> = {
  awareness: "Awareness",
  consideration: "Consideration",
  comparison: "Comparison",
  decision: "Decision",
  support: "Support",
  unassigned: "Unassigned",
};

function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

function formatScanTime(ts: number, fallbackIdx: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return `Scan #${fallbackIdx + 1}`;
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function OverviewPage({
  scans,
  runs,
  steps,
  outcomes,
  summary,
  loading = false,
  error = null,
  refresh: onRefresh,
}: OverviewPageProps) {
  const config = useSiteConfig();
  const [engineFilter, setEngineFilter] = useState<string>("all");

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

  const filteredOutcomes = useMemo(() => {
    if (engineFilter === "all") return outcomes;
    return outcomes.filter((o) => o.engine === engineFilter);
  }, [outcomes, engineFilter]);

  const scanTrendData = useMemo(() => {
    const scanMap = new Map<string, ScanRecord>();
    for (const s of scans) {
      if (s.id) scanMap.set(s.id, s);
    }

    const grouped = new Map<
      string,
      {
        scanId: string;
        ts: number;
        total: number;
        mentioned: number;
        cited: number;
      }
    >();

    for (const o of filteredOutcomes) {
      const scanMeta = scanMap.get(o.scan_id);
      const ts = scanMeta?.scanned_at ?? 0;
      const cur = grouped.get(o.scan_id) ?? {
        scanId: o.scan_id,
        ts,
        total: 0,
        mentioned: 0,
        cited: 0,
      };
      cur.total += 1;
      if (o.mentioned) cur.mentioned += 1;
      if (o.cited) cur.cited += 1;
      if (ts && !cur.ts) cur.ts = ts;
      grouped.set(o.scan_id, cur);
    }

    return Array.from(grouped.values())
      .sort((a, b) => a.ts - b.ts)
      .map((item, idx) => ({
        name: formatScanTime(item.ts, idx),
        mentionRate:
          item.total > 0 ? Math.round((item.mentioned / item.total) * 100) : 0,
        citationRate:
          item.total > 0 ? Math.round((item.cited / item.total) * 100) : 0,
      }));
  }, [scans, filteredOutcomes]);

  const enginePerformanceData = useMemo(() => {
    const map = new Map<
      string,
      { engine: string; total: number; mentioned: number; cited: number }
    >();

    for (const o of filteredOutcomes) {
      const key = o.engine || "unknown";
      const cur = map.get(key) ?? {
        engine: key,
        total: 0,
        mentioned: 0,
        cited: 0,
      };
      cur.total += 1;
      if (o.mentioned) cur.mentioned += 1;
      if (o.cited) cur.cited += 1;
      map.set(key, cur);
    }

    return Array.from(map.values()).map((row) => ({
      engine: row.engine,
      mentionRate:
        row.total > 0 ? Math.round((row.mentioned / row.total) * 100) : 0,
      citationRate:
        row.total > 0 ? Math.round((row.cited / row.total) * 100) : 0,
    }));
  }, [filteredOutcomes]);

  const verifiedAccuracyRate = useMemo(() => {
    const acc = summary.accuracyBreakdown;
    const accurate = acc?.accurate ?? 0;
    const partial = acc?.partial ?? 0;
    const inaccurate = acc?.inaccurate ?? 0;
    const verifiedTotal = accurate + partial + inaccurate;
    return verifiedTotal > 0 ? accurate / verifiedTotal : null;
  }, [summary.accuracyBreakdown]);

  const agentTotals = useMemo(() => {
    const runIdSet = new Set<string>();
    for (const o of filteredOutcomes) {
      if (o.run_id) runIdSet.add(o.run_id);
    }

    let searches = 0;
    let sitesVisited = 0;

    for (const st of steps) {
      if (
        engineFilter !== "all" &&
        runIdSet.size > 0 &&
        !runIdSet.has(st.run_id)
      ) {
        continue;
      }
      if (st.tool_name === "web_search") searches += 1;
      if (st.tool_name === "fetch_page") sitesVisited += 1;
    }

    return { searches, sitesVisited };
  }, [steps, filteredOutcomes, engineFilter]);

  const topCompetitors = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of filteredOutcomes) {
      for (const comp of o.competitors ?? []) {
        const label = comp.name || comp.domain || "Competitor";
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [filteredOutcomes]);

  const actionItems = useMemo(() => {
    const promptById = new Map<string, MonitoredPrompt>();
    for (const p of config?.prompts ?? []) {
      promptById.set(p.id, p);
    }

    const scanTsById = new Map<string, number>();
    for (const s of scans) {
      if (s.id && typeof s.scanned_at === "number" && s.scanned_at > 0) {
        scanTsById.set(s.id, s.scanned_at);
      }
    }

    // Group outcomes by category and scan to detect significant mention drops
    const byCategory = new Map<
      string,
      Map<string, { ts: number; total: number; mentioned: number }>
    >();

    for (const o of filteredOutcomes) {
      const matchedPrompt = o.prompt_id
        ? promptById.get(o.prompt_id)
        : undefined;
      const category = matchedPrompt?.topic || o.topic || "unassigned";
      const scanKey = o.scan_id || String(scanTsById.get(o.scan_id) ?? 0);
      const ts = scanTsById.get(o.scan_id) ?? 0;

      const scanMap = byCategory.get(category) ?? new Map();
      const bucket = scanMap.get(scanKey) ?? { ts, total: 0, mentioned: 0 };
      bucket.total += 1;
      if (o.mentioned) bucket.mentioned += 1;
      if (ts && !bucket.ts) bucket.ts = ts;
      scanMap.set(scanKey, bucket);
      byCategory.set(category, scanMap);
    }

    const actions: {
      id: string;
      severity: "high" | "medium";
      categoryLabel: string;
      message: string;
      recommendation: string;
    }[] = [];

    for (const [category, scanMap] of byCategory.entries()) {
      const ordered = Array.from(scanMap.values()).sort((a, b) => a.ts - b.ts);
      if (ordered.length >= 2) {
        const prev = ordered[ordered.length - 2];
        const curr = ordered[ordered.length - 1];
        if (prev.total > 0 && curr.total > 0) {
          const prevRate = prev.mentioned / prev.total;
          const currRate = curr.mentioned / curr.total;
          const dropPct = Math.round((prevRate - currRate) * 100);

          if (dropPct >= 15) {
            const label = TOPIC_LABELS[category] ?? category;
            actions.push({
              id: `drop-${category}`,
              severity: dropPct >= 30 ? "high" : "medium",
              categoryLabel: label,
              message: `Mention rate in ${label} drops significantly (${Math.round(
                prevRate * 100,
              )}% → ${Math.round(currRate * 100)}%, -${dropPct} pts)`,
              recommendation: `Audit recent ${label.toLowerCase()} prompts, engine responses, and cited sources for brand coverage gaps.`,
            });
          }
        }
      }
    }

    // Add category-level low mention rate alerts when no multi-scan drop is present
    for (const [category, scanMap] of byCategory.entries()) {
      let total = 0;
      let mentioned = 0;
      for (const b of scanMap.values()) {
        total += b.total;
        mentioned += b.mentioned;
      }
      if (total >= 2) {
        const rate = mentioned / total;
        if (rate === 0) {
          const label = TOPIC_LABELS[category] ?? category;
          actions.push({
            id: `zero-${category}`,
            severity: "high",
            categoryLabel: label,
            message: `Mention rate in ${label} is 0% across ${total} evaluated outcomes`,
            recommendation: `Strengthen brand positioning and authoritative citations targeting ${label.toLowerCase()} queries.`,
          });
        }
      }
    }

    // Surface inaccurate or negative-sentiment items as supporting actions
    for (const o of filteredOutcomes) {
      if (o.accuracy?.status === "inaccurate") {
        const label =
          TOPIC_LABELS[
            (o.prompt_id ? promptById.get(o.prompt_id)?.topic : null) ||
              o.topic ||
              "unassigned"
          ] ?? "General";
        actions.push({
          id: `acc-${o.scan_id}-${o.run_id}-${o.engine}`,
          severity: "high",
          categoryLabel: label,
          message: `Inaccurate claim on "${o.query}" (${o.engine})`,
          recommendation:
            o.accuracy.discrepancies?.[0] ||
            o.accuracy.explanation ||
            "Verify baseline facts and update source documentation.",
        });
      } else if (o.sentiment?.label === "negative") {
        const label =
          TOPIC_LABELS[
            (o.prompt_id ? promptById.get(o.prompt_id)?.topic : null) ||
              o.topic ||
              "unassigned"
          ] ?? "General";
        actions.push({
          id: `neg-${o.scan_id}-${o.run_id}-${o.engine}`,
          severity: "medium",
          categoryLabel: label,
          message: `Negative sentiment on "${o.query}" (${o.engine})`,
          recommendation:
            o.sentiment.explanation ||
            "Review response framing and address recurring pain points.",
        });
      }
    }

    return actions.slice(0, 6);
  }, [config, scans, filteredOutcomes]);

  const activePromptsCount = useMemo(
    () => (config?.prompts ?? []).filter((p) => p.enabled).length,
    [config],
  );

  if (loading && outcomes.length === 0 && scans.length === 0) {
    return (
      <div className="flex-1 p-6 bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="text-sm text-slate-400">
          Loading executive GEO overview...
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
              Failed to load overview metrics
            </p>
            <p className="text-xs text-rose-200/80 mt-1">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 border border-slate-700 transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-slate-950 text-slate-100 p-6 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-slate-50">
              Overview
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              Executive GEO Pulse
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {config?.brandName || config?.domain || "Tracked site"} ·{" "}
            {activePromptsCount}/{(config?.prompts ?? []).length} active prompts
            · {summary.totalScans} scans · {runs.length} runs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={engineFilter}
            onChange={(e) => setEngineFilter(e.target.value)}
            aria-label="Filter overview by AI engine"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="all">All Engines ({availableEngines.length})</option>
            {availableEngines.map((eng) => (
              <option key={eng} value={eng}>
                {eng}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void onRefresh()}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Action Pane */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-medium text-slate-100">Action Pane</h2>
            <p className="text-xs text-slate-400">
              Priority alerts such as significant mention-rate drops by category
              and flagged responses
            </p>
          </div>
          <span className="text-xs text-slate-400">
            {actionItems.length} {actionItems.length === 1 ? "item" : "items"}
          </span>
        </div>

        {actionItems.length > 0 ? (
          <ul className="space-y-2.5">
            {actionItems.map((item) => (
              <li
                key={item.id}
                className="rounded-lg bg-slate-950/70 border border-slate-800/70 px-3.5 py-2.5 space-y-1"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded text-[11px] font-medium ${
                      item.severity === "high"
                        ? "bg-rose-500/15 text-rose-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {item.severity === "high" ? "Action Needed" : "Watch"}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 rounded text-[11px] bg-slate-800 text-cyan-300 font-medium">
                    {item.categoryLabel}
                  </span>
                  <span className="text-slate-100 font-medium">
                    {item.message}
                  </span>
                </div>
                <p className="text-xs text-slate-400 pl-0.5">
                  {item.recommendation}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500 py-6 text-center">
            No significant category mention drops or flagged issues detected.
          </p>
        )}
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Mention Rate</div>
          <div className="text-2xl font-semibold text-sky-400 mt-1">
            {formatPercent(summary.mentionRate)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {summary.mentionCount} of {summary.totalOutcomes} outcomes
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Citation Rate</div>
          <div className="text-2xl font-semibold text-emerald-400 mt-1">
            {formatPercent(summary.citationRate)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {summary.citationCount} domain citations ·{" "}
            {summary.avgRankPosition !== null
              ? `Avg #${summary.avgRankPosition}`
              : "No rank"}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Verified Accuracy</div>
          <div className="text-2xl font-semibold text-cyan-400 mt-1">
            {verifiedAccuracyRate !== null
              ? formatPercent(verifiedAccuracyRate)
              : "—"}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {summary.accuracyBreakdown?.accurate ?? 0} accurate ·{" "}
            {summary.accuracyBreakdown?.unverified ?? 0} unverified
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Agent Research</div>
          <div className="text-2xl font-semibold text-indigo-400 mt-1">
            {agentTotals.searches}{" "}
            <span className="text-sm font-normal text-slate-400">
              searches · {agentTotals.sitesVisited} sites
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {steps.length} total tool steps across {runs.length} runs
          </div>
        </div>
      </div>

      {/* Pulse Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Visibility Trend Over Scans
            </h2>
            <p className="text-xs text-slate-400">
              Mention rate vs. citation rate (%) across recorded scans
            </p>
          </div>

          <div className="h-64 w-full">
            {scanTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={scanTrendData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="overviewMentionFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#38bdf8"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="#38bdf8"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                    <linearGradient
                      id="overviewCitationFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#34d399"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="#34d399"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="name"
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
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Area
                    type="monotone"
                    dataKey="mentionRate"
                    name="Mention Rate (%)"
                    stroke="#38bdf8"
                    fill="url(#overviewMentionFill)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="citationRate"
                    name="Citation Rate (%)"
                    stroke="#34d399"
                    fill="url(#overviewCitationFill)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No scan trend data recorded yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Visibility by AI Engine
            </h2>
            <p className="text-xs text-slate-400">
              Mention rate vs. citation rate (%) per model/engine
            </p>
          </div>

          <div className="h-64 w-full">
            {enginePerformanceData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={enginePerformanceData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="engine"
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
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="mentionRate"
                    name="Mention Rate (%)"
                    fill="#38bdf8"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="citationRate"
                    name="Citation Rate (%)"
                    fill="#34d399"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No engine data available yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section Snapshots */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-1.5">
          <div className="text-xs font-medium text-slate-200">
            Share of Voice &amp; Competitors
          </div>
          <p className="text-xs text-slate-400">
            {topCompetitors.length > 0
              ? topCompetitors
                  .map(([name, count]) => `${name} (${count})`)
                  .join(" · ")
              : `${(config?.competitors ?? []).length} configured competitors; no co-mentions yet`}
          </p>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-1.5">
          <div className="text-xs font-medium text-slate-200">
            Sentiment &amp; Framing
          </div>
          <p className="text-xs text-slate-400">
            {summary.sentimentBreakdown?.positive ?? 0} positive ·{" "}
            {summary.sentimentBreakdown?.neutral ?? 0} neutral ·{" "}
            {summary.sentimentBreakdown?.mixed ?? 0} mixed ·{" "}
            {summary.sentimentBreakdown?.negative ?? 0} negative
          </p>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-1.5">
          <div className="text-xs font-medium text-slate-200">
            Agent Activity &amp; Prompt Governance
          </div>
          <p className="text-xs text-slate-400">
            {agentTotals.searches} web searches · {agentTotals.sitesVisited}{" "}
            sites visited · {activePromptsCount} active prompts
          </p>
        </div>
      </div>
    </div>
  );
}
