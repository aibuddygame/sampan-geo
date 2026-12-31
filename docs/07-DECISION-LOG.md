# Decision Log
Use ADR-like entries: date, decision, rationale, alternatives, status.

## D001 — 2026-10-16 — Domain and roles (accepted)
`sampan.ai` is the GEO/SEO/agent-readiness service hub. `vxreal.com` is the first controlled client test and case study. A separate independent third-party news site is not the MVP.

## D002 — 2026-10-16 — Commercial direction (accepted hypothesis)
Build a B2B service for business sites rather than a competing news aggregation publisher. Validate outcomes and willingness to pay before SaaS billing.

## D003 — 2026-10-16 — Four distinct capabilities (accepted)
SEO, GEO, LLM-retrievable knowledge, and direct agent access are separate technical outcomes with separate metrics. No promised rank/citation gains.

## D004 — 2026-10-16 — Initial path (accepted)
Start with one business URL, structured JSON with evidence, admin review, SAMPAN company page, public API. On-site client recommendations and deployment measured separately; MCP later.

## D005 — 2026-10-16 — Content rights (accepted)
Only crawl/process/publish material as authorized or permitted, always cite origin, no mass scraped mirroring. Human review before public release; do not invent services.

## D006 — 2026-10-16 — Development stack (provisional)
Next.js for public frontend, Python/FastAPI for extraction and API, PostgreSQL for deployed DB, one JSON-schema-capable LLM. Confirm exact LLM/hosting after initial cost and integration test.

## D007 — 2026-10-16 — GitHub + ChatGPT roles (accepted)
A **private** GitHub repository is the authoritative versioned project source. ChatGPT Project holds conversations and latest reference snapshot; OpenAI Codex performs code implementation. Keep `10-PROGRESS.md` and task issues current.

## D008 — 2026-10-16 — OpenAI Codex implementation (accepted)
User selected OpenAI Codex instead of the previous IDE workflow. Root AGENTS.md replaces the previous editor-specific rules. ChatGPT remains the planning/review context; GitHub remains canonical. Architecture and approved MVP scope are unchanged. Alternative: retain previous editor rules; rejected because they no longer match the selected development tool.

## D009 — 2026-10-16 — Reuse existing private repository (accepted for starter setup)
Read-only inspection confirms a private empty repository. Initialize it without deletion or history rewrite. If work appears before initialization, preserve it and integrate the documentation on a review branch. This package makes no GitHub writes.

## D010 — 2026-10-16 — Bounded private intake (accepted for P01-2)
Use a sequential private httpx service restricted to the exact VX Real HTTPS origin. Pin each connection to a validated public DNS address with the original Host and TLS name; a check followed by an ordinary hostname fetch would leave a DNS rebinding gap. No proxies, automatic redirects or retries. Failures close the run.

Require an operator permission/terms review record before requests. Use a deliberately restrictive robots subset: unavailable/redirected/malformed policies block, all applicable disallows apply, and Allow overrides are ignored. This may overblock compared with RFC 9309; missing robots is not automatically permission. Bounds and integration requirements are in [11-SAFE-INTAKE.md](11-SAFE-INTAKE.md). Alternatives: general multi-domain crawler or public fetch API; deferred because neither is needed for T001. No stack change or real-site authorization is implied.

## D011 — 2026-10-16 — Deterministic private source inventory (accepted for P01-3)
Use BeautifulSoup and bounded breadth-first internal HTML links with deterministic business-path priority. Keep one SafeIntake run, up to 10 content attempts, 100 candidates and 1,000 anchors inspected per page. Defer sitemap/XML discovery and JavaScript rendering; they are unnecessary to verify the first small inventory unit.

Store permitted raw snapshots only under ignored `private/`, addressed by SHA-256, alongside a checkpointed manifest of permission, URLs, discovery depth, request outcomes and source hashes. Retaining these private snapshots allows P01-4 to reproduce parsing without silently refetching different content. No public publication or factual approval follows from collection. The live robots content-type failure does not relax D010; real inventory acceptance remains pending. See [12-SOURCE-DISCOVERY.md](12-SOURCE-DISCOVERY.md).

## Pending decisions
- Hosting/DNS for `sampan.ai`: unverified; must inspect existing deployment before changes.
- Select initial LLM provider/model based on quality/cost, not just price.
- Confirm extraction and publication license policy for each future client domain.
- Choose exact site frontend hosting, admin authentication, cadence; defer until needed.

