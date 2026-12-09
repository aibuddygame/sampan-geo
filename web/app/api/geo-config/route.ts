import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/src/server/util/mongo";

import {
  AiEngineId,
  BrandFactBaseline,
  CompetitorTarget,
  MAX_MONITORED_PROMPTS,
  MonitoredPrompt,
  PromptTopic,
  SiteConfig,
} from "@/src/interface/site";

const COLLECTION_NAME = "geo_site_configs";
const POC_DOC_ID = "default_poc";

const DEFAULT_ENABLED_ENGINES: AiEngineId[] = ["vx"];

const VALID_TOPICS = new Set<PromptTopic>([
  "awareness",
  "consideration",
  "comparison",
  "decision",
  "support",
]);

const VALID_ENGINES = new Set<AiEngineId>([
  "chatgpt",
  "gemini",
  "claude",
  "copilot",
  "grok",
  "vx",
]);

function createDefaultSiteConfig(): SiteConfig {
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
    enabledEngines: [...DEFAULT_ENABLED_ENGINES],
  };
}

function normalizeDomain(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return "";

  try {
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    return new URL(withProtocol).hostname.replace(/^www\./, "");
  } catch {
    return trimmed
      .replace(/^https?:\/\//i, "")
      .replace(/^www\./, "")
      .split("/")[0]
      .trim();
  }
}

function normalizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of raw) {
    if (typeof item !== "string") continue;
    const cleaned = item.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }

  return result;
}

function sanitizePrompts(raw: unknown): MonitoredPrompt[] {
  if (!Array.isArray(raw)) return [];
  const now = Date.now();

  return raw
    .slice(0, MAX_MONITORED_PROMPTS)
    .map((item, idx) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const query = typeof obj.query === "string" ? obj.query.trim() : "";
      if (!query) return null;

      const topic =
        typeof obj.topic === "string" &&
        VALID_TOPICS.has(obj.topic as PromptTopic)
          ? (obj.topic as PromptTopic)
          : undefined;

      const createdAt =
        typeof obj.createdAt === "number" && Number.isFinite(obj.createdAt)
          ? obj.createdAt
          : now + idx;

      const id =
        typeof obj.id === "string" && obj.id.trim()
          ? obj.id.trim()
          : `prm_${createdAt}_${idx}`;

      return {
        id,
        query,
        enabled: typeof obj.enabled === "boolean" ? obj.enabled : true,
        ...(topic ? { topic } : {}),
        createdAt,
      };
    })
    .filter((p): p is MonitoredPrompt => p !== null);
}

function sanitizeCompetitors(raw: unknown): CompetitorTarget[] {
  if (!Array.isArray(raw)) return [];
  const now = Date.now();

  return raw
    .map((item, idx) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const name = typeof obj.name === "string" ? obj.name.trim() : "";
      const domain = normalizeDomain(obj.domain);
      if (!name && !domain) return null;

      const aliases = normalizeStringArray(obj.aliases);

      return {
        id:
          typeof obj.id === "string" && obj.id.trim()
            ? obj.id.trim()
            : `cmp_${now}_${idx}`,
        name: name || domain,
        ...(domain ? { domain } : {}),
        ...(aliases.length > 0 ? { aliases } : {}),
      };
    })
    .filter((c): c is CompetitorTarget => c !== null);
}

function sanitizeBaseline(raw: unknown): BrandFactBaseline {
  if (!raw || typeof raw !== "object") {
    return { summary: "", keyFacts: [] };
  }
  const obj = raw as Record<string, unknown>;
  return {
    summary: typeof obj.summary === "string" ? obj.summary.trim() : "",
    keyFacts: normalizeStringArray(obj.keyFacts),
  };
}

function sanitizeEngines(raw: unknown): AiEngineId[] {
  if (!Array.isArray(raw)) return [...DEFAULT_ENABLED_ENGINES];
  const engines = Array.from(
    new Set(
      raw.filter(
        (e): e is AiEngineId =>
          typeof e === "string" && VALID_ENGINES.has(e as AiEngineId),
      ),
    ),
  );
  return engines.length > 0 ? engines : [...DEFAULT_ENABLED_ENGINES];
}

function buildSiteConfig(payload: unknown, existing?: SiteConfig): SiteConfig {
  const body =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};

  const domain =
    body.domain !== undefined
      ? normalizeDomain(body.domain)
      : (existing?.domain ?? "");

  const brandName =
    typeof body.brandName === "string"
      ? body.brandName.trim()
      : (existing?.brandName ?? "");

  const brandAliases =
    body.brandAliases !== undefined
      ? normalizeStringArray(body.brandAliases)
      : (existing?.brandAliases ?? []);

  const prompts =
    body.prompts !== undefined
      ? sanitizePrompts(body.prompts)
      : (existing?.prompts ?? []);

  const competitors =
    body.competitors !== undefined
      ? sanitizeCompetitors(body.competitors)
      : (existing?.competitors ?? []);

  const baseline =
    body.baseline !== undefined
      ? sanitizeBaseline(body.baseline)
      : (existing?.baseline ?? { summary: "", keyFacts: [] });

  const enabledEngines =
    body.enabledEngines !== undefined
      ? sanitizeEngines(body.enabledEngines)
      : (existing?.enabledEngines ?? [...DEFAULT_ENABLED_ENGINES]);

  return {
    updatedAt: Date.now(),
    domain,
    brandName,
    brandAliases,
    prompts,
    competitors,
    baseline,
    enabledEngines,
  };
}

export async function GET() {
  try {
    const db = await getDb();
    const collection = db.collection(COLLECTION_NAME);
    const doc = await collection.findOne({
      _id: POC_DOC_ID as unknown as import("mongodb").ObjectId,
    });

    if (!doc) {
      return NextResponse.json({
        success: true,
        config: createDefaultSiteConfig(),
        isDefault: true,
      });
    }

    const { _id, ...configData } = doc as Record<string, unknown>;
    void _id;

    return NextResponse.json({
      success: true,
      config: configData as unknown as SiteConfig,
      isDefault: false,
    });
  } catch (error) {
    console.error("GET /api/geo-config error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to load site configuration.",
      },
      { status: 500 },
    );
  }
}

async function saveConfig(req: NextRequest) {
  try {
    const body = await req.json();

    const db = await getDb();
    const collection = db.collection(COLLECTION_NAME);
    const existingDoc = await collection.findOne({
      _id: POC_DOC_ID as unknown as import("mongodb").ObjectId,
    });

    const existingConfig = existingDoc
      ? (({ _id, ...rest }) => {
          void _id;
          return rest as unknown as SiteConfig;
        })(existingDoc as Record<string, unknown>)
      : undefined;

    const config = buildSiteConfig(body, existingConfig);

    if (!config.domain) {
      return NextResponse.json(
        {
          success: false,
          error: "A valid website domain or URL is required.",
        },
        { status: 400 },
      );
    }

    await collection.updateOne(
      { _id: POC_DOC_ID as unknown as import("mongodb").ObjectId },
      {
        $set: {
          ...config,
          _id: POC_DOC_ID,
        },
      },
      { upsert: true },
    );

    return NextResponse.json({
      success: true,
      config,
    });
  } catch (error) {
    console.error("SAVE /api/geo-config error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to save site configuration.",
      },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  return saveConfig(req);
}

export async function POST(req: NextRequest) {
  return saveConfig(req);
}
