"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Globe,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Users,
  Cpu,
  FileText,
} from "lucide-react";
import {
  AiEngineId,
  CompetitorTarget,
  MAX_MONITORED_PROMPTS,
  MonitoredPrompt,
  PromptTopic,
  SiteConfig,
} from "@/src/interface/site";

const ALL_ENGINES: { id: AiEngineId; label: string }[] = [
  { id: "chatgpt", label: "ChatGPT" },
  { id: "gemini", label: "Gemini" },
  { id: "claude", label: "Claude" },
  { id: "copilot", label: "Copilot" },
  { id: "grok", label: "Grok" },
  { id: "vx", label: "VX" },
];

const TOPIC_OPTIONS: { value: PromptTopic; label: string }[] = [
  { value: "awareness", label: "Awareness" },
  { value: "consideration", label: "Consideration" },
  { value: "comparison", label: "Comparison" },
  { value: "decision", label: "Decision" },
  { value: "support", label: "Support" },
];

function makeEmptyConfig(): SiteConfig {
  return {
    updatedAt: Date.now(),
    domain: "",
    brandName: "",
    brandAliases: [],
    prompts: [],
    competitors: [],
    baseline: {
      summary: "",
      keyFacts: [],
    },
    enabledEngines: ["chatgpt", "gemini", "claude"],
  };
}

