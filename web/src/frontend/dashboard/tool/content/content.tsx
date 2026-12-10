"use client";

import { useState } from "react";
import type { StatsSummary } from "@/src/hook/stats";
import type { PromptEngineOutcome, ScanRecord } from "@/src/interface/result";
import type { RunDocument, RunStepDocument } from "@/app/api/geo-runs/route";
import { useSiteConfig } from "@/src/hook/site";
import type {
  ContentAnalysisReport,
  ExpectedContentItem,
} from "@/src/interface/content";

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

function createDraftItem(index: number): ExpectedContentItem {
  return {
    id: `expected-${Date.now()}-${index}`,
    label: `Point ${index + 1}`,
    expectedText: "",
    required: true,
  };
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
  const [report] = useState<ContentAnalysisReport | null>(null);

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

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    window.alert("This function is not implemented yet.");
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-slate-950 text-slate-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-slate-50">
              Content Analysis
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              AI Visibility Check
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Submit a webpage and expected content to verify whether an AI agent
            can see it and inspect any differences.
          </p>
        </div>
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
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/pricing-or-docs"
            className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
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
                List specific claims, facts, sections, or pricing details the AI
                agent should see
              </span>
            </div>
            <button
              type="button"
              onClick={handleAddItem}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition"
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
                  value={item.label ?? ""}
                  onChange={(e) =>
                    handleUpdateItem(item.id, { label: e.target.value })
                  }
                  placeholder={`Label ${idx + 1}`}
                  aria-label={`Expected item label ${idx + 1}`}
                  className="sm:w-36 rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <input
                  type="text"
                  value={item.expectedText}
                  onChange={(e) =>
                    handleUpdateItem(item.id, { expectedText: e.target.value })
                  }
                  placeholder="e.g., Free tier includes 1,000 monthly scans..."
                  aria-label={`Expected item content ${idx + 1}`}
                  className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveItem(item.id)}
                  disabled={expectedItems.length <= 1}
                  className="px-2.5 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 disabled:opacity-40 border border-slate-800 text-xs text-slate-400 hover:text-slate-200 transition"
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
            value={expectedContent}
            onChange={(e) => setExpectedContent(e.target.value)}
            placeholder="Paste or describe the full expected content that the AI agent should be able to read on this page..."
            className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-xs font-medium text-cyan-200 transition cursor-pointer"
          >
            Analyze Content
          </button>
        </div>
      </form>

      {report && null}
    </div>
  );
}
