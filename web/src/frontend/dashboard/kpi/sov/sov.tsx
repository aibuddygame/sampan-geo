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
import type { PromptEngineOutcome, ScanRecord } from "@/src/interface/result";
import {
  CompetitorOccurrence,
  CompetitorSovRow,
  computeShareOfVoice,
} from "./calculcate";

export interface ShareOfVoicePageProps {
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

const COMPETITOR_COLORS = [
  "#f97316", // orange-500
  "#a855f7", // purple-500
  "#ec4899", // pink-500
  "#eab308", // yellow-500
  "#6366f1", // indigo-500
  "#14b8a6", // teal-500
  "#f43f5e", // rose-500
  "#84cc16", // lime-500
];

const TARGET_COLOR = "#38bdf8"; // sky-400

function formatPercentFromRatio(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

function formatTimestamp(ts: number | null): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return "Unknown time";
  return new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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

export default function ShareOfVoicePage({
  scans,
  outcomes,
  summary,
  loading = false,
  error = null,
  onRefresh,
  onSelectRun,
}: ShareOfVoicePageProps) {
  const siteConfig = useSiteConfig();
  const targetBrandName =
    siteConfig.brandName.trim() || siteConfig.domain.trim() || "Target Brand";

  const [rangeDays, setRangeDays] = useState<RangeDays>(30);
  const [engineFilter, setEngineFilter] = useState<string>("all");
  const [selectedCompetitorKey, setSelectedCompetitorKey] = useState<
    string | null
  >(null);
  const [drillDownCoMentionOnly, setDrillDownCoMentionOnly] =
    useState<boolean>(false);

  const availableEngines = useMemo(() => {
    const engines = new Set<string>();
    for (const o of outcomes) {
      if (o.engine) engines.add(o.engine);
    }
    return Array.from(engines);
  }, [outcomes]);

  const scanMap = useMemo(() => {
    const map = new Map<string, ScanRecord>();
    for (const s of scans) {
      if (s.id) map.set(s.id, s);
    }
    return map;
  }, [scans]);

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

  const scopedSummary = useMemo<StatsSummary>(() => {
    const mentionCount = scopedOutcomes.filter((o) => o.mentioned).length;
    const citationCount = scopedOutcomes.filter((o) => o.cited).length;
    const totalOutcomes = scopedOutcomes.length;

    const ranks = scopedOutcomes
      .map((o) => o.rank_position)
      .filter((r): r is number => typeof r === "number" && Number.isFinite(r));

    const avgRankPosition =
      ranks.length > 0
        ? Number(
            (ranks.reduce((acc, r) => acc + r, 0) / ranks.length).toFixed(2),
          )
        : null;

    return {
      ...summary,
      totalOutcomes,
      mentionCount,
      mentionRate: totalOutcomes > 0 ? mentionCount / totalOutcomes : 0,
      citationCount,
      citationRate: totalOutcomes > 0 ? citationCount / totalOutcomes : 0,
      avgRankPosition,
    };
  }, [scopedOutcomes, summary]);

  const sov = useMemo(
    () => computeShareOfVoice(scopedOutcomes, scopedSummary, scans),
    [scopedOutcomes, scopedSummary, scans],
  );

  // Keep selected competitor valid when filters change
  const activeCompetitor: CompetitorSovRow | null = useMemo(() => {
    if (sov.competitors.length === 0) return null;
    if (selectedCompetitorKey) {
      const found = sov.competitors.find(
        (c) => c.key === selectedCompetitorKey,
      );
      if (found) return found;
    }
    return sov.competitors[0];
  }, [sov.competitors, selectedCompetitorKey]);

  // Chart 1: Share of Voice Donut / Pie Data (Target + Top Competitors)
  const sharePieData = useMemo(() => {
    const rows: {
      name: string;
      sharePct: number;
      mentions: number;
      color: string;
      isTarget?: boolean;
    }[] = [
      {
        name: targetBrandName,
        sharePct: Math.round(sov.targetBrand.shareOfMentions * 100),
        mentions: sov.targetBrand.mentions,
        color: TARGET_COLOR,
        isTarget: true,
      },
    ];

    const topRows = sov.competitors.slice(0, 7);
    const otherRows = sov.competitors.slice(7);

    topRows.forEach((c, idx) => {
      rows.push({
        name: c.name,
        sharePct: Math.round(c.shareOfMentions * 100),
        mentions: c.mentions,
        color: COMPETITOR_COLORS[idx % COMPETITOR_COLORS.length],
      });
    });

    if (otherRows.length > 0) {
      const otherMentions = otherRows.reduce((s, r) => s + r.mentions, 0);
      const otherShare = otherRows.reduce((s, r) => s + r.shareOfMentions, 0);
      rows.push({
        name: `Other (${otherRows.length})`,
        sharePct: Math.round(otherShare * 100),
        mentions: otherMentions,
        color: "#64748b",
      });
    }

    return rows;
  }, [sov, targetBrandName]);

  // Chart 2: Competitor Mentions vs. Co-Mentions & Co-Citations
  const competitorComparisonData = useMemo(() => {
    return sov.competitors.slice(0, 10).map((c) => ({
      name: c.name,
      mentions: c.mentions,
      coMentions: c.coMentionCount,
      coCitations: c.coCitationCount,
      coMentionRatePct: Math.round(c.coMentionRate * 100),
    }));
  }, [sov.competitors]);

  // Chart 3: Trend Over Scans (Target Mentions vs Competitor Mentions vs Co-Mentioned Runs)
  const scanTrendData = useMemo(() => {
    const grouped = new Map<
      string,
      {
        scan_id: string;
        scanned_at: number;
        targetMentions: number;
        competitorMentions: number;
        coMentionRuns: number;
      }
    >();

    for (const o of scopedOutcomes) {
      const ts = scanMap.get(o.scan_id)?.scanned_at ?? 0;
      const cur = grouped.get(o.scan_id) ?? {
        scan_id: o.scan_id,
        scanned_at: ts,
        targetMentions: 0,
        competitorMentions: 0,
        coMentionRuns: 0,
      };
      if (o.mentioned) cur.targetMentions += 1;
      const compCount = Array.isArray(o.competitors) ? o.competitors.length : 0;
      cur.competitorMentions += compCount;
      if (o.mentioned && compCount > 0) cur.coMentionRuns += 1;
      if (ts && !cur.scanned_at) cur.scanned_at = ts;
      grouped.set(o.scan_id, cur);
    }

    return Array.from(grouped.values())
      .sort((a, b) => a.scanned_at - b.scanned_at)
      .map((item, idx) => ({
        label: item.scanned_at
          ? formatShortDate(item.scanned_at)
          : `Scan #${idx + 1}`,
        targetMentions: item.targetMentions,
        competitorMentions: item.competitorMentions,
        coMentionRuns: item.coMentionRuns,
      }));
  }, [scopedOutcomes, scanMap]);

  // Chart 4: Mentions by AI Engine (Target vs Competitors)
  const engineSovData = useMemo(() => {
    const map = new Map<
      string,
      {
        engine: string;
        targetMentions: number;
        competitorMentions: number;
      }
    >();

    for (const o of scopedOutcomes) {
      const key = o.engine || "unknown";
      const cur = map.get(key) ?? {
        engine: key,
        targetMentions: 0,
        competitorMentions: 0,
      };
      if (o.mentioned) cur.targetMentions += 1;
      cur.competitorMentions += Array.isArray(o.competitors)
        ? o.competitors.length
        : 0;
      map.set(key, cur);
    }

    return Array.from(map.values());
  }, [scopedOutcomes]);

  // Chart 5: Selected Competitor Timeline / Co-Mention Breakdown by Prompt/Scan
  const selectedCompetitorTimeline = useMemo(() => {
    if (!activeCompetitor) return [];
    const chronological = [...activeCompetitor.occurrences].sort(
      (a, b) => (a.scanned_at ?? 0) - (b.scanned_at ?? 0),
    );
    return chronological.map((occ, idx) => ({
      idx: idx + 1,
      timeLabel: occ.scanned_at
        ? formatShortDate(occ.scanned_at)
        : `Hit #${idx + 1}`,
      query: occ.query,
      engine: occ.engine,
      coMentionedScore: occ.coMentioned ? 1 : 0,
      coCitedScore: occ.coCited ? 1 : 0,
      citedUrlCount: occ.cited_urls.length,
    }));
  }, [activeCompetitor]);

  const filteredOccurrences = useMemo<CompetitorOccurrence[]>(() => {
    if (!activeCompetitor) return [];
    if (!drillDownCoMentionOnly) return activeCompetitor.occurrences;
    return activeCompetitor.occurrences.filter((occ) => occ.coMentioned);
  }, [activeCompetitor, drillDownCoMentionOnly]);

  if (loading && outcomes.length === 0) {
    return (
      <div className="flex-1 p-6 bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="text-sm text-slate-400">
          Loading Share of Voice &amp; co-citation analytics...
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
              Failed to load Share of Voice data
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
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-slate-50">
              Share of Voice
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
              Competitor &amp; Co-Citation
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Compare{" "}
            <span className="text-sky-300 font-medium">{targetBrandName}</span>{" "}
            against extracted competitors, co-mentions, and co-citations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="SoV time range"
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
              onClick={() => void onRefresh()}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
            >
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">
            {targetBrandName} Share of Mentions
          </div>
          <div className="text-2xl font-semibold text-sky-400 mt-1">
            {formatPercentFromRatio(sov.targetBrand.shareOfMentions)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {sov.targetBrand.mentions} brand vs. {sov.totalCompetitorMentions}{" "}
            competitor mentions
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Tracked Competitors</div>
          <div className="text-2xl font-semibold text-purple-400 mt-1">
            {sov.competitors.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {sov.totalCompetitorMentions} total competitor appearances (
            {rangeDays}d)
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Co-Mentioned Runs</div>
          <div className="text-2xl font-semibold text-amber-300 mt-1">
            {sov.coMentionOutcomes}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Responses mentioning both {targetBrandName} &amp; a competitor
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="text-xs text-slate-400">Co-Cited Runs</div>
          <div className="text-2xl font-semibold text-emerald-400 mt-1">
            {sov.coCitationOutcomes}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Target domain cited alongside competitor mentions
          </div>
        </div>
      </div>

      {/* Primary Charts Row: Share Distribution + Mentions vs Co-Mentions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Mention Share Donut */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Share of Voice Distribution ({rangeDays}d)
            </h2>
            <p className="text-xs text-slate-400">
              Percentage of combined brand + competitor mentions
            </p>
          </div>

          <div className="h-72 w-full">
            {sharePieData.some((d) => d.mentions > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sharePieData}
                    dataKey="sharePct"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={92}
                    paddingAngle={2}
                    label={(props) => {
                      const row = props.payload as
                        | { name?: string; sharePct?: number }
                        | undefined;
                      const labelName = row?.name ?? props.name ?? "";
                      const pct =
                        typeof row?.sharePct === "number"
                          ? row.sharePct
                          : Math.round((props.percent ?? 0) * 100);
                      return `${labelName}: ${pct}%`;
                    }}
                  >
                    {sharePieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, _name, item) => {
                      const pct =
                        typeof value === "number"
                          ? value
                          : typeof value === "string"
                            ? Number(value) || 0
                            : 0;
                      const mentions =
                        (item?.payload as { mentions?: number } | undefined)
                          ?.mentions ?? 0;
                      return [`${pct}% (${mentions} mentions)`, "Share"];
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
                No mention share data in the last {rangeDays} days.
              </div>
            )}
          </div>
        </div>

        {/* Competitor Mentions vs Co-Mentions & Co-Citations */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Competitor Mentions, Co-Mentions &amp; Co-Citations
            </h2>
            <p className="text-xs text-slate-400">
              Total appearances vs. overlap when {targetBrandName} is mentioned
              or cited
            </p>
          </div>

          <div className="h-72 w-full">
            {competitorComparisonData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={competitorComparisonData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="name"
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
                    dataKey="mentions"
                    name="Competitor Mentions"
                    fill="#a855f7"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="coMentions"
                    name="Co-Mentioned w/ Brand"
                    fill="#fbbf24"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="coCitations"
                    name="Brand Cited in Run"
                    fill="#34d399"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No competitors extracted in the last {rangeDays} days.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Secondary Charts Row: Trend Over Scans + Engine Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Scan Trend */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Brand vs. Competitor Mentions Over Scans ({rangeDays}d)
            </h2>
            <p className="text-xs text-slate-400">
              Outcome counts per scan across the selected window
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
                      id="sovTargetFill"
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
                      id="sovCompFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#a855f7"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="#a855f7"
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
                    dataKey="targetMentions"
                    name={`${targetBrandName} Mentions`}
                    stroke="#38bdf8"
                    fill="url(#sovTargetFill)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="competitorMentions"
                    name="Competitor Mentions"
                    stroke="#a855f7"
                    fill="url(#sovCompFill)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="coMentionRuns"
                    name="Co-Mentioned Runs"
                    stroke="#fbbf24"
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

        {/* Engine Comparison */}
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
          <div className="mb-3">
            <h2 className="text-sm font-medium text-slate-100">
              Aggregated Mentions by AI Engine ({rangeDays}d)
            </h2>
            <p className="text-xs text-slate-400">
              {targetBrandName} mentions vs. competitor mentions per engine
            </p>
          </div>

          <div className="h-64 w-full">
            {engineSovData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={engineSovData}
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
                    dataKey="targetMentions"
                    name={targetBrandName}
                    fill="#38bdf8"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="competitorMentions"
                    name="Competitors"
                    fill="#a855f7"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No engine mention data in the last {rangeDays} days.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Competitor Leaderboard Table */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-medium text-slate-100">
              Competitor Share &amp; Co-Mention Leaderboard
            </h2>
            <p className="text-xs text-slate-400">
              Click any competitor row to inspect co-mention history and run
              occurrences below
            </p>
          </div>
          <span className="text-xs text-slate-400">
            {sov.competitors.length} competitors
          </span>
        </div>

        {sov.competitors.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Competitor</th>
                  <th className="py-2 px-2 font-medium">Mentions</th>
                  <th className="py-2 px-2 font-medium">SoV Share</th>
                  <th className="py-2 px-2 font-medium">Co-Mentions</th>
                  <th className="py-2 px-2 font-medium">Co-Mention Rate</th>
                  <th className="py-2 px-2 font-medium">Co-Citations</th>
                  <th className="py-2 px-2 font-medium">Engines</th>
                  <th className="py-2 pl-2 font-medium">Last Seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {sov.competitors.map((comp) => {
                  const isSelected = activeCompetitor?.key === comp.key;
                  return (
                    <tr
                      key={comp.key}
                      onClick={() => setSelectedCompetitorKey(comp.key)}
                      className={`cursor-pointer transition ${
                        isSelected
                          ? "bg-cyan-500/10 hover:bg-cyan-500/15"
                          : "hover:bg-slate-800/40"
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-medium text-slate-100 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span>{comp.name}</span>
                          {comp.domain && (
                            <span className="text-[11px] text-slate-400">
                              ({comp.domain})
                            </span>
                          )}
                          {comp.competitor_id && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                              Tracked
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-purple-300 font-medium whitespace-nowrap">
                        {comp.mentions}
                      </td>
                      <td className="py-2.5 px-2 text-slate-200 whitespace-nowrap">
                        {formatPercentFromRatio(comp.shareOfMentions)}
                      </td>
                      <td className="py-2.5 px-2 text-amber-300 font-medium whitespace-nowrap">
                        {comp.coMentionCount}
                      </td>
                      <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">
                        {formatPercentFromRatio(comp.coMentionRate)}
                      </td>
                      <td className="py-2.5 px-2 text-emerald-300 font-medium whitespace-nowrap">
                        {comp.coCitationCount}
                      </td>
                      <td className="py-2.5 px-2 text-slate-300 whitespace-nowrap">
                        {comp.engines.length > 0
                          ? comp.engines.join(", ")
                          : "—"}
                      </td>
                      <td className="py-2.5 pl-2 text-slate-400 whitespace-nowrap">
                        {formatTimestamp(comp.lastSeenAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-6 text-center">
            No competitor mentions recorded in this time window.
          </p>
        )}
      </div>

      {/* Competitor Drill-Down: Co-Mention Chart + Occurrence Log */}
      {activeCompetitor && (
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-medium text-slate-100">
                Drill-Down: {activeCompetitor.name}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Co-mentioned with {targetBrandName} in{" "}
                <span className="text-amber-300 font-medium">
                  {activeCompetitor.coMentionCount}
                </span>{" "}
                of{" "}
                <span className="text-purple-300 font-medium">
                  {activeCompetitor.mentions}
                </span>{" "}
                appearances (
                {formatPercentFromRatio(activeCompetitor.coMentionRate)})
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrillDownCoMentionOnly((prev) => !prev)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  drillDownCoMentionOnly
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                    : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                Co-Mentioned Only ({activeCompetitor.coMentionCount})
              </button>
            </div>
          </div>

          {/* Drill-Down Occurrence Chart */}
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={selectedCompetitorTimeline}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="timeLabel"
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  stroke="#334155"
                />
                <YAxis
                  domain={[0, 1]}
                  ticks={[0, 1]}
                  tickFormatter={(v) => (v === 1 ? "Yes" : "No")}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  stroke="#334155"
                />
                <Tooltip
                  formatter={(val, name) => [
                    val === 1 || val === "1" ? "Yes" : "No",
                    String(name ?? ""),
                  ]}
                  labelFormatter={(_label, payload) => {
                    const row = payload?.[0]?.payload;
                    if (!row) return "";
                    return `${row.timeLabel} • [${row.engine}] ${row.query}`;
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
                <Bar
                  dataKey="coMentionedScore"
                  name={`Co-Mentioned w/ ${targetBrandName}`}
                  fill="#fbbf24"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="coCitedScore"
                  name={`${targetBrandName} Cited`}
                  fill="#34d399"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Occurrence History Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">When</th>
                  <th className="py-2 px-2 font-medium">Engine</th>
                  <th className="py-2 px-2 font-medium">Prompt Query</th>
                  <th className="py-2 px-2 font-medium">Co-Mentioned</th>
                  <th className="py-2 px-2 font-medium">Brand Cited</th>
                  <th className="py-2 px-2 font-medium">Cited URLs</th>
                  <th className="py-2 pl-2 font-medium">Run</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredOccurrences.map((occ, idx) => (
                  <tr
                    key={`${occ.scan_id}-${occ.run_id}-${idx}`}
                    className="hover:bg-slate-800/30"
                  >
                    <td className="py-2 pr-3 text-slate-300 whitespace-nowrap">
                      {formatTimestamp(occ.scanned_at)}
                    </td>
                    <td className="py-2 px-2 text-slate-200 font-medium whitespace-nowrap">
                      {occ.engine}
                    </td>
                    <td className="py-2 px-2 text-slate-300 max-w-md truncate">
                      {occ.query}
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          occ.coMentioned
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {occ.coMentioned ? "Co-Mentioned" : "Competitor Only"}
                      </span>
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          occ.coCited
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {occ.coCited ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-slate-400 whitespace-nowrap">
                      {occ.cited_urls.length}
                    </td>
                    <td className="py-2 pl-2 whitespace-nowrap">
                      {onSelectRun ? (
                        <button
                          type="button"
                          onClick={() => onSelectRun(occ.run_id)}
                          className="font-mono text-[11px] text-cyan-300 hover:underline"
                        >
                          {occ.run_id ? `${occ.run_id.slice(0, 8)}…` : "—"}
                        </button>
                      ) : (
                        <span className="font-mono text-[11px] text-slate-400">
                          {occ.run_id ? `${occ.run_id.slice(0, 8)}…` : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
