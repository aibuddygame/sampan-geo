"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { StatsSummary } from "@/src/hook/stats";
import { useSiteConfig } from "@/src/hook/site";
import type {
  AccuracyStatus,
  PromptEngineOutcome,
  ScanRecord,
  SentimentLabel,
} from "@/src/interface/result";

export interface SentimentPageProps {
  scans: ScanRecord[];
  outcomes: PromptEngineOutcome[];
  summary: StatsSummary;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void | Promise<void>;
  onSelectRun?: (runId: string) => void;
}

type RangeDays = 7 | 14 | 30;

const RANGE_OPTIONS: { days: RangeDays; label: string }[] = [
  { days: 7, label: "Last 7 days" },
  { days: 14, label: "Last 14 days" },
  { days: 30, label: "Last 30 days" },
];

const SENTIMENT_LABELS: SentimentLabel[] = [
  "positive",
  "neutral",
  "mixed",
  "negative",
];

const ACCURACY_STATUSES: AccuracyStatus[] = [
  "accurate",
  "partial",
  "inaccurate",
  "unverified",
];

const SENTIMENT_COLORS: Record<SentimentLabel, string> = {
  positive: "#34d399", // emerald-400
  neutral: "#38bdf8", // sky-400
  mixed: "#fbbf24", // amber-400
  negative: "#fb7185", // rose-400
};

const ACCURACY_COLORS: Record<AccuracyStatus, string> = {
  accurate: "#2dd4bf", // teal-400
  partial: "#facc15", // yellow-400
  inaccurate: "#f43f5e", // rose-500
  unverified: "#94a3b8", // slate-400
};

function formatPct(count: number, total: number): string {
  if (!total || total <= 0) return "0%";
  return `${Math.round((count / total) * 100)}%`;
}

