"use client";

import { StatsSummary } from "@/src/hook/stats";
import { PromptEngineOutcome, ScanRecord } from "@/src/interface/result";
import { useMemo, useState } from "react";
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

export interface VisibilityPageProps {
  scans: ScanRecord[];
  outcomes: PromptEngineOutcome[];
  summary: StatsSummary;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void | Promise<void>;
  onSelectRun?: (runId: string) => void;
}

type ChartRangeDays = 7 | 14 | 30;

const CHART_RANGE_OPTIONS: { days: ChartRangeDays; label: string }[] = [
  { days: 7, label: "Last 7 days" },
  { days: 14, label: "Last 14 days" },
  { days: 30, label: "Last 30 days" },
];

function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

function formatScanLabel(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return "Scan";
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function VisibilityPage({
  scans,
  outcomes,
  summary,
  loading = false,
  error = null,
  onRefresh,
  onSelectRun,
}: VisibilityPageProps) {
  const [engineFilter, setEngineFilter] = useState<string>("all");
  const [onlyCited, setOnlyCited] = useState<boolean>(false);
  const [chartDays, setChartDays] = useState<ChartRangeDays>(30);

  const availableEngines = useMemo(() => {
    const set = new Set<string>();
    for (const o of outcomes) {
      if (o.engine) set.add(o.engine);
    }
    return Array.from(set);
  }, [outcomes]);

  const filteredOutcomes = useMemo(() => {
    return outcomes.filter((o) => {
      if (engineFilter !== "all" && o.engine !== engineFilter) return false;
      if (onlyCited && !o.cited) return false;
      return true;
    });
  }, [outcomes, engineFilter, onlyCited]);

  const chartOutcomes = useMemo(() => {
    // eslint-disable-next-line react-hooks/purity
    const cutoffMs = Date.now() - chartDays * 24 * 60 * 60 * 1000;
    const scanMap = new Map<string, ScanRecord>();
    for (const s of scans) {
      if (s.id) scanMap.set(s.id, s);
    }

    return filteredOutcomes.filter((o) => {
      const scanTs = scanMap.get(o.scan_id)?.scanned_at;
      if (typeof scanTs === "number" && scanTs > 0) {
        return scanTs >= cutoffMs;
      }
      // Fallback if scan timestamp isn't present: keep recent items when possible
      return true;
    });
  }, [scans, filteredOutcomes, chartDays]);

  const scanTrendData = useMemo(() => {
    const scanMap = new Map<string, ScanRecord>();
    for (const s of scans) {
      if (s.id) scanMap.set(s.id, s);
    }

    const grouped = new Map<
      string,
      {
        scan_id: string;
        scanned_at: number;
        total: number;
        mentioned: number;
        cited: number;
      }
    >();

    for (const o of chartOutcomes) {
      const scanMeta = scanMap.get(o.scan_id);
      const ts = scanMeta?.scanned_at ?? 0;
      const existing = grouped.get(o.scan_id) ?? {
        scan_id: o.scan_id,
        scanned_at: ts,
        total: 0,
        mentioned: 0,
        cited: 0,
      };
      existing.total += 1;
      if (o.mentioned) existing.mentioned += 1;
      if (o.cited) existing.cited += 1;
      if (ts && !existing.scanned_at) existing.scanned_at = ts;
      grouped.set(o.scan_id, existing);
    }

    return Array.from(grouped.values())
      .sort((a, b) => a.scanned_at - b.scanned_at)
      .map((item, idx) => ({
        name: item.scanned_at
          ? formatScanLabel(item.scanned_at)
          : `Scan #${idx + 1}`,
        mentionRate:
          item.total > 0 ? Math.round((item.mentioned / item.total) * 100) : 0,
        citationRate:
          item.total > 0 ? Math.round((item.cited / item.total) * 100) : 0,
        mentions: item.mentioned,
        citations: item.cited,
        total: item.total,
      }));
  }, [scans, chartOutcomes]);

  const engineChartData = useMemo(() => {
    const map = new Map<
      string,
      { engine: string; total: number; mentioned: number; cited: number }
    >();

    for (const o of chartOutcomes) {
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
      total: row.total,
    }));
  }, [chartOutcomes]);

  const promptPerformance = useMemo(() => {
    const map = new Map<
      string,
      {
        prompt_id: string;
        query: string;
        topic?: string | null;
        total: number;
        mentioned: number;
        cited: number;
        ranks: number[];
      }
    >();

    for (const o of filteredOutcomes) {
      const key = o.prompt_id || o.query;
      const cur = map.get(key) ?? {
        prompt_id: o.prompt_id,
        query: o.query,
        topic: o.topic,
        total: 0,
        mentioned: 0,
        cited: 0,
        ranks: [],
      };
      cur.total += 1;
      if (o.mentioned) cur.mentioned += 1;
      if (o.cited) cur.cited += 1;
      if (typeof o.rank_position === "number") cur.ranks.push(o.rank_position);
      map.set(key, cur);
    }

    return Array.from(map.values()).map((p) => ({
      ...p,
      mentionRate: p.total > 0 ? p.mentioned / p.total : 0,
      citationRate: p.total > 0 ? p.cited / p.total : 0,
      avgRank:
        p.ranks.length > 0
          ? (p.ranks.reduce((a, b) => a + b, 0) / p.ranks.length).toFixed(1)
          : "—",
    }));
  }, [filteredOutcomes]);

  const topCitedUrls = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of filteredOutcomes) {
      for (const url of o.cited_urls ?? []) {
        if (!url) continue;
        counts.set(url, (counts.get(url) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [filteredOutcomes]);

  const totalUniqueUrls = useMemo(() => {
    const set = new Set<string>();
    for (const o of filteredOutcomes) {
      for (const u of o.cited_urls ?? []) set.add(u);
    }
    return set.size;
  }, [filteredOutcomes]);

  if (loading && outcomes.length === 0) {
    return (
      <div className="flex-1 p-6 bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="text-sm text-slate-400">
          Loading visibility &amp; citation metrics...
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
              Failed to load visibility data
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
              Visibility &amp; Citations
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              Core
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Brand mention rate, domain citation rate, citation rank, and source
            URLs across AI runs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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

          <button
            type="button"
            onClick={() => setOnlyCited((prev) => !prev)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              onlyCited
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
            }`}
          >
            Cited Only
          </button>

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

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Mention Rate</div>
          <div className="text-2xl font-semibold text-slate-50 mt-1">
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
            {summary.citationCount} domain citations
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Avg. Citation Rank</div>
          <div className="text-2xl font-semibold text-cyan-400 mt-1">
            {summary.avgRankPosition !== null
              ? `#${summary.avgRankPosition}`
              : "—"}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            First target URL position in cited list
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Unique Cited URLs</div>
          <div className="text-2xl font-semibold text-indigo-400 mt-1">
            {totalUniqueUrls}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Across {filteredOutcomes.length} filtered runs
          </div>
        </div>
      </div>

      {/* Charts Range Selector & Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-slate-200">
              Performance Charts
            </h2>
            <p className="text-xs text-slate-400">
              Showing data for the{" "}
              {CHART_RANGE_OPTIONS.find(
                (o) => o.days === chartDays,
              )?.label.toLowerCase()}
            </p>
          </div>

          <div
            role="group"
            aria-label="Chart time range"
            className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-0.5"
          >
            {CHART_RANGE_OPTIONS.map((opt) => {
              const active = chartDays === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setChartDays(opt.days)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    active
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                      : "text-slate-400 hover:text-slate-200 border border-transparent"
                  }`}
                >
                  {opt.days}d
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {/* Mention & Citation Rate Over Scans */}
          <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
            <div className="mb-3">
              <h3 className="text-sm font-medium text-slate-100">
                Visibility Trend Over Scans
              </h3>
              <p className="text-xs text-slate-400">
                Mention rate vs. citation rate (%) across scan runs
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
                        id="mentionFill"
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
                        id="citationFill"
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
                      fill="url(#mentionFill)"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="citationRate"
                      name="Citation Rate (%)"
                      stroke="#34d399"
                      fill="url(#citationFill)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  No scan trend data in the last {chartDays} days.
                </div>
              )}
            </div>
          </div>

          {/* Engine Comparison Bar Chart */}
          <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
            <div className="mb-3">
              <h3 className="text-sm font-medium text-slate-100">
                Aggregated Visibility by AI Engine ({chartDays}d)
              </h3>
              <p className="text-xs text-slate-400">
                Average mention &amp; citation rate across all runs in the last{" "}
                {chartDays} days
              </p>
            </div>

            <div className="h-64 w-full">
              {engineChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={engineChartData}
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
                  No engine breakdown data in the last {chartDays} days.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Prompt Performance & Top Cited URLs on Two Rows */}
      <div className="space-y-5">
        {/* Row 1: Per-Prompt Table */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <h2 className="text-sm font-medium text-slate-100 mb-3">
            Prompt Visibility Breakdown
          </h2>

          {promptPerformance.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Prompt</th>
                    <th className="py-2 px-2 font-medium">Stage</th>
                    <th className="py-2 px-2 font-medium">Mentioned</th>
                    <th className="py-2 px-2 font-medium">Cited</th>
                    <th className="py-2 pl-2 font-medium">Avg Rank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {promptPerformance.map((p) => (
                    <tr
                      key={p.prompt_id || p.query}
                      className="hover:bg-slate-800/30"
                    >
                      <td className="py-2.5 pr-3 text-slate-200 max-w-xl truncate">
                        {p.query}
                      </td>
                      <td className="py-2.5 px-2 text-slate-400 capitalize">
                        {p.topic || "—"}
                      </td>
                      <td className="py-2.5 px-2 text-sky-300 font-medium whitespace-nowrap">
                        {formatPercent(p.mentionRate)} ({p.mentioned}/{p.total})
                      </td>
                      <td className="py-2.5 px-2 text-emerald-300 font-medium whitespace-nowrap">
                        {formatPercent(p.citationRate)} ({p.cited}/{p.total})
                      </td>
                      <td className="py-2.5 pl-2 text-slate-300 whitespace-nowrap">
                        {p.avgRank}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-6 text-center">
              No prompt outcomes recorded yet. Run a scan to populate visibility
              metrics.
            </p>
          )}
        </div>

        {/* Row 2: Top Cited URLs */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <h2 className="text-sm font-medium text-slate-100 mb-3">
            Top Cited URLs
          </h2>

          {topCitedUrls.length > 0 ? (
            <ul className="space-y-2.5">
              {topCitedUrls.map(([url, count]) => (
                <li
                  key={url}
                  className="flex items-center justify-between gap-2 text-xs rounded-lg bg-slate-950/70 border border-slate-800/70 px-3 py-2"
                >
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-300 hover:underline truncate"
                    title={url}
                  >
                    {url}
                  </a>
                  <span className="shrink-0 px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                    {count}×
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 py-6 text-center">
              No cited URLs captured yet.
            </p>
          )}
        </div>
      </div>

      {/* Recent Outcomes & Run IDs */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-slate-100">
            Recent Run Outcomes
          </h2>
          <span className="text-xs text-slate-400">
            Showing {Math.min(filteredOutcomes.length, 25)} of{" "}
            {filteredOutcomes.length}
          </span>
        </div>

        {filteredOutcomes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Engine</th>
                  <th className="py-2 px-2 font-medium">Query</th>
                  <th className="py-2 px-2 font-medium">Mention</th>
                  <th className="py-2 px-2 font-medium">Cited</th>
                  <th className="py-2 px-2 font-medium">Rank</th>
                  <th className="py-2 pl-2 font-medium">Run</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredOutcomes.slice(0, 25).map((item) => (
                  <tr
                    key={`${item.scan_id}-${item.run_id}-${item.engine}-${item.prompt_id}`}
                    className="hover:bg-slate-800/30"
                  >
                    <td className="py-2 pr-3 font-medium text-slate-200">
                      {item.engine}
                    </td>
                    <td className="py-2 px-2 text-slate-300 max-w-md truncate">
                      {item.query}
                    </td>
                    <td className="py-2 px-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          item.mentioned
                            ? "bg-sky-500/15 text-sky-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {item.mentioned ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="py-2 px-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          item.cited
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {item.cited ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-slate-300">
                      {item.rank_position ? `#${item.rank_position}` : "—"}
                    </td>
                    <td className="py-2 pl-2">
                      {onSelectRun ? (
                        <button
                          type="button"
                          onClick={() => onSelectRun(item.run_id)}
                          className="font-mono text-[11px] text-cyan-300 hover:underline"
                        >
                          {item.run_id.slice(0, 8)}…
                        </button>
                      ) : (
                        <span className="font-mono text-[11px] text-slate-400">
                          {item.run_id ? `${item.run_id.slice(0, 8)}…` : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-6 text-center">
            No matching outcomes.
          </p>
        )}
      </div>
    </div>
  );
}
