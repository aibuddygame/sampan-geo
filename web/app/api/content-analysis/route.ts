import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";
import type {
  ContentAnalysisReport,
  ExpectedContentItem,
  ExtractedPageSnapshot,
  MethodLlmEvaluation,
  ReaderMethodId,
} from "@/interface/content";

export const maxDuration = 120;

const VLLM_BASE_URL = (
  process.env.VLLM_BASE_URL || "http://localhost:33366/v1"
).replace(/\/+$/, "");
const VLLM_MODEL = process.env.VLLM_MODEL || "cyankiwi/Qwen3.5-9B-AWQ-4bit";

const DEFAULT_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (compatible; ContentVisibilityChecker/1.0; +https://example.local/bot)",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

function truncateForPrompt(text: string, maxChars = 12000): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n\n[Truncated at ${maxChars} characters]`;
}

function cleanLlmJson(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```(?:json)?\s*|\s*```$/gi, "")
    .trim();
}

function buildBlockedOrEmptyEvaluation(
  snapshot: ExtractedPageSnapshot,
  reason: string,
): MethodLlmEvaluation {
  const statusHint =
    snapshot.statusCode !== undefined ? ` (HTTP ${snapshot.statusCode})` : "";

  const statusSpecificFixes =
    snapshot.statusCode === 200
      ? [
          "The server returned HTTP 200 but no readable text was extracted—check whether content is rendered client-side via JavaScript, inside an empty shell/SPA, or hidden behind a JS challenge.",
          "Compare this result against the After Scripts Load (JS-rendered) snapshot to see if content appears after script execution.",
        ]
      : snapshot.statusCode === 401 || snapshot.statusCode === 403
        ? [
            `The server returned HTTP ${snapshot.statusCode}—check WAF/CDN rules, bot protection, User-Agent filtering, or authentication/IP restrictions blocking requests.`,
          ]
        : snapshot.statusCode === 429
          ? [
              "The server returned HTTP 429 (Too Many Requests)—add rate limiting or retry/backoff handling so requests aren't throttled.",
            ]
          : snapshot.statusCode !== undefined && snapshot.statusCode >= 500
            ? [
                `The server returned HTTP ${snapshot.statusCode}—check origin server health, timeouts, or upstream errors on the target URL.`,
              ]
            : [
                "Verify the target URL is publicly reachable and does not block automated requests, headless browsers, or your server IP/User-Agent.",
              ];

  return {
    method: snapshot.method as ReaderMethodId,
    methodLabel: snapshot.methodLabel,
    redFlag: true,
    summary: `Red flag: ${snapshot.methodLabel} returned no usable readable content${statusHint} — ${reason}.`,
    itemResults: [],
    differencesFromExpected: [
      `No readable content extracted via ${snapshot.methodLabel}${statusHint} (${reason}).`,
    ],
    suggestedFixes: statusSpecificFixes,
  };
}

async function fetchStaticHtml(url: string): Promise<{
  ok: boolean;
  statusCode?: number;
  html?: string;
  error?: string;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      headers: DEFAULT_HEADERS,
      redirect: "follow",
      signal: controller.signal,
    });
    const html = await res.text();
    return {
      ok: res.ok,
      statusCode: res.status,
      html,
      error: res.ok ? undefined : `HTTP ${res.status} ${res.statusText}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to fetch static HTML",
    };
  } finally {
    clearTimeout(timeout);
  }
}

function extractWithCheerio(html: string): {
  title: string;
  allText: string;
  mainText: string;
} {
  const $ = cheerio.load(html);
  const title = normalizeWhitespace($("title").first().text() || "");

  const fullClone = $.root().clone();
  fullClone.find("script, style, noscript, template, svg").remove();
  const allText = normalizeWhitespace(fullClone.text());

  const mainClone = $.root().clone();
  mainClone
    .find(
      "script, style, noscript, template, svg, nav, header, footer, aside, [role='navigation'], [role='banner'], [role='contentinfo']",
    )
    .remove();
  const mainContainer = mainClone.find("main, article, [role='main']").first();
  const rawMain =
    mainContainer.length > 0 ? mainContainer.text() : mainClone.text();
  const mainText = normalizeWhitespace(rawMain);

  return { title, allText, mainText };
}