## D012 — 2026-10-23 — Local scoring experiment (accepted for L001)
User requested a localhost URL-scoring page. Implement a separate FastAPI HTML adapter to keep this experiment small; production Next.js architecture remains proposed. Add an explicit per-run hostname to SafeIntake, retaining VX Real defaults and all DNS pinning/origin/robots limits. One authorized page per scan; manual rescans, ephemeral tab comparisons, deterministic versioned presence rubric. No invented scores after blocked collection, no LLM, persistence, public exposure or T001 status advancement. Broader audits and measured AI visibility remain future tasks. See `13-LOCAL-SCORING-PROTOTYPE.md`.

## D013 — 2026-10-23 — Detailed weighted readiness assessment (accepted for L002)
User requested more detailed scoring and separate SEO/GEO display with Semrush as a reference. Replace equal-weight presence scoring with independent 100-point rubrics (28 SEO, 21 GEO checks), partial credit, N/A/unknown handling, category evidence, priorities and explicit weighted coverage. Withhold overall scores below 60% coverage; never invent failures or AI visibility. Critical indexing problems receive prominent notices. HTML upload is an owner-supplied content-only assessment, not a network fallback around robots; live collection policy remains unchanged. Preserve the separate localhost FastAPI adapter; no LLM, persistence or public deployment. Semrush's overview/category/issues pattern is a UX reference, not its proprietary formula or database. New rubric version 0.2 is not comparable with 0.1. See `14-WEIGHTED-READINESS-RUBRIC.md`.

## D014 — 2026-10-26 — Separate scoring compatibility and fair review semantics (accepted for L004)
User explicitly requested reducing false flags and supporting other websites. Adopt version 0.3: recognize accessible shared branding and declared aliases/business subtypes; optional structures, editorial ranges and unrecognized context become review rather than invented defects. Preserve weights, unknown disclosure, coverage gate, critical noindex and evidence limits. Existing reports remain versioned and are not re-labelled as website gains.

Use a separate AuditIntake over the IP-pinned bounded transport: authorize each run; treat robots 404/410 as no observed REP restrictions; parse supported most-specific/longest rules with Allow ties; validate the www counterpart and its own policy before content; support strictly capped gzip/deflate. Do not bypass access blocks or fetch arbitrary other hosts. Default SafeIntake/RobotsPolicy for T001 remains strict; shared hooks retain exact-host/identity defaults. No stack/dependency change, public hosting, expanded crawl or later milestone implementation. Alternative: relax the T001 policy globally; rejected because it would blur the established intake contract. Scope and tests: `15-SCORING-FAIRNESS-AND-COMPATIBILITY.md`.

## D015 — 2026-10-26 — Keyword-first editorial pilot (experimental, not a calibrated product rubric)
User requested content-derived ten-keyword suggestions with separate SEO/GEO scores, tested on VX Real. First review eight permitted live pages and prepare a private manual assessment; do not silently replace the existing technical scorer. Select supported non-brand topic candidates without claiming search demand or current service availability from project history. Score five SEO and five GEO content dimensions using provisional 0/10/20 judgments, semantic equivalents and evidence; a focused section may satisfy focus without requiring another page. Supporting links establish traceability, not independent truth. Report assessment scope and missing external measurements. No ranking/citation probability, automatic general-site keyword engine or empirical calibration is implied. Candidate review and calibration should precede implementation; private report is under ignored `private/reports/vxreal-keyword-pilot-2026-10-26/`.

## D016 — 2026-10-26 — Short-topic local implementation (accepted for L006 experiment)
User explicitly requested implementing short topics and testing VX Real. Add versioned `topic-signals-0.1`, an English AI catalog with evidence-gated matching and exposed deterministic component scores. Do not ship the L005 manually assigned values as automated results. Show only supported catalog topics; retain query phrases with connecting words and mark volume/competition/visibility unmeasured. Keep topic content scores separate from the unchanged technical rubric. Optional eight-page/depth-two sampling uses one bounded AuditIntake, stops on linked failures and displays partial scope; saved HTML stays offline. No new dependency, LLM, paid API, external-site changes, publication or general-industry extraction claim. See `16-TOPIC-READINESS-TRIAL.md` for exact heuristic limits and acceptance.

