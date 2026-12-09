import { NextRequest, NextResponse } from "next/server";
import { ObjectId, type Document } from "mongodb";
import { getDb } from "@/src/server/util/mongo";
import type {
  AccuracyJudgment,
  CompetitorItem,
  PromptEngineOutcome,
  ScanRecord,
  SentimentJudgment,
} from "@/src/interface/result"; // adjust path if your TS outcome types live elsewhere
import { AiEngineId, PromptTopic } from "@/src/interface/site";

const SCANS_COLLECTION = "scans";
const OUTCOMES_COLLECTION = "scan_outcomes";
const RUNS_COLLECTION = "runs";
const STEPS_COLLECTION = "steps";

const VALID_ENGINES = new Set<AiEngineId>([
  "chatgpt",
  "gemini",
  "claude",
  "copilot",
  "grok",
  "vx",
]);

export interface RunDocument {
  id: string;
  target_url?: string | null;
  target_domain?: string | null;
  question: string;
  model: string;
  status: "running" | "completed" | "failed" | string;
  final_answer?: string | null;
  step_count: number;
  error?: string | null;
  created_at: string | number | Date;
  completed_at?: string | number | Date | null;
  scan_id?: string;
  prompt_id?: string;
  engine?: AiEngineId | string;
}

export interface RunStepDocument {
  id: string;
  run_id: string;
  seq: number;
  tool_call_id: string;
  tool_name: string;
  arguments: Record<string, unknown>;
  model_output: string;
  telemetry: Record<string, unknown>;
  created_at: string | number | Date;
}