async function fetchJsRenderedDom(url: string): Promise<{
  ok: boolean;
  statusCode?: number;
  title?: string;
  renderedText?: string;
  error?: string;
}> {
  try {
    const playwrightModule = await import("playwright");
    const browser = await playwrightModule.chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({
        userAgent: DEFAULT_HEADERS["User-Agent"],
      });
      await page.setDefaultTimeout(20000);
      const response = await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForTimeout(1000);

      const statusCode = response?.status();
      const title = normalizeWhitespace(await page.title());
      const renderedText = normalizeWhitespace(
        await page.evaluate(() => document.body?.innerText || ""),
      );

      return {
        ok: response ? response.ok() : true,
        statusCode,
        title,
        renderedText,
        error:
          response && !response.ok()
            ? `HTTP ${response.status()} ${response.statusText()}`
            : undefined,
      };
    } finally {
      await browser.close();
    }
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `JS renderer unavailable or failed: ${err.message}`
          : "JS renderer failed",
    };
  }
}

async function callLocalVllm(
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch(`${VLLM_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: VLLM_MODEL,
        messages,
        temperature: 0.1,
        response_format: { type: "json_object" },
        chat_template_kwargs: {
          enable_thinking: false,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`vLLM error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    return (data?.choices?.[0]?.message?.content as string) || "{}";
  } finally {
    clearTimeout(timeout);
  }
}