## D017 — 2026-10-26 — Derive keyword candidates from each site (accepted correction for L007)
User clarified that a fixed eight-topic AI catalog does not meet the intended website-first workflow. Replace it with bounded English phrase mining from the actual page sample: weight titles/headings/descriptions/body, prioritize complete short heading phrases, filter linguistic boilerplate, company/client names and overlapping variants, then assess at most ten supported candidates. Remove the AI context requirement and AI-specific link-selection vocabulary. Preserve safety budgets, evidence and separate content/technical scores. Explicitly report demand as unmeasured/null; site relevance is not evidence of popularity or ranking opportunity. No default AI labels, synthesized demand figures, paid data provider or LLM dependency. A keyword-demand provider/export remains a separate next task. See `17-SITE-DERIVED-KEYWORDS.md`.

## D018 — 2026-10-26 — Kimi-assisted keyword selection (accepted for L008)
User explicitly supplied a Kimi key and requested integration/live VX Real testing. Use a single cost-bounded server-side Kimi K2.6 non-thinking JSON call for keyword suggestions; existing deterministic code calculates scores. Validate each suggestion and match quotations to the supplied public excerpts before resolving their original URL/hash. Short quotations locate their small semantic section, so nearby relevant delivery detail contributes without borrowing unrelated sections. Keep rationale/semantic relevance as drafts needing review; no volume/ranking/citation claims. Explicit live-mode opt-in, static provider endpoint, no redirects/tools/automatic retries, bounded excerpts/output/time/calls and in-memory cache/usage records. Saved HTML stays offline. Key remains server-side and was configured only in process memory for this session. Failures use visibly labelled local fallback. No stack/dependency or publication change. USD cost remains unknown without configured verified prices; record actual tokens and attempts. See `18-KIMI-KEYWORD-ANALYSIS.md`.

## D019 — 2026-10-26 — Requested Kimi K3.1 Pro migration (accepted for L009)
User explicitly requested `kimi-k3.1-pro` and supplied its official API example. Keep the existing HTTP Chat Completions integration; default config/adapter to this exact model. Use K3 `reasoning_effort=low` and `max_completion_tokens=4096`, omit K2-only thinking and sampling overrides, and record reasoning-token counts without persisting model reasoning. Keep an explicit K2.6 compatibility branch but never silently downgrade. Existing site/input/response/time/ten-call limits, provenance checks and deterministic scoring remain; the completion allowance is increased from K2's 2,400 to include K3 reasoning. No SDK/dependency change, quality superiority claim or public deployment. Source: official Kimi model-family parameter reference; live verification recorded in progress.

## D020 — 2026-10-26 — Source-backed semantic readiness (accepted for L010)
User requested meaning-aware SEO/GEO scoring and a new VX Real test. Extend the existing single Kimi structured call with server-assigned typed segment IDs and equivalent/related annotations; server code validates references and calculates bounded component points. Equivalent wording can earn full alignment credit, related wording partial credit; reject explicit negative service evidence and forged source types/IDs. Keep quotations, intent, source hashes and human review visible. Compare against a phrase-only baseline on the same content/keywords and label the difference as a methodology change. The model supplies semantic judgments, not numeric scores or verified business truth. No embeddings/dependency or extra model call.

Allow at most 6,144 K3.1 completion tokens and a 90-second provider deadline for the richer output, retaining input/response/call/cache and crawler bounds. The first live attempt failed and displayed local fallback; extend the deadline and expose only safe exception class diagnostics, never provider error bodies/secrets. No automatic retry. Demand, actual rankings/citations, technical page checks and T001 inventory status remain separate. See `19-SEMANTIC-READINESS-SCORING.md`.

Three non-streaming live attempts returned fallback (the latter two exposed RemoteProtocolError). Use the documented K3.1 SSE transport to avoid long silent generation connections; discard reasoning deltas, require completed stream, retain 128 KB final JSON/frame bounds, add a 2 MB decoded-stream ceiling, preserve usage and the total provider deadline. This changes transport, not the selected model or number of completions. Tests cover stream truncation, usage, discarded reasoning and byte bounds.

## D021 — 2026-10-26 — Nine-keyword grid and verified credit (accepted for L011)
User requested nine keyword cards, a 0–10 scale and a more detailed audit that does not misleadingly imply perfect search performance. Cap both keyword selection paths at nine, rescale keyword/component/baseline exports together and use responsive three-column desktop layout. Replace technical observed-subset percentage with verified credit divided by all applicable weight, plus unresolved credit, confirmed gaps, coverage and possible ceiling. Unknown stays unresolved rather than a false failure; N/A is excluded; no evaluated evidence gives no score. A fully verified passing category may still score ten. The old coverage gate is superseded by explicit partial-credit semantics, not quietly removed from the old rubric.

