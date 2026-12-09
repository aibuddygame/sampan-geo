"use client";

import { useCallback, useEffect, useState } from "react";
import { PromptEngineOutcome, ScanRecord } from "../interface/result";
import { RunDocument, RunStepDocument } from "@/app/api/geo-runs/route";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export interface UseStatsOptions {
  from?: number | string | Date;
  to?: number | string | Date;
  engine?: string;
  promptId?: string;
  limit?: number;
  enabled?: boolean;
}

export interface StatsSummary {
  totalScans: number;
  totalRuns: number;
  totalSteps: number;
  totalOutcomes: number;
  mentionCount: number;
  mentionRate: number; // 0 to 1
  citationCount: number;
  citationRate: number; // 0 to 1
  avgRankPosition: number | null;
  sentimentBreakdown: Record<
    "positive" | "neutral" | "negative" | "mixed",
    number
  >;
  accuracyBreakdown: Record<
    "accurate" | "partial" | "inaccurate" | "unverified",
    number
  >;
}

export interface UseStatsResult {
  scans: ScanRecord[];
  runs: RunDocument[];
  steps: RunStepDocument[];
  outcomes: PromptEngineOutcome[];
  summary: StatsSummary;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

function toQueryParam(val?: number | string | Date): string | null {
  if (val === undefined || val === null) return null;
  if (val instanceof Date) return String(val.getTime());
  return String(val);
}

function computeSummary(
  scans: ScanRecord[],
  runs: RunDocument[],
  steps: RunStepDocument[],
  outcomes: PromptEngineOutcome[],
): StatsSummary {
  const mentionCount = outcomes.filter((o) => o.mentioned).length;
  const citationCount = outcomes.filter((o) => o.cited).length;
  const totalOutcomes = outcomes.length;

  const ranks = outcomes
    .map((o) => o.rank_position)
    .filter((r): r is number => typeof r === "number" && Number.isFinite(r));

  const avgRankPosition =
    ranks.length > 0
      ? Number((ranks.reduce((sum, r) => sum + r, 0) / ranks.length).toFixed(2))
      : null;

  const sentimentBreakdown: StatsSummary["sentimentBreakdown"] = {
    positive: 0,
    neutral: 0,
    negative: 0,
    mixed: 0,
  };

  const accuracyBreakdown: StatsSummary["accuracyBreakdown"] = {
    accurate: 0,
    partial: 0,
    inaccurate: 0,
    unverified: 0,
  };

  for (const o of outcomes) {
    if (o.sentiment?.label && o.sentiment.label in sentimentBreakdown) {
      sentimentBreakdown[o.sentiment.label] += 1;
    }
    if (o.accuracy?.status && o.accuracy.status in accuracyBreakdown) {
      accuracyBreakdown[o.accuracy.status] += 1;
    }
  }

  return {
    totalScans: scans.length,
    totalRuns: runs.length,
    totalSteps: steps.length,
    totalOutcomes,
    mentionCount,
    mentionRate: totalOutcomes > 0 ? mentionCount / totalOutcomes : 0,
    citationCount,
    citationRate: totalOutcomes > 0 ? citationCount / totalOutcomes : 0,
    avgRankPosition,
    sentimentBreakdown,
    accuracyBreakdown,
  };
}

export function useStats(options: UseStatsOptions = {}): UseStatsResult {
  const { from, to, engine, promptId, limit, enabled = true } = options;

  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [runs, setRuns] = useState<RunDocument[]>([]);
  const [steps, setSteps] = useState<RunStepDocument[]>([]);
  const [outcomes, setOutcomes] = useState<PromptEngineOutcome[]>([]);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);

  const explicitFrom = toQueryParam(from);
  const explicitTo = toQueryParam(to);

  const fetchStats = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const nowMs = Date.now();
      const effectiveFrom =
        explicitFrom ??
        (explicitTo === null ? String(nowMs - THIRTY_DAYS_MS) : null);
      const effectiveTo = explicitTo;

      const params = new URLSearchParams();
      if (effectiveFrom) params.set("from", effectiveFrom);
      if (effectiveTo) params.set("to", effectiveTo);
      if (engine) params.set("engine", engine);
      if (promptId) params.set("promptId", promptId);
      if (typeof limit === "number") params.set("limit", String(limit));

      const url = params.toString()
        ? `/api/geo-runs?${params.toString()}`
        : "/api/geo-runs";

      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();

      if (!res.ok || !data?.success) {
        throw new Error(
          data?.error || `Request failed with status ${res.status}`,
        );
      }

      setScans(Array.isArray(data.scans) ? data.scans : []);
      setRuns(Array.isArray(data.runs) ? data.runs : []);
      setSteps(Array.isArray(data.steps) ? data.steps : []);
      setOutcomes(Array.isArray(data.outcomes) ? data.outcomes : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load stats.");
    } finally {
      setLoading(false);
    }
  }, [enabled, explicitFrom, explicitTo, engine, promptId, limit]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStats();
  }, [fetchStats]);

  const summary = computeSummary(scans, runs, steps, outcomes);

  return {
    scans,
    runs,
    steps,
    outcomes,
    summary,
    loading,
    error,
    refresh: fetchStats,
  };
}
