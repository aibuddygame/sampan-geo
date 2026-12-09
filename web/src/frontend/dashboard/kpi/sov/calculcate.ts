import type { AiEngineId, PromptTopic } from "@/src/interface/site";
import type { PromptEngineOutcome, ScanRecord } from "@/src/interface/result";
import type { StatsSummary } from "@/src/hook/stats";

export interface CompetitorOccurrence {
  scan_id: string;
  run_id: string;
  prompt_id: string;
  query: string;
  topic?: PromptTopic | null;
  engine: AiEngineId;
  scanned_at: number | null; // Epoch ms from matching ScanRecord if available
  targetMentioned: boolean;
  targetCited: boolean;
  coMentioned: boolean; // Both competitor and target brand mentioned in this outcome
  coCited: boolean; // Competitor mentioned and target domain cited in this outcome
  cited_urls: string[];
}

export interface CompetitorSovRow {
  key: string;
  name: string;
  competitor_id?: string | null;
  domain?: string | null;
  mentions: number;
  shareOfMentions: number; // 0 to 1 (relative to target + all extracted competitors)
  coMentionCount: number; // How many times co-mentioned with target brand
  coCitationCount: number; // How many times present when target domain was cited
  coMentionRate: number; // 0 to 1 (coMentionCount / mentions)
  lastSeenAt: number | null; // Latest scanned_at timestamp (epoch ms)
  engines: AiEngineId[];
  occurrences: CompetitorOccurrence[]; // Full drill-down records for UI inspection
}

export interface ShareOfVoiceResult {
  targetBrand: {
    mentions: number;
    citations: number;
    shareOfMentions: number;
  };
  competitors: CompetitorSovRow[];
  totalCompetitorMentions: number;
  coMentionOutcomes: number;
  coCitationOutcomes: number;
}

export function computeShareOfVoice(
  outcomes: PromptEngineOutcome[],
  summary: StatsSummary,
  scans: ScanRecord[] = [],
): ShareOfVoiceResult {
  const scanTimestampById = new Map<string, number>();
  for (const s of scans) {
    if (
      s.id &&
      typeof s.scanned_at === "number" &&
      Number.isFinite(s.scanned_at)
    ) {
      scanTimestampById.set(s.id, s.scanned_at);
    }
  }

  const byKey = new Map<
    string,
    Omit<CompetitorSovRow, "shareOfMentions" | "coMentionRate" | "engines"> & {
      enginesSet: Set<AiEngineId>;
    }
  >();

  let totalCompetitorMentions = 0;
  let coMentionOutcomes = 0;
  let coCitationOutcomes = 0;

  for (const o of outcomes) {
    const comps = Array.isArray(o.competitors) ? o.competitors : [];
    const uniqueInOutcome = new Map<string, (typeof comps)[number]>();

    for (const c of comps) {
      const cleanName = (c.name || c.domain || "").trim();
      if (!cleanName) continue;
      const key = (
        c.competitor_id ||
        `${cleanName.toLowerCase()}|${(c.domain || "").toLowerCase()}`
      ).trim();
      if (!uniqueInOutcome.has(key)) {
        uniqueInOutcome.set(key, { ...c, name: cleanName });
      }
    }

    if (uniqueInOutcome.size > 0) {
      if (o.mentioned) coMentionOutcomes += 1;
      if (o.cited) coCitationOutcomes += 1;
    }

    const scannedAt = scanTimestampById.get(o.scan_id) ?? null;
    const coMentioned = Boolean(o.mentioned);
    const coCited = Boolean(o.cited);

    for (const [key, c] of uniqueInOutcome.entries()) {
      totalCompetitorMentions += 1;

      const occurrence: CompetitorOccurrence = {
        scan_id: o.scan_id,
        run_id: o.run_id,
        prompt_id: o.prompt_id,
        query: o.query,
        topic: o.topic ?? null,
        engine: o.engine,
        scanned_at: scannedAt,
        targetMentioned: coMentioned,
        targetCited: coCited,
        coMentioned,
        coCited,
        cited_urls: Array.isArray(o.cited_urls) ? o.cited_urls : [],
      };

      const existing = byKey.get(key);
      if (!existing) {
        const enginesSet = new Set<AiEngineId>();
        if (o.engine) enginesSet.add(o.engine);

        byKey.set(key, {
          key,
          name: c.name,
          competitor_id: c.competitor_id ?? null,
          domain: c.domain ?? null,
          mentions: 1,
          coMentionCount: coMentioned ? 1 : 0,
          coCitationCount: coCited ? 1 : 0,
          lastSeenAt: scannedAt,
          enginesSet,
          occurrences: [occurrence],
        });
      } else {
        existing.mentions += 1;
        if (coMentioned) existing.coMentionCount += 1;
        if (coCited) existing.coCitationCount += 1;
        if (o.engine) existing.enginesSet.add(o.engine);
        if (
          scannedAt !== null &&
          (existing.lastSeenAt === null || scannedAt > existing.lastSeenAt)
        ) {
          existing.lastSeenAt = scannedAt;
        }
        existing.occurrences.push(occurrence);
      }
    }
  }

  const combinedMentions = summary.mentionCount + totalCompetitorMentions;

  const competitors: CompetitorSovRow[] = Array.from(byKey.values())
    .map(({ enginesSet, ...row }) => {
      const sortedOccurrences = [...row.occurrences].sort(
        (a, b) => (b.scanned_at ?? 0) - (a.scanned_at ?? 0),
      );

      return {
        ...row,
        shareOfMentions:
          combinedMentions > 0 ? row.mentions / combinedMentions : 0,
        coMentionRate: row.mentions > 0 ? row.coMentionCount / row.mentions : 0,
        engines: Array.from(enginesSet),
        occurrences: sortedOccurrences,
      };
    })
    .sort((a, b) => b.mentions - a.mentions);

  return {
    targetBrand: {
      mentions: summary.mentionCount,
      citations: summary.citationCount,
      shareOfMentions:
        combinedMentions > 0 ? summary.mentionCount / combinedMentions : 0,
    },
    competitors,
    totalCompetitorMentions,
    coMentionOutcomes,
    coCitationOutcomes,
  };
}
