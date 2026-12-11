"use client";

import { useEffect, useState } from "react";
import type { StatsSummary } from "@/src/hook/stats";
import type { PromptEngineOutcome, ScanRecord } from "@/src/interface/result";
import type { RunDocument, RunStepDocument } from "@/app/api/geo-runs/route";
import { useSiteConfig } from "@/src/hook/site";
import type {
  ContentAnalysisReport,
  ExpectedContentItem,
  ExtractedPageSnapshot,
  ItemCheckResult,
  MethodLlmEvaluation,
  ReaderMethodId,
} from "@/interface/content";

export interface ContentAnalysisPageProps {
  scans?: ScanRecord[];
  runs?: RunDocument[];
  steps?: RunStepDocument[];
  outcomes?: PromptEngineOutcome[];
  summary?: StatsSummary;
  loading?: boolean;
  error?: string | null;
  refresh?: () => void | Promise<void>;
}

const LAYMAN_METHOD_NAMES: Record<string, string> = {
  static_html: "Raw Page Code",
  js_rendered: "After Scripts Load",
  cleaned_main: "Main Body Only",
};

const METHOD_EXPLANATIONS: Array<{
  id: ReaderMethodId;
  laymanName: string;
  technicalNote: string;
  description: string;
}> = [
  {
    id: "static_html",
    laymanName: "Raw Page Code",
    technicalNote: "Static HTML",
    description:
      "The initial page text sent by the server before scripts run. Fast crawlers or basic AI fetchers often see this first—if key info is missing here, it may depend on scripts or be hidden from quick readers.",
  },
  {
    id: "js_rendered",
    laymanName: "After Scripts Load",
    technicalNote: "JS-Rendered Browser",
    description:
      "What the page looks like in a real browser after JavaScript loads and fills in dynamic content. Comparing this with Raw Page Code shows whether content only appears after scripts run.",
  },
  {
    id: "cleaned_main",
    laymanName: "Main Body Only",
    technicalNote: "Boilerplate Removed",
    description:
      "Focuses on the core page content by trimming away navigation bars, headers, footers, and sidebars. Helps check whether your main message stands out cleanly without page clutter.",
  },
];

function getLaymanMethodName(method: string, fallbackLabel?: string): string {
  return LAYMAN_METHOD_NAMES[method] ?? fallbackLabel ?? method;
}

function createDraftItem(index: number): ExpectedContentItem {
  return {
    id: `expected-${Date.now()}-${index}`,
    label: `Point ${index + 1}`,
    expectedText: "",
    required: true,
  };
}

function statusBadgeClasses(status: ItemCheckResult["status"]): string {
  switch (status) {
    case "found":
      return "bg-emerald-500/10 text-emerald-300 border-emerald-500/30";
    case "partial":
      return "bg-amber-500/10 text-amber-300 border-amber-500/30";
    case "missing":
    default:
      return "bg-rose-500/10 text-rose-300 border-rose-500/30";
  }
}

function isRedFlagEvaluation(
  ev: MethodLlmEvaluation,
  snapshot?: ExtractedPageSnapshot,
): boolean {
  if (ev.redFlag) return true;
  if (snapshot && (!snapshot.ok || snapshot.textLength === 0)) return true;

  const combinedText = [
    ev.summary,
    ...ev.differencesFromExpected,
    ...ev.suggestedFixes,
  ]
    .join(" ")
    .toLowerCase();

  return (
    ev.itemResults.length === 0 &&
    (combinedText.includes("red flag") ||
      combinedText.includes("no content") ||
      combinedText.includes("no readable") ||
      combinedText.includes("failed") ||
      combinedText.includes("blocked"))
  );
}

function isRedFlagSnapshot(snap: ExtractedPageSnapshot): boolean {
  return !snap.ok || snap.textLength === 0;
}