Version `verified-page-0.4` extends 49 checks to 55: four sampled-page distinctness checks and two visible/structured identity checks using already fetched pages, with cautious review of aliases/paraphrases. Preserve collection and provider budgets; do not fabricate score reductions, search positions or demand. Add an explicitly unmeasured visibility section with concrete measurement steps. This is a methodology/unit change, not measured website improvement or deterioration. See `20-VERIFIED-READINESS-SCALE.md`.

## D022 — 2026-10-26 — Isolated rendering and source-body scoring (accepted for L012)
User approved the Enreal diagnosis fixes and requested Enreal/VX Real live retests. Add optional Playwright/Chromium (1.64+) only for shell-like primary pages, preserving strict T001 intake and the base stack. Preload at most twelve same-host static JS/CSS resources through the existing robots/DNS-pinned bounded audit intake; execute in a non-persistent offline browser with allowlisted fulfilled responses, blocked service workers/WebSockets/connects/forms and a credential-free child environment. No general browser network, account/session or arbitrary interactive crawler. One explicitly bounded offline content-navigation button can reveal an introductory gate; record its label/location and reject a robots-disallowed resulting path. Preserve raw audit and add a distinct rendered DOM audit with separate hashes/acquisition mode; no claim that search crawlers perform that click.

Pair representative service headings/descriptions across the page, recognise button/div card context, retain meaningful business terms in keyword filters, and prioritise specific service sections over generic hero labels. Titles/headings are not substantive body blocks; remove quote-as-body fallback, accept meaningful short descriptions and bound content focus to 100%. Metadata-only failed capture skips the paid model and shows no fabricated keyword scores. Keep nine-card/ten-point limits and one bounded model call; version topic/prompt/cache rules. Fresh Enreal assets currently expose different consulting content from the earlier user-browser workforce snapshot; do not reuse the older snapshot as fresh live evidence. See `21-RENDERING-AND-SECTION-EXTRACTION.md`.

L012 live timeouts showed the previous 90-second provider deadline was insufficient for these completions. Allow up to 180 seconds per completion, without changing 6,144 output tokens, 24 KB input, ten attempts/process, cache or no-auto-retry rules. Record byte/character/finish counters only, never reasoning text, to diagnose slow completions. The UI discloses up to three minutes. Both final K3.1 analyses succeeded; early failed/interrupted usage remains unknown and may be billable.

## D023 — Repeatable improvement procedure and optional measurement (2026-10-26)
User requested review and reusable procedures. Adopt docs23 as the operator process and docs22 as the evidence-backed VX Real backlog. Website/content improvements may proceed without Search Console; dated exports/connections and AI tests are optional outcome evidence, mandatory only for claims that depend on them. Correct earlier planning language that made a baseline a prerequisite to all optimization. Keep one reviewed business revision with regional variants, source-bound claims and separate publication approval. Current keyword heuristics need R01/R02 calibration and R03 language support before broader accuracy/locale claims. No automatic CMS publication, new infrastructure or scoring change is implied by this documentation decision.

## D024 — Traditional Chinese/mixed source support (2026-10-26, L017)
User prioritized Traditional Chinese and mixed English and authorized MPLIFIER testing. Use dependency-free Han-aware approximate length/phrase helpers, complete observed heading candidates and source-language Kimi labels with single-segment quotations. Adapt excerpt character budgets to the existing actual UTF-8 byte ceiling. Do not invent Chinese segmentation, demand or script equivalence. Percent-encode Unicode paths/query only in the audit profile before existing strict safety checks; retain ASCII authority and unchanged strict T001 normalization. Version topic/prompt/rubric semantics; keep weights and unknown handling. UI reports stay English. MPLIFIER's markup robots response blocks live content collection; no override or fabricated score. Local fixtures and mock-provider tests establish implementation behavior, not live Chinese semantic quality or commercial calibration. See docs24.

## D025 — VX Real accepted-enquiry conversion trigger (2026-10-28, L018)
User supplied Google Ads conversion snippet and requested editing the latest Downloads upload folder. The only lead form is on solutions.html; insert the exact helper immediately after its existing base Google tag, and invoke it without a redirect after the existing same-origin /api/contact HTTP/JSON success check. Avoid raw submit-click tracking because invalid/failed requests would inflate this lead-form conversion. Keep tracker errors isolated from the accepted enquiry UI and add no personal fields to the event. Preserve once-per-page base tags, form payload, layout and all other files. Local source preparation is authorized; no deployment, account configuration or live test enquiry in this unit.