export default function SiteConfigPage() {
  const [config, setConfig] = useState<SiteConfig>(makeEmptyConfig);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Draft inputs for list items
  const [aliasInput, setAliasInput] = useState("");
  const [promptInput, setPromptInput] = useState("");
  const [promptTopicInput, setPromptTopicInput] = useState<string>("");
  const [compNameInput, setCompNameInput] = useState("");
  const [compDomainInput, setCompDomainInput] = useState("");
  const [factInput, setFactInput] = useState("");

  useEffect(() => {
    let active = true;

    async function loadConfig() {
      try {
        setLoading(true);
        const res = await fetch("/api/geo-config", { cache: "no-store" });
        const data = await res.json();
        if (!active) return;

        if (res.ok && data.success && data.config) {
          setConfig({
            ...makeEmptyConfig(),
            ...data.config,
            baseline: {
              summary: data.config.baseline?.summary ?? "",
              keyFacts: Array.isArray(data.config.baseline?.keyFacts)
                ? data.config.baseline.keyFacts
                : [],
            },
          });
        } else {
          setStatus({
            type: "error",
            message: data.error || "Failed to load site configuration.",
          });
        }
      } catch {
        if (active) {
          setStatus({
            type: "error",
            message: "Network error while loading configuration.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadConfig();
    return () => {
      active = false;
    };
  }, []);

  function handleAddAlias() {
    const trimmed = aliasInput.trim();
    if (!trimmed) return;
    setConfig((prev) => {
      if (
        prev.brandAliases.some((a) => a.toLowerCase() === trimmed.toLowerCase())
      ) {
        return prev;
      }
      return {
        ...prev,
        brandAliases: [...prev.brandAliases, trimmed],
      };
    });
    setAliasInput("");
  }

  function handleRemoveAlias(alias: string) {
    setConfig((prev) => ({
      ...prev,
      brandAliases: prev.brandAliases.filter((a) => a !== alias),
    }));
  }

  function handleAddPrompt() {
    const trimmed = promptInput.trim();
    if (!trimmed) return;
    if (config.prompts.length >= MAX_MONITORED_PROMPTS) {
      setStatus({
        type: "error",
        message: `You can monitor at most ${MAX_MONITORED_PROMPTS} prompts.`,
      });
      return;
    }

    const newPrompt: MonitoredPrompt = {
      id: `prm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      query: trimmed,
      enabled: true,
      ...(promptTopicInput ? { topic: promptTopicInput as PromptTopic } : {}),
      createdAt: Date.now(),
    };

    setConfig((prev) => ({
      ...prev,
      prompts: [...prev.prompts, newPrompt],
    }));
    setPromptInput("");
    setPromptTopicInput("");
    setStatus(null);
  }

  function handleTogglePrompt(id: string) {
    setConfig((prev) => ({
      ...prev,
      prompts: prev.prompts.map((p) =>
        p.id === id ? { ...p, enabled: !p.enabled } : p,
      ),
    }));
  }

  function handleRemovePrompt(id: string) {
    setConfig((prev) => ({
      ...prev,
      prompts: prev.prompts.filter((p) => p.id !== id),
    }));
  }

  function handleAddCompetitor() {
    const name = compNameInput.trim();
    const domain = compDomainInput.trim();
    if (!name && !domain) return;

    const newComp: CompetitorTarget = {
      id: `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name || domain,
      ...(domain ? { domain } : {}),
    };

    setConfig((prev) => ({
      ...prev,
      competitors: [...prev.competitors, newComp],
    }));
    setCompNameInput("");
    setCompDomainInput("");
  }

  function handleRemoveCompetitor(id: string) {
    setConfig((prev) => ({
      ...prev,
      competitors: prev.competitors.filter((c) => c.id !== id),
    }));
  }

  function handleAddKeyFact() {
    const trimmed = factInput.trim();
    if (!trimmed) return;
    setConfig((prev) => ({
      ...prev,
      baseline: {
        ...prev.baseline,
        keyFacts: [...prev.baseline.keyFacts, trimmed],
      },
    }));
    setFactInput("");
  }

  function handleRemoveKeyFact(index: number) {
    setConfig((prev) => ({
      ...prev,
      baseline: {
        ...prev.baseline,
        keyFacts: prev.baseline.keyFacts.filter((_, i) => i !== index),
      },
    }));
  }

  function handleToggleEngine(engineId: AiEngineId) {
    setConfig((prev) => {
      const exists = prev.enabledEngines.includes(engineId);
      if (exists && prev.enabledEngines.length === 1) {
        return prev;
      }
      return {
        ...prev,
        enabledEngines: exists
          ? prev.enabledEngines.filter((e) => e !== engineId)
          : [...prev.enabledEngines, engineId],
      };
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);

    if (!config.domain.trim()) {
      setStatus({
        type: "error",
        message: "Please enter a website URL or domain to monitor.",
      });
      return;
    }

    try {
      setSaving(true);
      const res = await fetch("/api/geo-config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setStatus({
          type: "error",
          message: data.error || "Failed to save configuration.",
        });
        return;
      }

      if (data.config) {
        setConfig(data.config);
      }
      setStatus({
        type: "success",
        message: "Site configuration saved.",
      });
    } catch {
      setStatus({
        type: "error",
        message: "Network error while saving configuration.",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400 gap-2.5">
        <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
        <span className="text-sm">Loading site configuration...</span>
      </div>
    );
  }

  return (
    <motion.form
      onSubmit={handleSave}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="w-full max-w-4xl space-y-6 pb-10"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-lg font-semibold text-white">
            Site &amp; Prompts Setup
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure the monitored site, customer LLM prompts (up to{" "}
            {MAX_MONITORED_PROMPTS}), and optional tracking context.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-medium text-xs px-4 py-2 transition-colors cursor-pointer"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {saving ? "Saving..." : "Save Configuration"}
        </button>
      </div>

      {/* Status Banner */}
      {status && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            status.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}
        >
          {status.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{status.message}</span>
        </div>
      )}

      {/* 1. Monitored Site & Brand */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <Globe className="h-4 w-4 text-sky-400" />
          <h2>Monitored Site &amp; Brand</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-medium text-slate-300">
              Website URL or Domain *
            </label>
            <input
              type="text"
              value={config.domain}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, domain: e.target.value }))
              }
              placeholder="https://example.com"
              className="w-full rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-medium text-slate-300">
              Brand Name
            </label>
            <input
              type="text"
              value={config.brandName}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, brandName: e.target.value }))
              }
              placeholder="Acme AI"
              className="w-full rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Brand Aliases */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-300">
            Brand Aliases / Variations
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={aliasInput}
              onChange={(e) => setAliasInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddAlias();
                }
              }}
              placeholder="Add alias or abbreviation..."
              className="flex-1 min-w-0 rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
            <button
              type="button"
              onClick={handleAddAlias}
              className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>

          {config.brandAliases.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {config.brandAliases.map((alias) => (
                <span
                  key={alias}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-950 border border-slate-800 px-2.5 py-1 text-xs text-slate-300"
                >
                  {alias}
                  <button
                    type="button"
                    onClick={() => handleRemoveAlias(alias)}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                    aria-label={`Remove ${alias}`}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 2. Customer Prompts (Max 20) */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-white">
            <Sparkles className="h-4 w-4 text-sky-400" />
            <h2>Customer Prompts</h2>
          </div>
          <span className="font-mono text-xs text-slate-400">
            {config.prompts.length} / {MAX_MONITORED_PROMPTS}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddPrompt();
              }
            }}
            disabled={config.prompts.length >= MAX_MONITORED_PROMPTS}
            placeholder="e.g., What are the best tools for tracking AI citations?"
            className="flex-1 min-w-0 rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 disabled:opacity-50"
          />

          <select
            value={promptTopicInput}
            onChange={(e) => setPromptTopicInput(e.target.value)}
            className="shrink-0 rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
          >
            <option value="">Stage (optional)</option>
            {TOPIC_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleAddPrompt}
            disabled={config.prompts.length >= MAX_MONITORED_PROMPTS}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 px-3.5 py-2 text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Prompt
          </button>
        </div>

        {config.prompts.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">
            No prompts added yet. Add customer questions to track how AI engines
            answer them.
          </p>
        ) : (
          <ul className="space-y-2">
            {config.prompts.map((prompt, index) => (
              <li
                key={prompt.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/70 border border-slate-800/90 px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={prompt.enabled}
                    onChange={() => handleTogglePrompt(prompt.id)}
                    className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-sky-500 cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    #{index + 1}
                  </span>
                  <span
                    className={`text-xs truncate ${
                      prompt.enabled
                        ? "text-slate-200"
                        : "text-slate-500 line-through"
                    }`}
                  >
                    {prompt.query}
                  </span>
                  {prompt.topic && (
                    <span className="shrink-0 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300 capitalize">
                      {prompt.topic}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleRemovePrompt(prompt.id)}
                  className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer shrink-0"
                  aria-label="Delete prompt"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. AI Engines */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <Cpu className="h-4 w-4 text-sky-400" />
          <h2>AI Engines</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {ALL_ENGINES.map((engine) => {
            const active = config.enabledEngines.includes(engine.id);
            return (
              <button
                key={engine.id}
                type="button"
                onClick={() => handleToggleEngine(engine.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-sky-500/15 border-sky-500/40 text-sky-300"
                    : "bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                {engine.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Competitors (Own Row) */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <Users className="h-4 w-4 text-sky-400" />
          <h2>Competitors (Optional)</h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={compNameInput}
            onChange={(e) => setCompNameInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCompetitor();
              }
            }}
            placeholder="Competitor name"
            className="flex-1 min-w-0 rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          <input
            type="text"
            value={compDomainInput}
            onChange={(e) => setCompDomainInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCompetitor();
              }
            }}
            placeholder="rival.com"
            className="flex-1 min-w-0 rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={handleAddCompetitor}
            className="shrink-0 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Competitor
          </button>
        </div>

        {config.competitors.length > 0 && (
          <ul className="space-y-1.5 pt-1">
            {config.competitors.map((comp) => (
              <li
                key={comp.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/70 border border-slate-800/90 px-3 py-1.5 text-xs"
              >
                <div className="truncate min-w-0">
                  <span className="text-slate-200 font-medium">
                    {comp.name}
                  </span>
                  {comp.domain && (
                    <span className="text-slate-500 ml-2">{comp.domain}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveCompetitor(comp.id)}
                  className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer shrink-0"
                  aria-label={`Remove ${comp.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 5. Brand Fact Baseline (Own Row) */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-white">
          <FileText className="h-4 w-4 text-sky-400" />
          <h2>Brand Fact Baseline (Optional)</h2>
        </div>

        <p className="text-xs text-slate-400">
          Describe what your site or product does, core differentiators,
          pricing, and official facts that AI engines should state accurately.
        </p>

        <textarea
          rows={6}
          value={config.baseline.summary}
          onChange={(e) =>
            setConfig((prev) => ({
              ...prev,
              baseline: { ...prev.baseline, summary: e.target.value },
            }))
          }
          placeholder="Paste or write your product overview and baseline brand facts..."
          className="w-full min-h-[160px] rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 resize-y"
        />

        <div className="flex gap-2">
          <input
            type="text"
            value={factInput}
            onChange={(e) => setFactInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddKeyFact();
              }
            }}
            placeholder="Add a key product/pricing fact..."
            className="flex-1 min-w-0 rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          <button
            type="button"
            onClick={handleAddKeyFact}
            className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Fact
          </button>
        </div>

        {config.baseline.keyFacts.length > 0 && (
          <ul className="space-y-1.5 pt-1">
            {config.baseline.keyFacts.map((fact, idx) => (
              <li
                key={`${fact}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/70 border border-slate-800/90 px-3 py-1.5 text-xs text-slate-300"
              >
                <span className="truncate">{fact}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveKeyFact(idx)}
                  className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer shrink-0"
                  aria-label="Remove key fact"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </motion.form>
  );
}