async function evaluateSingleSnapshotWithLlm(params: {
  url: string;
  snapshot: ExtractedPageSnapshot;
  expectedItems: ExpectedContentItem[];
  expectedContent: string;
}): Promise<MethodLlmEvaluation> {
  const { url, snapshot, expectedItems, expectedContent } = params;

  const formattedItems = expectedItems
    .filter(
      (i) =>
        i.expectedText.trim().length > 0 ||
        (i.label && i.label.trim().length > 0),
    )
    .map((item, idx) => ({
      itemId: item.id,
      label: item.label?.trim() || `Point ${idx + 1}`,
      expectedText: item.expectedText.trim(),
      required: item.required ?? true,
    }));

  const statusCodeText =
    snapshot.statusCode !== undefined
      ? String(snapshot.statusCode)
      : "(unknown)";

  const systemPrompt = [
    "You are a web visibility and semantic content-conveyance checker.",
    "You are evaluating ONE extraction method at a time for a single webpage.",
    "Your goal is to judge whether the core MEANING, claim, or message of each expected item and the expected content specification is conveyed in the extracted page snippet/text—NOT whether the exact wording, phrasing, or filler words match verbatim.",
    "Grading rules for meaning conveyance:",
    "- 'found': The core meaning, fact, or claim is clearly conveyed in the extracted text, even if phrased differently, paraphrased, or summarized.",
    "- 'partial': Only part of the core meaning or key detail is conveyed (for example, the topic or tier is mentioned, but a key figure, condition, or claim is missing or ambiguous).",
    "- 'missing': The core meaning or claim is not conveyed at all, is contradicted, or was omitted from this extraction method.",
    "Do NOT penalize minor wording differences, synonyms, rephrasing, or missing filler words when the underlying message comes across clearly.",
    "Use the provided HTTP Status Code and Extracted Character Count when diagnosing visibility issues or writing 'suggestedFixes' (for example: HTTP 200 with very little/no text suggests client-side rendering, an empty shell, or soft block; HTTP 401/403/429 suggests auth, WAF, or rate limiting; HTTP 5xx suggests server error).",
    "Respond strictly as valid JSON matching this schema:",
    JSON.stringify(
      {
        summary: "string",
        itemResults: [
          {
            itemId: "string",
            label: "string",
            status: "found | partial | missing",
            evidence:
              "short quote or observation showing how the meaning appears or is absent",
            note: "brief explanation of whether the message/meaning is conveyed",
          },
        ],
        differencesFromExpected: ["string"],
        suggestedFixes: ["string"],
      },
      null,
      2,
    ),
  ].join("\n");

  const userPrompt = [
    `Target URL: ${url}`,
    `Extraction Method: ${snapshot.methodLabel} (${snapshot.method})`,
    `HTTP Status Code: ${statusCodeText}`,
    `Page Title: ${snapshot.title || "(none)"}`,
    `Extracted Character Count: ${snapshot.textLength}`,
    "",
    "Expected Messages / Checklist Items (check if the meaning is conveyed):",
    JSON.stringify(formattedItems, null, 2),
    "",
    "Additional Expected Content / Context:",
    expectedContent.trim() || "(none provided)",
    "",
    `Extracted Page Content (${snapshot.methodLabel}):`,
    truncateForPrompt(snapshot.fullText),
  ].join("\n");

  const rawContent = await callLocalVllm([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ]);

  const cleaned = cleanLlmJson(rawContent);

  try {
    const parsed = JSON.parse(cleaned) as Partial<MethodLlmEvaluation>;
    return {
      method: snapshot.method,
      methodLabel: snapshot.methodLabel,
      redFlag: false,
      summary:
        typeof parsed.summary === "string"
          ? parsed.summary
          : "Evaluation completed.",
      itemResults: Array.isArray(parsed.itemResults) ? parsed.itemResults : [],
      differencesFromExpected: Array.isArray(parsed.differencesFromExpected)
        ? parsed.differencesFromExpected
        : [],
      suggestedFixes: Array.isArray(parsed.suggestedFixes)
        ? parsed.suggestedFixes
        : [],
    };
  } catch {
    return {
      method: snapshot.method,
      methodLabel: snapshot.methodLabel,
      redFlag: false,
      summary: cleaned.slice(0, 500) || "Evaluation completed.",
      itemResults: [],
      differencesFromExpected: [
        "Model returned non-JSON output; inspect summary for details.",
      ],
      suggestedFixes: [],
    };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const url = typeof body?.url === "string" ? body.url.trim() : "";
    const expectedContent =
      typeof body?.expectedContent === "string" ? body.expectedContent : "";
    const expectedItems: ExpectedContentItem[] = Array.isArray(
      body?.expectedItems,
    )
      ? body.expectedItems
      : [];

    if (!url) {
      return NextResponse.json(
        { error: "Webpage URL is required." },
        { status: 400 },
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        return NextResponse.json(
          { error: "Only http and https URLs are supported." },
          { status: 400 },
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid URL format." },
        { status: 400 },
      );
    }

    const snapshots: ExtractedPageSnapshot[] = [];

    // 1. Static HTTP + Cheerio (equivalent to requests + BeautifulSoup)
    const staticRes = await fetchStaticHtml(parsedUrl.toString());
    if (staticRes.ok && staticRes.html) {
      const { title, allText, mainText } = extractWithCheerio(staticRes.html);

      snapshots.push({
        method: "static_html",
        methodLabel: "Static HTML (Fetch + Cheerio)",
        ok: true,
        statusCode: staticRes.statusCode,
        title,
        textLength: allText.length,
        excerpt: allText.slice(0, 400),
        fullText: allText,
      });

      snapshots.push({
        method: "cleaned_main",
        methodLabel: "Cleaned Main Content (Boilerplate Stripped)",
        ok: true,
        statusCode: staticRes.statusCode,
        title,
        textLength: mainText.length,
        excerpt: mainText.slice(0, 400),
        fullText: mainText,
      });
    } else {
      snapshots.push({
        method: "static_html",
        methodLabel: "Static HTML (Fetch + Cheerio)",
        ok: false,
        statusCode: staticRes.statusCode,
        error: staticRes.error || "Failed to retrieve static HTML",
        textLength: 0,
        excerpt: "",
        fullText: "",
      });
    }

    // 2. JS-rendered DOM (Playwright)
    const jsRes = await fetchJsRenderedDom(parsedUrl.toString());
    if (jsRes.ok && jsRes.renderedText !== undefined) {
      snapshots.push({
        method: "js_rendered",
        methodLabel: "JS-Rendered DOM (Headless Browser)",
        ok: true,
        statusCode: jsRes.statusCode,
        title: jsRes.title,
        textLength: jsRes.renderedText.length,
        excerpt: jsRes.renderedText.slice(0, 400),
        fullText: jsRes.renderedText,
      });
    } else {
      snapshots.push({
        method: "js_rendered",
        methodLabel: "JS-Rendered DOM (Headless Browser)",
        ok: false,
        statusCode: jsRes.statusCode,
        error: jsRes.error || "Failed to render page with JS",
        textLength: 0,
        excerpt: "",
        fullText: "",
      });
    }

    // 3. Evaluate each snapshot ONE BY ONE against local LLM
    const evaluations: MethodLlmEvaluation[] = [];
    for (const snapshot of snapshots) {
      if (!snapshot.ok) {
        evaluations.push(
          buildBlockedOrEmptyEvaluation(
            snapshot,
            snapshot.error || "request failed",
          ),
        );
        continue;
      }

      if (!snapshot.fullText || snapshot.textLength === 0) {
        evaluations.push(
          buildBlockedOrEmptyEvaluation(snapshot, "no readable text extracted"),
        );
        continue;
      }

      const evaluation = await evaluateSingleSnapshotWithLlm({
        url: parsedUrl.toString(),
        snapshot,
        expectedItems,
        expectedContent,
      });
      evaluations.push(evaluation);
    }

    // 4. Cross-method comparison notes
    const crossMethodNotes: string[] = [];
    const staticSnap = snapshots.find((s) => s.method === "static_html");
    const jsSnap = snapshots.find((s) => s.method === "js_rendered");
    const mainSnap = snapshots.find((s) => s.method === "cleaned_main");

    if (staticSnap && (!staticSnap.ok || staticSnap.textLength === 0)) {
      const codeInfo =
        staticSnap.statusCode !== undefined
          ? ` (HTTP ${staticSnap.statusCode})`
          : "";
      crossMethodNotes.push(
        `Red flag: Static HTML extraction${codeInfo} returned no content—check for bot/WAF blocking, status errors, or client-only rendering.`,
      );
    }

    if (jsSnap && (!jsSnap.ok || jsSnap.textLength === 0)) {
      const codeInfo =
        jsSnap.statusCode !== undefined ? ` (HTTP ${jsSnap.statusCode})` : "";
      crossMethodNotes.push(
        `Red flag: Headless JS extraction${codeInfo} returned no content—the site may block headless browsers or require interaction/auth.`,
      );
    }

    if (staticSnap?.ok && jsSnap?.ok) {
      const diff = jsSnap.textLength - staticSnap.textLength;
      if (diff > 500) {
        crossMethodNotes.push(
          `JS-rendered text is ${diff.toLocaleString()} characters longer than static HTML—significant content may depend on client-side JavaScript.`,
        );
      } else if (diff < -500) {
        crossMethodNotes.push(
          `Static HTML contains ${Math.abs(diff).toLocaleString()} more characters than rendered innerText—some content may be hidden or collapsed after JS execution.`,
        );
      } else {
        crossMethodNotes.push(
          "Static HTML and JS-rendered text lengths are similar, indicating strong server-rendered visibility.",
        );
      }
    }

    if (staticSnap?.ok && mainSnap?.ok) {
      crossMethodNotes.push(
        `Boilerplate removal changed extracted length from ${staticSnap.textLength.toLocaleString()} to ${mainSnap.textLength.toLocaleString()} characters.`,
      );
    }

    const report: ContentAnalysisReport = {
      url: parsedUrl.toString(),
      analyzedAt: new Date().toISOString(),
      snapshots,
      evaluations,
      crossMethodNotes,
    };

    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected error during content analysis.",
      },
      { status: 500 },
    );
  }
}