## D026 — L021 source relevance and explicit page scope (2026-11-02)
User authorized fixing marksix.gold review findings and retesting locally. Retain the stack/collection limits; use bounded observed heading subjects, disclosure/entity role filters, claim-boundary negation and source-section evidence. Remove punctuation and unrelated-link scoring credit; matching link labels earn partial presence only. Unchecked link destinations remain unresolved, not a confirmed failure. Detect sparse nonempty app mounts and expose raw/rendered/subpage audits separately rather than inventing a whole-site aggregate. Retain readable raw fallback as an additional bounded local discovery capture; Kimi effective-capture behavior/call limits unchanged. Version topic/prompt/rubric rules and compare old/new on identical private raw snapshots. No demand/ranking/citation guarantee, live Kimi test, publication or T001 milestone change. Detailed acceptance/limits: docs25.

## D027 — L023 descriptive discovery terms and sourced qualifiers (2026-11-02)
User requested avoiding project names such as Carbon Intelligent and making Chinese terms such as 單式 specific, then retesting both sites. Use author role cues (project cards/detail routes, selected work records and publication panels), not a client-name blacklist. Preserve underlying case evidence and generic descriptive capabilities; do not classify ordinary product cards as projects. Source standalone two/three-Han qualifiers from repeated same-page title/heading subjects; omit unsupported ambiguity. Retain base phrase, qualifier and source provenance, preserve quotations/hashes and assign only partial alignment when composed words occur separately. Apply the role filter to model proposals and version topic/prompt/cache rules to 0.7; leave technical rubric/weights at 0.6. No demand/ranking claims, new infrastructure, paid live Kimi validation or publication. Acceptance and limits: docs26.

## D028 — L024 local marketing and reporting before public SaaS (2026-11-02)
User requested combining the service website/scanner into client reporting and preparing VX Real/marksix.gold pilots. Reuse the current FastAPI/HTML local experiment; add a bounded append-only private report store and fixed-pilot operator workspace, not a public multi-tenant service. Live report persistence is opt-in, domain-bound and retains existing nonce/authorization/collection controls. Saved HTML remains transient. Expose actual dated readiness separately from absent Search Console/outcome data. No invented connected accounts, managed changes, release history, testimonials or pricing. Product pages and onboarding plan are reviewable locally; publication/account/authentication/hosting scope remains separate. Larger storage, secure client login, integrations and billing are later acceptance units. See docs27.

## D029 — L025 local hosting with production external APIs (2026-11-03)
User authorized real AI/API testing without public SAMPAN deployment. Retain existing safe collection, isolated renderer, validated Kimi keyword adapter and deterministic scoring. Load the supplied backend key from ignored owner-only local configuration, keeping it outside browser code/Git/reports. Add loopback-only status plus nonce-protected bounded model authentication checks; explicitly distinguish configured, checked, actual completion success and absent outcome measurements. No automatic paid retry/model switch. Owner confirmed no VX Real Search Console, an existing marksix.gold property and no Google OAuth client. Document prerequisites without inventing an account connection or creating Google/DNS resources. Real keyword drafts require intent/third-party review; successful source matching is insufficient for marketing suitability. No client writes, publication or T001 acceptance advancement. See docs28.

## D030 — L026 marksix-first read-only measurement preparation (2026-11-04)
User requested progressing marksix.gold while VX Real verification waits. Implement a local CLI rather than exposing an unfinished web OAuth callback. Add optional official google-auth-oauthlib helper with loopback/PKCE/state and owner-completed consent; retain existing httpx API transport and stack. Use exact read-only scope, backend-only private client/refresh files, fixed Google endpoints, property allowlist, bounded final-data queries and append-only local snapshots. No automated reauthorization, client modification or publishing. Keep account-wide OAuth scope distinct from application-enforced marksix-only requests. Prepare private evidence-based queries/questions and change briefs from dated authorized captures; reject incidental third-party support as acquisition intent. Target approval, market/KPIs and real Google feedback remain pending. Existing readiness scores unchanged; no T001 advancement.

## 2026-11-10 — Separate the public checker from private client reporting

The public checker accepts permitted one-off URL or saved-HTML checks. Client search data and the proposed optimization plan belong in a signed-in workspace. The local commercialization preview uses one configured marksix.gold identity and disables the operator workspace routes. The existing operator factory remains available for internal use. Production requires managed sign-in and authorization scoped to each client's sites before deployment.

## D031 — Colleague handoff with explicit measured-visibility work (2026-11-13)

