"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { StatsSummary } from "@/src/hook/stats";
import type { PromptEngineOutcome, ScanRecord } from "@/src/interface/result";
import type { MonitoredPrompt } from "@/src/interface/site";
import type { RunDocument, RunStepDocument } from "@/app/api/geo-runs/route";
import { useSiteConfig } from "@/src/hook/site";

export interface AgentAnalysisPageProps {
  scans: ScanRecord[];
  runs: RunDocument[];
  steps: RunStepDocument[];
  outcomes: PromptEngineOutcome[];
  summary: StatsSummary;
  loading?: boolean;
  error?: string | null;
  refresh: () => void | Promise<void>;
}

type GraphNodeKind = "prompt" | "web_search" | "fetch_page" | "answer";

interface ExecutionGraphNode {
  id: string;
  kind: GraphNodeKind;
  seq?: number;
  title: string;
  subtitle: string;
  detailLabel: string;
  detailValue: string;
  timestampLabel: string;
  defaultX: number;
  defaultY: number;
  step?: RunStepDocument;
  run?: RunDocument;
  outcome?: PromptEngineOutcome;
}

interface ExecutionGraphEdge {
  id: string;
  fromId: string;
  toId: string;
  label?: string;
}

const NODE_WIDTH = 340;
const NODE_HEIGHT = 112;
const STEP_GAP_Y = 156;
const START_Y = 32;
const BOTTOM_PADDING = 56;
const MIN_CANVAS_HEIGHT = 360;

function extractSearchQuery(step: RunStepDocument): string {
  const args = step.arguments as Record<string, unknown> | undefined;
  const raw = args?.query ?? args?.q ?? args?.search_query;
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return "Search query not specified";
}