function formatShortDate(ts: number): string {
  if (!Number.isFinite(ts) || ts <= 0) return "Scan";
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTimestamp(ts: number | null): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return "—";
  return new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function sentimentBadgeClass(label: SentimentLabel): string {
  switch (label) {
    case "positive":
      return "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30";
    case "neutral":
      return "bg-sky-500/15 text-sky-300 border border-sky-500/30";
    case "mixed":
      return "bg-amber-500/15 text-amber-300 border border-amber-500/30";
    case "negative":
      return "bg-rose-500/15 text-rose-300 border border-rose-500/30";
  }
}

function accuracyBadgeClass(status: AccuracyStatus): string {
  switch (status) {
    case "accurate":
      return "bg-teal-500/15 text-teal-300 border border-teal-500/30";
    case "partial":
      return "bg-yellow-500/15 text-yellow-300 border border-yellow-500/30";
    case "inaccurate":
      return "bg-rose-500/15 text-rose-300 border border-rose-500/30";
    case "unverified":
      return "bg-slate-800 text-slate-300 border border-slate-700";
  }
}

export default function SentimentPage({
  scans,
  outcomes,
  summary,
  loading = false,
  error = null,
  onRefresh,
  onSelectRun,
}: SentimentPageProps) {
  const siteConfig = useSiteConfig();
  const brandLabel =
    siteConfig.brandName.trim() || siteConfig.domain.trim() || "Target Brand";

  const [rangeDays, setRangeDays] = useState<RangeDays>(30);
  const [engineFilter, setEngineFilter] = useState<string>("all");
  const [sentimentFilter, setSentimentFilter] = useState<string>("all");
  const [accuracyFilter, setAccuracyFilter] = useState<string>("all");
  const [selectedOutcomeId, setSelectedOutcomeId] = useState<string | null>(
    null,
  );

  const availableEngines = useMemo(() => {
    const set = new Set<string>();
    for (const o of outcomes) {
      if (o.engine) set.add(o.engine);
    }
    return Array.from(set);
  }, [outcomes]);

  const scanMap = useMemo(() => {
    const map = new Map<string, ScanRecord>();
    for (const s of scans) {
      if (s.id) map.set(s.id, s);
    }
    return map;
  }, [scans]);

  // Outcomes within selected time range & engine filter (used for charts & breakdowns)
  const scopedOutcomes = useMemo(() => {
    // eslint-disable-next-line react-hooks/purity
    const cutoffMs = Date.now() - rangeDays * 24 * 60 * 60 * 1000;
    return outcomes.filter((o) => {
      if (engineFilter !== "all" && o.engine !== engineFilter) return false;
      const scanTs = scanMap.get(o.scan_id)?.scanned_at;
      if (typeof scanTs === "number" && scanTs > 0) {
        return scanTs >= cutoffMs;
      }
      return true;
    });
  }, [outcomes, engineFilter, rangeDays, scanMap]);

  // Outcomes with additional sentiment/accuracy filters (used for inspection list)
  const filteredOutcomes = useMemo(() => {
    return scopedOutcomes.filter((o) => {
      if (sentimentFilter !== "all" && o.sentiment?.label !== sentimentFilter) {
        return false;
      }
      if (accuracyFilter !== "all" && o.accuracy?.status !== accuracyFilter) {
        return false;
      }
      return true;
    });
  }, [scopedOutcomes, sentimentFilter, accuracyFilter]);

  const sentimentCounts = useMemo<Record<SentimentLabel, number>>(() => {
    const counts: Record<SentimentLabel, number> = {
      positive: 0,
      neutral: 0,
      mixed: 0,
      negative: 0,
    };

    for (const o of scopedOutcomes) {
      const lbl = o.sentiment?.label;
      if (lbl && lbl in counts) {
        counts[lbl] += 1;
      }
    }

    // Fallback to summary breakdown if scopedOutcomes is empty and no engine filter is applied
    if (
      scopedOutcomes.length === 0 &&
      engineFilter === "all" &&
      summary?.sentimentBreakdown
    ) {
      for (const k of SENTIMENT_LABELS) {
        counts[k] = summary.sentimentBreakdown[k] ?? 0;
      }
    }

    return counts;
  }, [scopedOutcomes, engineFilter, summary]);

  const accuracyCounts = useMemo<Record<AccuracyStatus, number>>(() => {
    const counts: Record<AccuracyStatus, number> = {
      accurate: 0,
      partial: 0,
      inaccurate: 0,
      unverified: 0,
    };

    for (const o of scopedOutcomes) {
      const st = o.accuracy?.status;
      if (st && st in counts) {
        counts[st] += 1;
      }
    }

    if (
      scopedOutcomes.length === 0 &&
      engineFilter === "all" &&
      summary?.accuracyBreakdown
    ) {
      for (const k of ACCURACY_STATUSES) {
        counts[k] = summary.accuracyBreakdown[k] ?? 0;
      }
    }

    return counts;
  }, [scopedOutcomes, engineFilter, summary]);

  const totalScoped = scopedOutcomes.length;

  // Chart 1: Sentiment Distribution Donut
  const sentimentPieData = useMemo(() => {
    return SENTIMENT_LABELS.map((label) => ({
      name: label.charAt(0).toUpperCase() + label.slice(1),
      labelKey: label,
      count: sentimentCounts[label],
      color: SENTIMENT_COLORS[label],
    }));
  }, [sentimentCounts]);

  // Chart 2: Accuracy Distribution Donut
  const accuracyPieData = useMemo(() => {
    return ACCURACY_STATUSES.map((status) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      statusKey: status,
      count: accuracyCounts[status],
      color: ACCURACY_COLORS[status],
    }));
  }, [accuracyCounts]);

  // Chart 3: Sentiment Breakdown by AI Engine
  const sentimentByEngineData = useMemo(() => {
    const map = new Map<
      string,
      {
        engine: string;
        positive: number;
        neutral: number;
        mixed: number;
        negative: number;
      }
    >();

    for (const o of scopedOutcomes) {
      const key = o.engine || "unknown";
      const cur = map.get(key) ?? {
        engine: key,
        positive: 0,
        neutral: 0,
        mixed: 0,
        negative: 0,
      };
      const lbl = o.sentiment?.label;
      if (lbl && lbl in cur) {
        cur[lbl] += 1;
      }
      map.set(key, cur);
    }

    return Array.from(map.values());
  }, [scopedOutcomes]);

  // Chart 4: Accuracy Breakdown by AI Engine
  const accuracyByEngineData = useMemo(() => {
    const map = new Map<
      string,
      {
        engine: string;
        accurate: number;
        partial: number;
        inaccurate: number;
        unverified: number;
      }
    >();

    for (const o of scopedOutcomes) {
      const key = o.engine || "unknown";
      const cur = map.get(key) ?? {
        engine: key,
        accurate: 0,
        partial: 0,
        inaccurate: 0,
        unverified: 0,
      };
      const st = o.accuracy?.status;
      if (st && st in cur) {
        cur[st] += 1;
      }
      map.set(key, cur);
    }

    return Array.from(map.values());
  }, [scopedOutcomes]);

  // Chart 5: Sentiment & Accuracy Trend Over Scans
  const scanTrendData = useMemo(() => {
    const grouped = new Map<
      string,
      {
        scan_id: string;
        scanned_at: number;
        positive: number;
        negative: number;
        accurate: number;
        inaccurate: number;
      }
    >();

    for (const o of scopedOutcomes) {
      const ts = scanMap.get(o.scan_id)?.scanned_at ?? 0;
      const cur = grouped.get(o.scan_id) ?? {
        scan_id: o.scan_id,
        scanned_at: ts,
        positive: 0,
        negative: 0,
        accurate: 0,
        inaccurate: 0,
      };
      if (o.sentiment?.label === "positive") cur.positive += 1;
      if (o.sentiment?.label === "negative") cur.negative += 1;
      if (o.accuracy?.status === "accurate") cur.accurate += 1;
      if (o.accuracy?.status === "inaccurate") cur.inaccurate += 1;
      if (ts && !cur.scanned_at) cur.scanned_at = ts;
      grouped.set(o.scan_id, cur);
    }

    return Array.from(grouped.values())
      .sort((a, b) => a.scanned_at - b.scanned_at)
      .map((item, idx) => ({
        label: item.scanned_at
          ? formatShortDate(item.scanned_at)
          : `Scan #${idx + 1}`,
        positive: item.positive,
        negative: item.negative,
        accurate: item.accurate,
        inaccurate: item.inaccurate,
      }));
  }, [scopedOutcomes, scanMap]);

  const activeOutcome = useMemo<PromptEngineOutcome | null>(() => {
    if (filteredOutcomes.length === 0) return null;
    if (selectedOutcomeId) {
      const match = filteredOutcomes.find(
        (o) =>
          `${o.scan_id}-${o.run_id}-${o.engine}-${o.prompt_id}` ===
          selectedOutcomeId,
      );
      if (match) return match;
    }
    return filteredOutcomes[0];
  }, [filteredOutcomes, selectedOutcomeId]);

  if (loading && outcomes.length === 0) {
    return (
      <div className="flex-1 p-6 bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="text-sm text-slate-400">
          Loading sentiment &amp; factuality metrics...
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
              Failed to load sentiment &amp; accuracy data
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
              Sentiment &amp; Accuracy
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
              Framing &amp; Factuality
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            How AI engines frame{" "}
            <span className="text-sky-300 font-medium">{brandLabel}</span> and
            whether responses align with your baseline facts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Sentiment time range"
            className="inline-flex rounded-lg bg-slate-900 border border-slate-800 p-0.5"
          >
            {RANGE_OPTIONS.map((opt) => {
              const active = rangeDays === opt.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setRangeDays(opt.days)}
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
              onClick={onRefresh}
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
          <div className="text-xs text-slate-400">Positive Sentiment</div>
          <div className="text-2xl font-semibold text-emerald-400 mt-1">
            {formatPct(sentimentCounts.positive, totalScoped)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {sentimentCounts.positive} of {totalScoped} outcomes ({rangeDays}d)
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Negative / Mixed Framing</div>
          <div className="text-2xl font-semibold text-amber-300 mt-1">
            {formatPct(
              sentimentCounts.negative + sentimentCounts.mixed,
              totalScoped,
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {sentimentCounts.negative} negative · {sentimentCounts.mixed} mixed
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Factual Accuracy Rate</div>
          <div className="text-2xl font-semibold text-teal-400 mt-1">
            {formatPct(accuracyCounts.accurate, totalScoped)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {accuracyCounts.accurate} accurate · {accuracyCounts.partial}{" "}
            partial
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Inaccurate / Unverified</div>
          <div className="text-2xl font-semibold text-rose-400 mt-1">
            {formatPct(
              accuracyCounts.inaccurate + accuracyCounts.unverified,
              totalScoped,
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {accuracyCounts.inaccurate} inaccurate · {accuracyCounts.unverified}{" "}
            unverified
          </div>
        </div>
      </div>

      {/* Distribution Donuts: Sentiment + Accuracy */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Sentiment Distribution */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Sentiment Distribution ({rangeDays}d)
            </h2>
            <p className="text-xs text-slate-400">
              Positive, neutral, mixed, and negative framing counts
            </p>
          </div>

          <div className="h-64 w-full">
            {totalScoped > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sentimentPieData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={2}
                    labelLine={(props) => {
                      const row = props.payload as
                        | { count?: number }
                        | undefined;
                      const count =
                        row?.count ??
                        (typeof props.value === "number" ? props.value : 0);
                      const points = (
                        props as { points?: Array<{ x: number; y: number }> }
                      ).points;

                      if (count <= 0 || !points || points.length < 2) {
                        return <line x1={0} y1={0} x2={0} y2={0} opacity={0} />;
                      }

                      return (
                        <line
                          x1={points[0].x}
                          y1={points[0].y}
                          x2={points[1].x}
                          y2={points[1].y}
                          className="stroke-slate-500"
                        />
                      );
                    }}
                    label={(props) => {
                      const row = props.payload as
                        | { name?: string; count?: number }
                        | undefined;
                      const count =
                        row?.count ??
                        (typeof props.value === "number" ? props.value : 0);
                      if (count <= 0) return null;
                      return `${row?.name ?? props.name ?? ""}: ${count}`;
                    }}
                  >
                    {sentimentPieData.map((entry) => (
                      <Cell key={entry.labelKey} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, _name, item) => {
                      const count =
                        typeof value === "number"
                          ? value
                          : Number(value ?? 0) || 0;
                      const share = formatPct(count, totalScoped);
                      const labelText = String(item?.name ?? "Sentiment");
                      return [`${count} (${share})`, labelText];
                    }}
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No sentiment outcomes in the last {rangeDays} days.
              </div>
            )}
          </div>
        </div>

        {/* Accuracy Distribution */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Factuality &amp; Accuracy Distribution ({rangeDays}d)
            </h2>
            <p className="text-xs text-slate-400">
              Alignment against your baseline facts across evaluated outcomes
            </p>
          </div>

          <div className="h-64 w-full">
            {totalScoped > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={accuracyPieData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={86}
                    paddingAngle={2}
                    labelLine={(props) => {
                      const row = props.payload as
                        | { count?: number }
                        | undefined;
                      const count =
                        row?.count ??
                        (typeof props.value === "number" ? props.value : 0);
                      const points = (
                        props as { points?: Array<{ x: number; y: number }> }
                      ).points;

                      if (count <= 0 || !points || points.length < 2) {
                        return <line x1={0} y1={0} x2={0} y2={0} opacity={0} />;
                      }

                      return (
                        <line
                          x1={points[0].x}
                          y1={points[0].y}
                          x2={points[1].x}
                          y2={points[1].y}
                          className="stroke-slate-500"
                        />
                      );
                    }}
                    label={(props) => {
                      const row = props.payload as
                        | { name?: string; count?: number }
                        | undefined;
                      const count =
                        row?.count ??
                        (typeof props.value === "number" ? props.value : 0);
                      if (count <= 0) return null;
                      return `${row?.name ?? props.name ?? ""}: ${count}`;
                    }}
                  >
                    {accuracyPieData.map((entry) => (
                      <Cell key={entry.statusKey} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, _name, item) => {
                      const count =
                        typeof value === "number"
                          ? value
                          : Number(value ?? 0) || 0;
                      const share = formatPct(count, totalScoped);
                      const statusText = String(item?.name ?? "Accuracy");
                      return [`${count} (${share})`, statusText];
                    }}
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No accuracy outcomes in the last {rangeDays} days.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Engine Breakdowns: Sentiment by Engine + Accuracy by Engine */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Sentiment by Engine */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Sentiment by AI Engine ({rangeDays}d)
            </h2>
            <p className="text-xs text-slate-400">
              Outcome counts by framing label per AI engine
            </p>
          </div>

          <div className="h-64 w-full">
            {sentimentByEngineData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sentimentByEngineData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="engine"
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
                    dataKey="positive"
                    name="Positive"
                    fill={SENTIMENT_COLORS.positive}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="neutral"
                    name="Neutral"
                    fill={SENTIMENT_COLORS.neutral}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="mixed"
                    name="Mixed"
                    fill={SENTIMENT_COLORS.mixed}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="negative"
                    name="Negative"
                    fill={SENTIMENT_COLORS.negative}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No engine sentiment breakdown in the last {rangeDays} days.
              </div>
            )}
          </div>
        </div>

        {/* Accuracy by Engine */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Factuality Status by AI Engine ({rangeDays}d)
            </h2>
            <p className="text-xs text-slate-400">
              Accurate, partial, inaccurate, and unverified counts per engine
            </p>
          </div>

          <div className="h-64 w-full">
            {accuracyByEngineData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={accuracyByEngineData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="engine"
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
                    dataKey="accurate"
                    name="Accurate"
                    fill={ACCURACY_COLORS.accurate}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="partial"
                    name="Partial"
                    fill={ACCURACY_COLORS.partial}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="inaccurate"
                    name="Inaccurate"
                    fill={ACCURACY_COLORS.inaccurate}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="unverified"
                    name="Unverified"
                    fill={ACCURACY_COLORS.unverified}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No engine accuracy breakdown in the last {rangeDays} days.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Trend Over Scans */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="mb-3">
          <h2 className="text-sm font-medium text-slate-100">
            Sentiment &amp; Accuracy Trend Over Scans ({rangeDays}d)
          </h2>
          <p className="text-xs text-slate-400">
            Positive vs. negative framing and accurate vs. inaccurate outcomes
            across scan runs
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
                  <linearGradient id="posFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={SENTIMENT_COLORS.positive}
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor={SENTIMENT_COLORS.positive}
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient id="accFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={ACCURACY_COLORS.accurate}
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor={ACCURACY_COLORS.accurate}
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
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
                <Area
                  type="monotone"
                  dataKey="positive"
                  name="Positive Sentiment"
                  stroke={SENTIMENT_COLORS.positive}
                  fill="url(#posFill)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="accurate"
                  name="Accurate Facts"
                  stroke={ACCURACY_COLORS.accurate}
                  fill="url(#accFill)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="negative"
                  name="Negative Sentiment"
                  stroke={SENTIMENT_COLORS.negative}
                  fill="none"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="inaccurate"
                  name="Inaccurate Facts"
                  stroke={ACCURACY_COLORS.inaccurate}
                  fill="none"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              No scan trend data in the last {rangeDays} days.
            </div>
          )}
        </div>
      </div>

      {/* Outcomes Table */}
      <div className="xl:col-span-2 rounded-xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-slate-100">
              Evaluated Outcomes
            </h2>
            <p className="text-xs text-slate-400">
              Click a row to inspect LLM judge explanations, discrepancies, and
              excerpt
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sentimentFilter}
              onChange={(e) => setSentimentFilter(e.target.value)}
              aria-label="Filter by sentiment"
              className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Sentiments</option>
              {SENTIMENT_LABELS.map((lbl) => (
                <option key={lbl} value={lbl}>
                  {lbl}
                </option>
              ))}
            </select>

            <select
              value={accuracyFilter}
              onChange={(e) => setAccuracyFilter(e.target.value)}
              aria-label="Filter by accuracy"
              className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Accuracy</option>
              {ACCURACY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredOutcomes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Query</th>
                  <th className="py-2 px-2 font-medium">Engine</th>
                  <th className="py-2 px-2 font-medium">Sentiment</th>
                  <th className="py-2 px-2 font-medium">Accuracy</th>
                  <th className="py-2 pl-2 font-medium">Run</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredOutcomes.slice(0, 30).map((item) => {
                  const rowId = `${item.scan_id}-${item.run_id}-${item.engine}-${item.prompt_id}`;
                  const isSelected =
                    activeOutcome &&
                    `${activeOutcome.scan_id}-${activeOutcome.run_id}-${activeOutcome.engine}-${activeOutcome.prompt_id}` ===
                      rowId;
                  const sLabel = item.sentiment?.label ?? "neutral";
                  const aStatus = item.accuracy?.status ?? "unverified";

                  return (
                    <tr
                      key={rowId}
                      onClick={() => setSelectedOutcomeId(rowId)}
                      className={`cursor-pointer transition ${
                        isSelected
                          ? "bg-cyan-500/10 hover:bg-cyan-500/15"
                          : "hover:bg-slate-800/30"
                      }`}
                    >
                      <td className="py-2.5 pr-3 text-slate-200 max-w-xs truncate">
                        {item.query}
                      </td>
                      <td className="py-2.5 px-2 text-slate-300 font-medium whitespace-nowrap">
                        {item.engine}
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] capitalize ${sentimentBadgeClass(
                            sLabel,
                          )}`}
                        >
                          {sLabel}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] capitalize ${accuracyBadgeClass(
                            aStatus,
                          )}`}
                        >
                          {aStatus}
                        </span>
                      </td>
                      <td className="py-2.5 pl-2 whitespace-nowrap">
                        {onSelectRun ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectRun(item.run_id);
                            }}
                            className="font-mono text-[11px] text-cyan-300 hover:underline"
                          >
                            {item.run_id ? `${item.run_id.slice(0, 8)}…` : "—"}
                          </button>
                        ) : (
                          <span className="font-mono text-[11px] text-slate-400">
                            {item.run_id ? `${item.run_id.slice(0, 8)}…` : "—"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-6 text-center">
            No outcomes match the current filters.
          </p>
        )}
      </div>

      {/* Judge Reasoning & Discrepancies Inspector */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-4">
        <div>
          <h2 className="text-sm font-medium text-slate-100">
            Judge Reasoning &amp; Excerpt
          </h2>
          <p className="text-xs text-slate-400">
            Tone framing, factuality notes, and claim discrepancies
          </p>
        </div>

        {activeOutcome ? (
          <div className="space-y-3.5 text-xs">
            <div className="rounded-lg bg-slate-950/80 border border-slate-800/80 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="font-medium text-slate-200">
                  {activeOutcome.engine}
                </span>
                <span>
                  {formatTimestamp(
                    scanMap.get(activeOutcome.scan_id)?.scanned_at ?? null,
                  )}
                </span>
              </div>
              <p className="text-slate-200 font-medium leading-snug">
                {activeOutcome.query}
              </p>
            </div>

            {/* Sentiment Judgment */}
            <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-400">
                  Sentiment Judgment
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] capitalize ${sentimentBadgeClass(
                    activeOutcome.sentiment?.label ?? "neutral",
                  )}`}
                >
                  {activeOutcome.sentiment?.label ?? "neutral"}
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                {activeOutcome.sentiment?.explanation ||
                  "No sentiment explanation recorded."}
              </p>
            </div>

            {/* Accuracy Judgment */}
            <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-400">
                  Factuality Judgment
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] capitalize ${accuracyBadgeClass(
                    activeOutcome.accuracy?.status ?? "unverified",
                  )}`}
                >
                  {activeOutcome.accuracy?.status ?? "unverified"}
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                {activeOutcome.accuracy?.explanation ||
                  "No accuracy explanation recorded."}
              </p>

              {Array.isArray(activeOutcome.accuracy?.discrepancies) &&
                activeOutcome.accuracy.discrepancies.length > 0 && (
                  <div className="pt-1 border-t border-slate-800/80 space-y-1">
                    <div className="text-[11px] font-medium text-rose-300">
                      Discrepancies (
                      {activeOutcome.accuracy.discrepancies.length})
                    </div>
                    <ul className="list-disc list-inside space-y-1 text-rose-200/90">
                      {activeOutcome.accuracy.discrepancies.map((d, i) => (
                        <li key={`${d}-${i}`} className="leading-snug">
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>

            {/* Raw Excerpt */}
            {activeOutcome.raw_excerpt && (
              <div className="rounded-lg bg-slate-950/70 border border-slate-800/80 p-3 space-y-1">
                <div className="text-[11px] font-medium text-slate-400">
                  Response Excerpt
                </div>
                <p className="text-slate-300 leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">
                  {activeOutcome.raw_excerpt}
                </p>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-8 text-center">
            Select an outcome to inspect details.
          </p>
        )}
      </div>
    </div>
  );
}