export default function ContentAnalysisPage({}: ContentAnalysisPageProps) {
  const config = useSiteConfig();

  const [url, setUrl] = useState<string>(
    config?.domain ? `https://${config.domain}` : "",
  );
  const [expectedContent, setExpectedContent] = useState<string>("");
  const [expectedItems, setExpectedItems] = useState<ExpectedContentItem[]>([
    createDraftItem(0),
  ]);
  const [report, setReport] = useState<ContentAnalysisReport | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<string>("all");
  const [expandedSnapshots, setExpandedSnapshots] = useState<
    Record<string, boolean>
  >({});
  const [showMethodHelp, setShowMethodHelp] = useState<boolean>(false);

  useEffect(() => {
    if (config?.domain && !url) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUrl(`https://${config.domain}`);
    }
  }, [config?.domain, url]);

  const handleAddItem = () => {
    setExpectedItems((prev) => [...prev, createDraftItem(prev.length)]);
  };

  const handleUpdateItem = (
    id: string,
    patch: Partial<ExpectedContentItem>,
  ) => {
    setExpectedItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const handleRemoveItem = (id: string) => {
    setExpectedItems((prev) =>
      prev.length <= 1 ? prev : prev.filter((item) => item.id !== id),
    );
  };

  const toggleSnapshotText = (method: string) => {
    setExpandedSnapshots((prev) => ({
      ...prev,
      [method]: !prev[method],
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/content-analysis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: url.trim(),
          expectedItems,
          expectedContent,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof payload?.error === "string"
            ? payload.error
            : `Analysis failed with status ${response.status}`,
        );
      }

      setReport(payload as ContentAnalysisReport);
      setSelectedMethod("all");
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to run content analysis.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredEvaluations: MethodLlmEvaluation[] = report
    ? selectedMethod === "all"
      ? report.evaluations
      : report.evaluations.filter((ev) => ev.method === selectedMethod)
    : [];

  const filteredSnapshots: ExtractedPageSnapshot[] = report
    ? selectedMethod === "all"
      ? report.snapshots
      : report.snapshots.filter((snap) => snap.method === selectedMethod)
    : [];

  const redFlagCount = report
    ? report.evaluations.filter((ev) =>
        isRedFlagEvaluation(
          ev,
          report.snapshots.find((s) => s.method === ev.method),
        ),
      ).length
    : 0;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-slate-950 text-slate-100 p-6 space-y-6">
      {/* Header & Plain-Language Overview */}
      <div className="rounded-xl bg-slate-900/60 border border-slate-800/90 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-slate-50">
              Content Analysis
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              AI Visibility Check
            </span>
          </div>

          {/* Method Guide Overlay Trigger (?) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMethodHelp((prev) => !prev)}
              aria-expanded={showMethodHelp}
              aria-label="Explain how the three reading methods differ"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition cursor-pointer"
            >
              <span>How the 3 reading methods differ</span>
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold">
                ?
              </span>
            </button>

            {showMethodHelp && (
              <div
                role="dialog"
                aria-label="Reading methods explanation"
                className="absolute right-0 z-30 mt-2 w-80 sm:w-96 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-4 space-y-3 text-xs text-slate-200"
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
                  <div>
                    <h2 className="text-xs font-semibold text-slate-50">
                      Difference Between the 3 Reading Methods
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Each method reads the page differently to reveal what AI
                      tools can and cannot pick up.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMethodHelp(false)}
                    aria-label="Close explanation"
                    className="px-1.5 py-0.5 rounded text-[11px] text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-2.5">
                  {METHOD_EXPLANATIONS.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-lg bg-slate-950/90 border border-slate-800 p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-cyan-300">
                          {m.laymanName}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {m.technicalNote}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-300">
                        {m.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-300">
          AI assistants and search/indexing tools do not &ldquo;look&rdquo; at a
          webpage the way a human does—they read the underlying page text and
          loaded content. This tool checks whether an AI can actually obtain the
          information you expect by reading your page in three ways:{" "}
          <span className="font-medium text-slate-100">Raw Page Code</span>,{" "}
          <span className="font-medium text-slate-100">After Scripts Load</span>
          , and{" "}
          <span className="font-medium text-slate-100">Main Body Only</span>,
          then checking each result against your expected details.
        </p>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-5 space-y-5"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="target-webpage-url"
            className="block text-xs font-medium text-slate-300"
          >
            Webpage URL
          </label>
          <input
            id="target-webpage-url"
            type="url"
            required
            disabled={submitting}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/pricing-or-docs"
            className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 disabled:opacity-60"
          />
        </div>

        {/* Expected Content Checklist */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="block text-xs font-medium text-slate-300">
                Expected Content Items
              </span>
              <span className="block text-[11px] text-slate-400">
                Describe the key facts, pricing, or messages the AI should be
                able to get from the page
              </span>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleAddItem}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-xs font-medium text-slate-200 transition cursor-pointer"
            >
              + Add Item
            </button>
          </div>

          <div className="space-y-2">
            {expectedItems.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <input
                  type="text"
                  disabled={submitting}
                  value={item.label ?? ""}
                  onChange={(e) =>
                    handleUpdateItem(item.id, { label: e.target.value })
                  }
                  placeholder={`Label ${idx + 1}`}
                  aria-label={`Expected item label ${idx + 1}`}
                  className="sm:w-36 rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 disabled:opacity-60"
                />
                <input
                  type="text"
                  disabled={submitting}
                  value={item.expectedText}
                  onChange={(e) =>
                    handleUpdateItem(item.id, { expectedText: e.target.value })
                  }
                  placeholder="e.g., Page conveys that the free tier includes 1,000 monthly scans..."
                  aria-label={`Expected item content ${idx + 1}`}
                  className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveItem(item.id)}
                  disabled={submitting || expectedItems.length <= 1}
                  className="px-2.5 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-xs text-slate-400 hover:text-slate-200 transition cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Free-form Expected Content */}
        <div className="space-y-1.5">
          <label
            htmlFor="expected-content-notes"
            className="block text-xs font-medium text-slate-300"
          >
            Additional Expected Content / Full Specification
          </label>
          <textarea
            id="expected-content-notes"
            rows={4}
            disabled={submitting}
            value={expectedContent}
            onChange={(e) => setExpectedContent(e.target.value)}
            placeholder="Paste or describe any extra details or takeaways the AI should be able to find on this page..."
            className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 disabled:opacity-60"
          />
        </div>

        {submitError && (
          <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200">
            {submitError}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            {submitting
              ? "Reading the page in each way and checking them one by one..."
              : "Checks Raw Page Code, After Scripts Load, and Main Body Only one by one."}
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-50 border border-cyan-500/40 text-xs font-medium text-cyan-200 transition cursor-pointer"
          >
            {submitting ? "Analyzing..." : "Analyze Content"}
          </button>
        </div>
      </form>

      {/* Analysis Report */}
      {report && (
        <div className="space-y-6">
          {/* Summary Banner + Method Filter */}
          <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-100">
                    Analysis Report
                  </h2>
                  {redFlagCount > 0 && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-200 border border-rose-500/40">
                      {redFlagCount} Red Flag{redFlagCount > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 break-all">
                  {report.url} • Checked at{" "}
                  {new Date(report.analyzedAt).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedMethod("all")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    selectedMethod === "all"
                      ? "bg-cyan-500/20 text-cyan-200 border-cyan-500/40"
                      : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                  }`}
                >
                  All Methods ({report.evaluations.length})
                </button>
                {report.evaluations.map((ev) => {
                  const evSnapshot = report.snapshots.find(
                    (s) => s.method === ev.method,
                  );
                  const flagged = isRedFlagEvaluation(ev, evSnapshot);
                  const laymanTitle = getLaymanMethodName(
                    ev.method,
                    ev.methodLabel,
                  );
                  return (
                    <button
                      key={ev.method}
                      type="button"
                      onClick={() => setSelectedMethod(ev.method)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer inline-flex items-center gap-1.5 ${
                        selectedMethod === ev.method
                          ? "bg-cyan-500/20 text-cyan-200 border-cyan-500/40"
                          : flagged
                            ? "bg-rose-950/50 text-rose-200 border-rose-500/35 hover:border-rose-500/60"
                            : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                      }`}
                    >
                      <span>{laymanTitle}</span>
                      {flagged && (
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {report.crossMethodNotes.length > 0 && (
              <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-3.5 space-y-1.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  What Changed Across Reading Methods
                </span>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {report.crossMethodNotes.map((note, idx) => {
                    const isFlagNote = note.toLowerCase().includes("red flag");
                    return (
                      <li
                        key={idx}
                        className={
                          isFlagNote
                            ? "rounded-md bg-rose-500/10 border border-rose-500/30 px-2.5 py-1.5 text-rose-200 font-medium"
                            : "list-disc list-inside"
                        }
                      >
                        {note}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Per-Method LLM Evaluations */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Step-by-Step Findings by Reading Method
            </h3>

            {filteredEvaluations.map((ev) => {
              const matchingSnapshot = report.snapshots.find(
                (s) => s.method === ev.method,
              );
              const flagged = isRedFlagEvaluation(ev, matchingSnapshot);
              const laymanTitle = getLaymanMethodName(
                ev.method,
                ev.methodLabel,
              );

              return (
                <div
                  key={ev.method}
                  className={`rounded-xl p-5 space-y-4 border ${
                    flagged
                      ? "bg-rose-950/20 border-rose-500/40"
                      : "bg-slate-900/80 border-slate-800/90"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold text-slate-100">
                          {laymanTitle}
                        </h4>
                        {flagged && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-500/40">
                            Red Flag — Blocked / No Content
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs mt-1 ${
                          flagged ? "text-rose-200" : "text-slate-300"
                        }`}
                      >
                        {ev.summary}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {ev.methodLabel}
                    </span>
                  </div>

                  {flagged && (
                    <div className="rounded-lg bg-rose-500/10 border border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-100 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                        Visibility Red Flag
                      </div>
                      <p>
                        No usable content was read in{" "}
                        <span className="font-medium">{laymanTitle}</span>
                        {matchingSnapshot?.statusCode !== undefined
                          ? ` (HTTP ${matchingSnapshot.statusCode})`
                          : ""}
                        . The site may be blocking automated requests/bots,
                        requiring login or verification, or waiting on scripts
                        to load the text.
                      </p>
                    </div>
                  )}

                  {/* Checklist Item Results */}
                  {ev.itemResults.length > 0 && (
                    <div className="space-y-2">
                      <span className="block text-xs font-medium text-slate-300">
                        Expected Items Check
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {ev.itemResults.map((res) => (
                          <div
                            key={`${ev.method}-${res.itemId}`}
                            className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-slate-200">
                                {res.label}
                              </span>
                              <span
                                className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${statusBadgeClasses(res.status)}`}
                              >
                                {res.status}
                              </span>
                            </div>
                            {res.evidence && (
                              <p className="text-[11px] text-slate-400 italic">
                                “{res.evidence}”
                              </p>
                            )}
                            {res.note && (
                              <p className="text-xs text-slate-300">
                                {res.note}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Differences & Suggested Fixes */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                    <div
                      className={`rounded-lg p-3.5 space-y-2 border ${
                        flagged
                          ? "bg-rose-950/30 border-rose-500/30"
                          : "bg-slate-950/80 border-slate-800/80"
                      }`}
                    >
                      <span
                        className={`block text-xs font-medium ${
                          flagged ? "text-rose-300" : "text-amber-300"
                        }`}
                      >
                        Differences & Visibility Issues
                      </span>
                      {ev.differencesFromExpected.length > 0 ? (
                        <ul className="list-disc list-inside space-y-1 text-xs text-slate-200">
                          {ev.differencesFromExpected.map((diff, idx) => (
                            <li key={idx}>{diff}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-400">
                          No differences flagged for this method.
                        </p>
                      )}
                    </div>

                    <div className="rounded-lg bg-slate-950/80 border border-slate-800/80 p-3.5 space-y-2">
                      <span className="block text-xs font-medium text-cyan-300">
                        Suggested Fixes
                      </span>
                      {ev.suggestedFixes.length > 0 ? (
                        <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                          {ev.suggestedFixes.map((fix, idx) => (
                            <li key={idx}>{fix}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-400">
                          No fixes suggested for this method.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Raw Extracted Snapshots */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Text Captured by Each Reading Method
            </h3>

            <div className="space-y-3">
              {filteredSnapshots.map((snap) => {
                const isExpanded = Boolean(expandedSnapshots[snap.method]);
                const snapFlagged = isRedFlagSnapshot(snap);
                const laymanTitle = getLaymanMethodName(
                  snap.method,
                  snap.methodLabel,
                );
                return (
                  <div
                    key={snap.method}
                    className={`rounded-xl p-4 space-y-2.5 border ${
                      snapFlagged
                        ? "bg-rose-950/20 border-rose-500/40"
                        : "bg-slate-900/80 border-slate-800/90"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-100">
                            {laymanTitle}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            ({snap.methodLabel})
                          </span>
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                              !snapFlagged
                                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                                : "bg-rose-500/15 text-rose-200 border-rose-500/40"
                            }`}
                          >
                            {snap.ok
                              ? snap.textLength > 0
                                ? `OK (${snap.textLength.toLocaleString()} chars)`
                                : "Red Flag: 0 chars"
                              : "Red Flag: Failed"}
                          </span>
                          {snap.statusCode !== undefined && (
                            <span className="text-[11px] text-slate-400">
                              HTTP {snap.statusCode}
                            </span>
                          )}
                        </div>
                        {snap.title && (
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Title: {snap.title}
                          </p>
                        )}
                      </div>

                      {snap.ok && snap.fullText && (
                        <button
                          type="button"
                          onClick={() => toggleSnapshotText(snap.method)}
                          className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-300 transition cursor-pointer"
                        >
                          {isExpanded ? "Show Excerpt" : "Show Full Text"}
                        </button>
                      )}
                    </div>

                    {snap.error ? (
                      <p className="text-xs text-rose-200">{snap.error}</p>
                    ) : snap.textLength === 0 ? (
                      <p className="text-xs text-rose-200">
                        Red flag: No text extracted (0 characters). Possible
                        bot/WAF block, challenge page, or empty content.
                      </p>
                    ) : (
                      <pre className="whitespace-pre-wrap wrap-break-words rounded-lg bg-slate-950 border border-slate-800/90 p-3 text-[11px] leading-relaxed text-slate-300 max-h-80 overflow-y-auto">
                        {isExpanded
                          ? snap.fullText
                          : snap.excerpt || "(Empty content)"}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