function extractVisitedPage(step: RunStepDocument): string {
  const args = step.arguments as Record<string, unknown> | undefined;
  const rawUrl = args?.url ?? args?.uri ?? args?.link;
  if (typeof rawUrl === "string" && rawUrl.trim()) {
    return rawUrl.trim();
  }
  if (typeof step.model_output === "string") {
    const urlMatch = step.model_output.match(/https?:\/\/[^\s"'<>]+/i);
    if (urlMatch?.[0]) return urlMatch[0];
  }
  return "Page URL not specified";
}

function formatDateTime(value?: string | number | Date | null): string {
  if (value === undefined || value === null || value === "") return "—";
  const d =
    typeof value === "number"
      ? new Date(value > 1e12 ? value : value * 1000)
      : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString(undefined, {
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

export default function AgentAnalysisPage({
  runs,
  steps,
  outcomes,
  loading = false,
  error = null,
  refresh: onRefresh,
}: AgentAnalysisPageProps) {
  const config = useSiteConfig();

  const promptOptions = useMemo(() => {
    const map = new Map<
      string,
      { id: string; query: string; topic?: string | null }
    >();

    for (const p of config?.prompts ?? []) {
      map.set(p.id, { id: p.id, query: p.query, topic: p.topic });
    }
    for (const r of runs) {
      const pid = r.prompt_id || r.question || "unassigned";
      if (!map.has(pid)) {
        map.set(pid, {
          id: pid,
          query: r.question || pid,
        });
      }
    }
    for (const o of outcomes) {
      const pid = o.prompt_id || o.query || "unassigned";
      if (!map.has(pid)) {
        map.set(pid, {
          id: pid,
          query: o.query || pid,
          topic: o.topic,
        });
      }
    }

    return Array.from(map.values());
  }, [config, runs, outcomes]);

  const [selectedPromptId, setSelectedPromptId] = useState<string>("");
  const [selectedRunId, setSelectedRunId] = useState<string>("");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [positions, setPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});
  const [containerWidth, setContainerWidth] = useState<number>(760);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{
    nodeId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateWidth = () => {
      setContainerWidth(Math.max(480, el.clientWidth));
    };
    updateWidth();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  useEffect(() => {
    if (!selectedPromptId && promptOptions.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedPromptId(promptOptions[0].id);
    }
  }, [selectedPromptId, promptOptions]);

  const runsForPrompt = useMemo(() => {
    if (!selectedPromptId) return runs;
    const outcomeRunIdsForPrompt = new Set(
      outcomes
        .filter(
          (o) =>
            o.prompt_id === selectedPromptId || o.query === selectedPromptId,
        )
        .map((o) => o.run_id)
        .filter(Boolean),
    );

    const matchingRuns = runs.filter(
      (r) =>
        r.prompt_id === selectedPromptId ||
        r.question === selectedPromptId ||
        outcomeRunIdsForPrompt.has(r.id),
    );

    if (matchingRuns.length > 0) return matchingRuns;

    const stepRunIds = new Set(
      steps
        .filter((s) => outcomeRunIdsForPrompt.has(s.run_id))
        .map((s) => s.run_id),
    );
    return runs.filter((r) => stepRunIds.has(r.id));
  }, [selectedPromptId, runs, outcomes, steps]);

  useEffect(() => {
    if (runsForPrompt.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedRunId("");
      return;
    }
    if (!runsForPrompt.some((r) => r.id === selectedRunId)) {
      setSelectedRunId(runsForPrompt[0].id);
    }
  }, [runsForPrompt, selectedRunId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPositions({});
    setSelectedNodeId(null);
  }, [selectedPromptId, selectedRunId]);

  const activePrompt = useMemo<MonitoredPrompt | null>(() => {
    const found = (config?.prompts ?? []).find(
      (p) => p.id === selectedPromptId,
    );
    if (found) return found;
    const opt = promptOptions.find((o) => o.id === selectedPromptId);
    if (!opt) return null;
    return {
      id: opt.id,
      query: opt.query,
      enabled: true,
      topic: opt.topic as MonitoredPrompt["topic"],
      createdAt: 0,
    };
  }, [config, selectedPromptId, promptOptions]);

  const activeRun = useMemo<RunDocument | null>(() => {
    if (selectedRunId) {
      return runsForPrompt.find((r) => r.id === selectedRunId) ?? null;
    }
    return runsForPrompt[0] ?? null;
  }, [runsForPrompt, selectedRunId]);

  const activeOutcome = useMemo<PromptEngineOutcome | null>(() => {
    if (activeRun?.id) {
      const byRun = outcomes.find((o) => o.run_id === activeRun.id);
      if (byRun) return byRun;
    }
    if (activePrompt) {
      return (
        outcomes.find(
          (o) =>
            o.prompt_id === activePrompt.id || o.query === activePrompt.query,
        ) ?? null
      );
    }
    return null;
  }, [activeRun, activePrompt, outcomes]);

  const runSteps = useMemo<RunStepDocument[]>(() => {
    const targetRunId = activeRun?.id || activeOutcome?.run_id;
    if (!targetRunId) return [];
    return steps
      .filter((s) => s.run_id === targetRunId)
      .sort((a, b) => a.seq - b.seq);
  }, [steps, activeRun, activeOutcome]);

  const { nodes, edges, canvasHeight } = useMemo(() => {
    const builtNodes: ExecutionGraphNode[] = [];
    const builtEdges: ExecutionGraphEdge[] = [];

    const centeredX = Math.max(
      24,
      Math.round((containerWidth - NODE_WIDTH) / 2),
    );

    const promptNodeId = "node-prompt";
    builtNodes.push({
      id: promptNodeId,
      kind: "prompt",
      title: "Selected Prompt",
      subtitle: activePrompt?.topic ? `Topic: ${activePrompt.topic}` : "Prompt",
      detailLabel: "Question",
      detailValue:
        activePrompt?.query ||
        activeRun?.question ||
        activeOutcome?.query ||
        "No prompt selected",
      timestampLabel: formatDateTime(activeRun?.created_at),
      defaultX: centeredX,
      defaultY: START_Y,
      run: activeRun ?? undefined,
      outcome: activeOutcome ?? undefined,
    });

    let prevId = promptNodeId;
    let stepIndex = 0;

    for (const st of runSteps) {
      const isSearch = st.tool_name === "web_search";
      const isFetch = st.tool_name === "fetch_page";

      const staggerX = stepIndex % 2 === 0 ? -16 : 16;
      const x = Math.max(24, centeredX + staggerX);
      const y = START_Y + (stepIndex + 1) * STEP_GAP_Y;

      if (isSearch) {
        const keyword = extractSearchQuery(st);
        const id = `node-step-${st.id || stepIndex}`;
        builtNodes.push({
          id,
          kind: "web_search",
          seq: st.seq,
          title: `Step ${st.seq} · Web Search`,
          subtitle: "Action: web_search",
          detailLabel: "Keyword",
          detailValue: keyword,
          timestampLabel: formatDateTime(st.created_at),
          defaultX: x,
          defaultY: y,
          step: st,
        });
        builtEdges.push({
          id: `edge-${prevId}-${id}`,
          fromId: prevId,
          toId: id,
        });
        prevId = id;
        stepIndex += 1;
      } else if (isFetch) {
        const visitedPage = extractVisitedPage(st);
        const id = `node-step-${st.id || stepIndex}`;
        builtNodes.push({
          id,
          kind: "fetch_page",
          seq: st.seq,
          title: `Step ${st.seq} · Fetch Webpage`,
          subtitle: "Action: fetch_page",
          detailLabel: "Visited Page",
          detailValue: visitedPage,
          timestampLabel: formatDateTime(st.created_at),
          defaultX: x,
          defaultY: y,
          step: st,
        });
        builtEdges.push({
          id: `edge-${prevId}-${id}`,
          fromId: prevId,
          toId: id,
        });
        prevId = id;
        stepIndex += 1;
      } else {
        const id = `node-step-${st.id || stepIndex}`;
        builtNodes.push({
          id,
          kind: "web_search",
          seq: st.seq,
          title: `Step ${st.seq} · ${st.tool_name || "Tool"}`,
          subtitle: `Action: ${st.tool_name || "tool_call"}`,
          detailLabel: "Input",
          detailValue: formatPayload(st.arguments),
          timestampLabel: formatDateTime(st.created_at),
          defaultX: x,
          defaultY: y,
          step: st,
        });
        builtEdges.push({
          id: `edge-${prevId}-${id}`,
          fromId: prevId,
          toId: id,
        });
        prevId = id;
        stepIndex += 1;
      }
    }

    const answerY = START_Y + (stepIndex + 1) * STEP_GAP_Y;
    const answerNodeId = "node-final-answer";
    const answerText =
      activeRun?.final_answer ||
      activeOutcome?.raw_excerpt ||
      "Final answer not recorded yet.";

    builtNodes.push({
      id: answerNodeId,
      kind: "answer",
      title: "Final Answer",
      subtitle: activeRun?.model
        ? `Model: ${activeRun.model}`
        : activeOutcome?.engine
          ? `Engine: ${activeOutcome.engine}`
          : "Agent Output",
      detailLabel: "Outcome",
      detailValue: answerText,
      timestampLabel: formatDateTime(activeRun?.created_at),
      defaultX: centeredX,
      defaultY: answerY,
      run: activeRun ?? undefined,
      outcome: activeOutcome ?? undefined,
    });

    builtEdges.push({
      id: `edge-${prevId}-${answerNodeId}`,
      fromId: prevId,
      toId: answerNodeId,
    });

    const dynamicHeight = Math.max(
      MIN_CANVAS_HEIGHT,
      START_Y +
        Math.max(0, builtNodes.length - 1) * STEP_GAP_Y +
        NODE_HEIGHT +
        BOTTOM_PADDING,
    );

    return {
      nodes: builtNodes,
      edges: builtEdges,
      canvasHeight: dynamicHeight,
    };
  }, [activePrompt, activeRun, activeOutcome, runSteps, containerWidth]);

  const getNodePos = (node: ExecutionGraphNode) => {
    return positions[node.id] ?? { x: node.defaultX, y: node.defaultY };
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    node: ExecutionGraphNode,
  ) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const currentPos = getNodePos(node);
    draggingRef.current = {
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: currentPos.x,
      origY: currentPos.y,
    };
    setSelectedNodeId(node.id);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const maxX = Math.max(24, containerWidth - NODE_WIDTH - 24);
    const nextX = Math.max(12, Math.min(maxX, drag.origX + dx));
    const nextY = Math.max(
      12,
      Math.min(canvasHeight - NODE_HEIGHT - 12, drag.origY + dy),
    );

    setPositions((prev) => ({
      ...prev,
      [drag.nodeId]: { x: nextX, y: nextY },
    }));
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  if (loading && steps.length === 0 && runs.length === 0) {
    return (
      <div className="flex-1 p-6 bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="text-sm text-slate-400">
          Loading agent execution graph...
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
              Failed to load agent execution graph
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
      {/* Header & Prompt Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-slate-50">
              Agent Analysis
            </h1>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              Execution Graph
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Select a prompt to trace how the AI agent searched or fetched pages
            top-to-bottom to reach the final answer. Drag any node to rearrange.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedPromptId}
            onChange={(e) => setSelectedPromptId(e.target.value)}
            aria-label="Select a prompt"
            className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 max-w-72"
          >
            {promptOptions.length > 0 ? (
              promptOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.query}
                </option>
              ))
            ) : (
              <option value="">No prompts available</option>
            )}
          </select>

          {runsForPrompt.length > 1 && (
            <select
              value={activeRun?.id ?? ""}
              onChange={(e) => setSelectedRunId(e.target.value)}
              aria-label="Select a run for this prompt"
              className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              {runsForPrompt.map((r, idx) => (
                <option key={r.id} value={r.id}>
                  Run #{idx + 1} · {r.id.slice(0, 8)}… (
                  {formatDateTime(r.created_at)})
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setPositions({})}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
          >
            Reset Layout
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

      {/* Draggable Centered Top-to-Bottom Execution Graph Canvas */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-slate-100">
              Agent Execution Flow ({nodes.length} nodes)
            </h2>
            <p className="text-xs text-slate-400">
              Top to bottom: Prompt → Search / Fetch Steps → Final Answer (click
              a node to inspect details)
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400 inline-block" />
              Web Search
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 inline-block" />
              Fetch Webpage
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 inline-block" />
              Prompt / Answer
            </span>
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          className="overflow-auto max-h-170 rounded-lg border border-slate-800 bg-slate-950/90"
        >
          <div
            className="relative select-none w-full min-w-120"
            style={{ height: `${canvasHeight}px` }}
          >
            {/* SVG Vertical Connector Lines & Explicit Downward Arrowheads */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              width="100%"
              height={canvasHeight}
            >
              {edges.map((edge) => {
                const fromNode = nodes.find((n) => n.id === edge.fromId);
                const toNode = nodes.find((n) => n.id === edge.toId);
                if (!fromNode || !toNode) return null;

                const fromPos = getNodePos(fromNode);
                const toPos = getNodePos(toNode);

                const x1 = fromPos.x + NODE_WIDTH / 2;
                const y1 = fromPos.y + NODE_HEIGHT;
                const x2 = toPos.x + NODE_WIDTH / 2;
                const y2 = toPos.y - 10;
                const midY = (y1 + y2) / 2;

                const pathD = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
                const tipY = toPos.y - 2;

                return (
                  <g key={edge.id}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke="#38bdf8"
                      strokeOpacity={0.65}
                      strokeWidth={2.25}
                    />
                    <polygon
                      points={`${x2 - 6},${tipY - 9} ${x2 + 6},${tipY - 9} ${x2},${tipY}`}
                      fill="#38bdf8"
                      stroke="#020617"
                      strokeWidth={1.5}
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Draggable Nodes */}
            {nodes.map((node) => {
              const pos = getNodePos(node);
              const isSelected = selectedNodeId === node.id;

              const badgeStyle =
                node.kind === "web_search"
                  ? "bg-sky-500/15 text-sky-300 border-sky-500/30"
                  : node.kind === "fetch_page"
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : node.kind === "answer"
                      ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
                      : "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";

              return (
                <div
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => handlePointerDown(e, node)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onClick={() => setSelectedNodeId(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setSelectedNodeId(node.id);
                    }
                  }}
                  style={{
                    transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
                    width: `${NODE_WIDTH}px`,
                    minHeight: `${NODE_HEIGHT}px`,
                  }}
                  className={`absolute top-0 left-0 rounded-xl border p-3 cursor-grab active:cursor-grabbing transition-shadow ${
                    isSelected
                      ? "bg-slate-900 border-cyan-400 ring-2 ring-cyan-400/30 shadow-lg"
                      : "bg-slate-900/95 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${badgeStyle}`}
                    >
                      {node.kind === "web_search"
                        ? "Web Search"
                        : node.kind === "fetch_page"
                          ? "Fetch Webpage"
                          : node.kind === "prompt"
                            ? "Prompt"
                            : "Final Answer"}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {node.timestampLabel}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-100 truncate">
                    {node.title}
                  </div>

                  <div className="mt-1.5 text-[11px] text-slate-400">
                    <span className="text-slate-500">{node.detailLabel}: </span>
                    <span className="text-slate-200 break-all line-clamp-2">
                      {node.detailValue}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Node Inspector */}
      {selectedNode && (
        <div className="rounded-xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-medium text-slate-100">
                {selectedNode.title}
              </h3>
              <p className="text-xs text-slate-400">{selectedNode.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedNodeId(null)}
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              Close
            </button>
          </div>

          <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3 text-xs space-y-1">
            <div className="text-[11px] font-medium text-slate-400">
              {selectedNode.detailLabel}
            </div>
            <div className="text-slate-100 whitespace-pre-wrap wrap-break-words">
              {selectedNode.detailValue}
            </div>
          </div>

          {selectedNode.step && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="mb-1 text-[11px] font-medium text-slate-400">
                  Arguments
                </div>
                <pre className="max-h-48 overflow-auto rounded bg-slate-950 border border-slate-800 p-2.5 font-mono text-[11px] text-slate-200">
                  {formatPayload(selectedNode.step.arguments)}
                </pre>
              </div>
              <div>
                <div className="mb-1 text-[11px] font-medium text-slate-400">
                  Model Output
                </div>
                <pre className="max-h-48 overflow-auto rounded bg-slate-950 border border-slate-800 p-2.5 font-mono text-[11px] text-emerald-200/90">
                  {formatPayload(selectedNode.step.model_output)}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