function parseEpochMs(raw: string | null): number | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();

  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    return Number.isSafeInteger(num) ? num : null;
  }

  const parsed = Date.parse(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

function serializeRun(doc: Document): RunDocument {
  const { _id, ...rest } = doc as Record<string, unknown>;
  return {
    ...(rest as Omit<RunDocument, "id">),
    id: String(_id),
    step_count: typeof rest.step_count === "number" ? rest.step_count : 0,
  };
}

function serializeStep(doc: Document): RunStepDocument {
  const { _id, ...rest } = doc as Record<string, unknown>;
  return {
    ...(rest as Omit<RunStepDocument, "id">),
    id: String(_id),
    seq: typeof rest.seq === "number" ? rest.seq : 0,
  };
}

function serializeOutcome(doc: Document): PromptEngineOutcome {
  const { _id, ...rest } = doc as Record<string, unknown>;
  void _id;

  return {
    scan_id: String(rest.scan_id ?? ""),
    run_id: String(rest.run_id ?? ""),
    engine: rest.engine as AiEngineId,
    prompt_id: String(rest.prompt_id ?? ""),
    query: String(rest.query ?? ""),
    topic: (rest.topic as PromptTopic | null | undefined) ?? undefined,
    mentioned: Boolean(rest.mentioned),
    cited: Boolean(rest.cited),
    cited_urls: Array.isArray(rest.cited_urls)
      ? rest.cited_urls.filter((u): u is string => typeof u === "string")
      : [],
    rank_position:
      typeof rest.rank_position === "number" ? rest.rank_position : null,
    raw_excerpt: String(rest.raw_excerpt ?? ""),
    accuracy: (rest.accuracy as AccuracyJudgment) ?? {
      status: "unverified",
      explanation: "",
      discrepancies: [],
    },
    sentiment: (rest.sentiment as SentimentJudgment) ?? {
      label: "neutral",
      explanation: "",
    },
    competitors: Array.isArray(rest.competitors)
      ? (rest.competitors as CompetitorItem[])
      : [],
  };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const runIdParam = searchParams.get("runId")?.trim() || null;

    const db = await getDb();

    // 1. Fetch details for a specific run (and its steps + matching outcome)
    if (runIdParam) {
      if (!ObjectId.isValid(runIdParam)) {
        return NextResponse.json(
          { success: false, error: "Invalid runId format." },
          { status: 400 },
        );
      }

      const runDoc = await db
        .collection(RUNS_COLLECTION)
        .findOne({ _id: new ObjectId(runIdParam) });

      if (!runDoc) {
        return NextResponse.json(
          { success: false, error: "Run not found." },
          { status: 404 },
        );
      }

      const stepDocs = await db
        .collection(STEPS_COLLECTION)
        .find({ run_id: runIdParam })
        .sort({ seq: 1 })
        .toArray();

      const outcomeDoc = await db
        .collection(OUTCOMES_COLLECTION)
        .findOne({ run_id: runIdParam });

      return NextResponse.json({
        success: true,
        run: serializeRun(runDoc),
        steps: stepDocs.map(serializeStep),
        outcome: outcomeDoc ? serializeOutcome(outcomeDoc) : null,
      });
    }

    // 2. Fetch runs, related steps & scan_outcomes within an optional date range
    const fromRaw = searchParams.get("from");
    const toRaw = searchParams.get("to");
    const fromMs = parseEpochMs(fromRaw);
    const toMs = parseEpochMs(toRaw);

    if (fromRaw && fromMs === null) {
      return NextResponse.json(
        { success: false, error: "Invalid 'from' date or timestamp." },
        { status: 400 },
      );
    }
    if (toRaw && toMs === null) {
      return NextResponse.json(
        { success: false, error: "Invalid 'to' date or timestamp." },
        { status: 400 },
      );
    }
    if (fromMs !== null && toMs !== null && fromMs > toMs) {
      return NextResponse.json(
        {
          success: false,
          error: "'from' must be earlier than or equal to 'to'.",
        },
        { status: 400 },
      );
    }

    const engineParam = searchParams.get("engine")?.trim() || null;
    const promptIdParam = searchParams.get("promptId")?.trim() || null;
    const limitParam = Number(searchParams.get("limit") || "100");
    const limit =
      Number.isFinite(limitParam) && limitParam > 0
        ? Math.min(limitParam, 500)
        : 100;

    const scanFilter: Record<string, unknown> = {};
    if (fromMs !== null || toMs !== null) {
      const scannedAtRange: Record<string, number> = {};
      if (fromMs !== null) scannedAtRange.$gte = fromMs;
      if (toMs !== null) scannedAtRange.$lte = toMs;
      scanFilter.scanned_at = scannedAtRange;
    }

    const scanDocs = await db
      .collection(SCANS_COLLECTION)
      .find(scanFilter)
      .sort({ scanned_at: -1 })
      .limit(limit)
      .toArray();

    const scans: ScanRecord[] = scanDocs.map((doc) => {
      const obj = doc as Record<string, unknown>;
      return {
        id: String(obj.id ?? obj._id ?? ""),
        scanned_at: Number(obj.scanned_at ?? 0),
      };
    });

    const scanIds = scans.map((s) => s.id).filter(Boolean);

    const outcomeFilter: Record<string, unknown> = {};
    if (fromMs !== null || toMs !== null) {
      outcomeFilter.scan_id = { $in: scanIds };
    }
    if (engineParam && VALID_ENGINES.has(engineParam as AiEngineId)) {
      outcomeFilter.engine = engineParam;
    }
    if (promptIdParam) {
      outcomeFilter.prompt_id = promptIdParam;
    }

    const outcomeDocs =
      fromMs !== null || toMs !== null
        ? scanIds.length > 0
          ? await db
              .collection(OUTCOMES_COLLECTION)
              .find(outcomeFilter)
              .toArray()
          : []
        : await db
            .collection(OUTCOMES_COLLECTION)
            .find(outcomeFilter)
            .limit(limit * 20)
            .toArray();

    const outcomes = outcomeDocs.map(serializeOutcome);

    // Fetch associated runs (by scan_id if scans matched, or by created_at range)
    const runFilter: Record<string, unknown> = {};
    if (scanIds.length > 0) {
      runFilter.scan_id = { $in: scanIds };
    } else if (fromMs !== null || toMs !== null) {
      const createdAtRange: Record<string, Date> = {};
      if (fromMs !== null) createdAtRange.$gte = new Date(fromMs);
      if (toMs !== null) createdAtRange.$lte = new Date(toMs);
      runFilter.created_at = createdAtRange;
    }
    if (engineParam && VALID_ENGINES.has(engineParam as AiEngineId)) {
      runFilter.engine = engineParam;
    }
    if (promptIdParam) {
      runFilter.prompt_id = promptIdParam;
    }

    const runDocs =
      (fromMs !== null || toMs !== null) &&
      scanIds.length === 0 &&
      !runFilter.created_at
        ? []
        : await db
            .collection(RUNS_COLLECTION)
            .find(runFilter)
            .sort({ created_at: -1 })
            .limit(limit * 20)
            .toArray();

    const runs = runDocs.map(serializeRun);
    const runIds = runs.map((r) => r.id).filter(Boolean);

    const stepDocs =
      runIds.length > 0
        ? await db
            .collection(STEPS_COLLECTION)
            .find({ run_id: { $in: runIds } })
            .sort({ run_id: 1, seq: 1 })
            .toArray()
        : [];

    const steps = stepDocs.map(serializeStep);

    return NextResponse.json({
      success: true,
      range: {
        from: fromMs,
        to: toMs,
      },
      scans,
      runs,
      steps,
      outcomes,
      counts: {
        scans: scans.length,
        runs: runs.length,
        steps: steps.length,
        outcomes: outcomes.length,
      },
    });
  } catch (error) {
    console.error("GET /api/geo-runs error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to load run and scan outcome data.",
      },
      { status: 500 },
    );
  }
}