The owner requested transfer of the current SAMPAN work to a colleague using VX Real and ESGtrace as test clients. Package the existing source with provenance and preserve historical pilot ownership. Use current focused handoff documents for client selection. Actual AI visibility requires retained search-enabled answers, citations, provider/mode/settings and reviewed accuracy. Kimi keyword suggestions and readiness scores remain separate. Provider choice and spending cap require an owner decision before paid runs. The package specifies V001–V004 and does not implement those units. ESGtrace's paused operational onboarding remains recorded.

## D032 — Private teammate testing source release (2026-11-17)

Publish the reviewed current source, setup guide and reusable procedures to the existing private repository, using an isolated branch from main to preserve the original workspace and exclude unrelated unpublished history. Keep runtime reports, client archives and account authorization local. Include all runtime HTML templates in wheels and verify a fresh dependency installation. This authorizes code sharing for local testing, not public hosting or client-site deployment.

## D033 — Service-first delivery and optional PrivateKB evaluation (2026-11-18)

Owner chose direct client service first to learn real needs, with self-service SaaS deferred. Evaluate PrivateKB as an optional private-knowledge component alongside a separate approved public knowledge layer. Its integration and security claims require validation; it is not a ranking feature or an existing SAMPAN capability. Preserve the newly contributed web prototype and its separate scoring method.

## 26 November 2026 — Corporate website starter (separate workstream)

User authorized `apps/web/` in the existing repository. Added a standalone static landing-page starter, scoped instructions and all nine AI Corporate Ambassador specification/handoff snapshots. Source pack retained at `docs/ai-corporate-ambassador/`; see `apps/web/README.md` and `apps/web/PROGRESS.md` for commands and verified status. Existing Next.js `web/`, Python `src/sampan/`, dependencies and tests are unchanged. No T001 acceptance, production migration, live AI, deployment or native ChatGPT Project update is implied. Next: complete the multi-page mockup and simulated admin acceptance units.

## W-D01 — Next.js for the isolated website mockup · 26 November 2026

Continue the website in `apps/web/` using Next.js App Router, React and Tailwind. Prerender bilingual marketing pages and keep interactive sample state in browser memory within a locale. Use the same approved sample FAQ revision in the admin and visitor experiences. Keep `web/` and `src/sampan/` on their own entry points. The mockup adds no runtime service or cloud dependency.

## W-D02 — Enterprise buyer content · 26 November 2026

Use D-ID Enterprise as a functional benchmark for buyer questions and write original bilingual SAMPAN.ai copy. Lead with the AI Corporate Ambassador and Enterprise AI Knowledge Hub and preserve the six-solution order. Present Video Studio's sample storyboard and Mplifier's long-to-short workflow separately. Treat production deployment, live integration and measured customer outcomes as items that require separate evidence.

## W-D03 — Rebuild offline snapshots from the production output · 26 November 2026

Export the bilingual offline review from the same production build as the local Next.js app. Use static page links and native FAQ disclosures. Keep stateful agent, admin and video interactions in the local app.

## W-D04 — Corporate AI Ambassador naming · 27 November 2026

Use “Corporate AI Ambassador” and “企業 AI 大使” across the mockup. Lead with a single owner-approved homepage paragraph that ties the avatar to the six business capabilities. Keep the six-solution order and existing simulation labels.

## 30 December 2026 — AI Agent Connect public website positioning

Use AI Agent Connect as the third standalone website service in place of Video Studio. Keep Avatar Content Studio within Corporate AI Ambassador. The marketing mockup uses an English default with Traditional Chinese support and shows a single HK$799/month pilot for one location. API-backed merchant transactions are scoped separately. [Website handoff](../apps/web/docs/MOCKUP-HANDOFF.md)

## 31 December 2026 — Homepage story and enquiry presentation

Use one branching customer journey to explain the four services, followed by the approved knowledge workflow and an inline contact form. Remove the separate homepage AI Agent Connect feature and the sample pilot figures. The single-file concept uses an email draft. The implementation prompt directs the production team to verify and reuse its approved contact transport. [Live comparison](../apps/web/docs/SAMPAN-HOMEPAGE-LIVE-COMPARISON.md)

## 31 December 2026 — Enterprise AI Transformation service position

Present the four capability areas in the hero, then explain rollout deliverables and the DocMIDE research. Use SAMPAN.ai-only branding on the Transformation page and reuse the shared service navigation and approved enquiry flow. [Transformation comparison](../apps/web/docs/SAMPAN-ENTERPRISE-AI-TRANSFORMATION-LIVE-COMPARISON.md)
