# Gemini prompt — replace Video Studio with AI Agent Connect

Copy the prompt below into Gemini with access to the active production website repo. Give Gemini the source tree and the approved preview files in the [file map](../mockup/README.md).

---

Act as the engineer implementing the SAMPAN.ai marketing update. Produce a reviewable code patch for the team. Use the linked mockup for approved copy, layout, order, and visual hierarchy, and the existing production code for framework, routing, tools, and platform behavior.

## Read before editing

1. Inspect the active production repository, applicable AGENTS.md or equivalent, the current deployment scripts, existing tests, and all current English and Traditional Chinese navigation entries. Identify which repository or app owns sampan.ai, aeo.sampan.ai and ambassador.sampan.ai. Keep changes scoped to repos and components the team has provided.
2. Read `apps/web/docs/MOCKUP-HANDOFF.md` and `apps/web/mockup/README.md` in the handoff branch. Use `apps/web/mockup/en.html`, `zh-hant.html`, `en-merchant-mcp.html`, `zh-hant-merchant-mcp.html`, and `assets/typography.css` as the primary review references. Use the bilingual Solutions and Contact previews for their related copy. In the checked-out production repo, map the relevant shared components, locale dictionaries, route handlers and tests before making changes.
3. Use the latest static preview in preference to older PR #4 Video Studio copy. English is the public default and Traditional Chinese remains selectable. Use the existing locale mechanism and preserve explicit user choices, equivalent deep links and translated metadata.

## Implement the homepage and navigation

- Keep four services in this order: Corporate AI Ambassador, SEO / GEO / AEO, AI Agent Connect, Enterprise AI Transformation. The short English nav label AI Transformation is fine. Replace Video Studio and AI Video & Content Automation as standalone offerings across desktop and mobile menus, footer, homepage links, service catalogue, contact options and any service metadata or locale strings that still expose them. Keep Enterprise AI Knowledge Hub and AI Commerce & Messaging Integration out of the main service listings.
- Use the seven homepage modules in the preview: Corporate AI Ambassador hero, visitor-to-staff walkthrough, AI Agent Connect feature with the illustrative booking, four-service grid, data and deployment, FAQ, and Book a demo. Keep `#solutions` for All Solutions and reuse `#platform` for the AI Agent Connect feature wherever the old anchor is still used. Keep the Sophie example labelled as a simulation anywhere it uses sample responses. Use the updated title, description and social metadata for both languages.
- Preserve the existing shared corporate header/footer and working product functions. Reuse the site’s design tokens, implementing the common typography hierarchy from the preview: 36–60 px page titles, 28–42 px section titles, 19–22 px card titles, 18 px lead, 16 px reading text and 13 px main nav. Match the font stack and Chinese fallback, use fluid sizing and preserve specialist tool readability. Avoid copy-pasting exported CSS and HTML over live application code.
- Keep Avatar Content Studio as an Ambassador option. The latest Ambassador mockup and the separate Ambassador pricing handoff provide that product wording. This change should keep the existing Ambassador body, demo, tools, pricing logic and service entry points intact. Do the same for the AnswerTrace AEO/GEO tools and the Enterprise AI Transformation workflow.

## Build the AI Agent Connect marketing page

- Use `AI Agent Connect` and `AI 代理連接` as the customer-facing labels. Add localized routes using the active site’s routing conventions. If a new slug is needed, propose `/ai-agent-connect` with its locale equivalent. Verify the actual legacy Video Studio URLs and bookmarks from source and deployment. Add and test appropriate redirects or retirement behavior for confirmed old routes, preserving locale and query strings where appropriate. Document unverified routes. The offline filenames ending in `merchant-mcp.html` are for the preview only.
- Match the bilingual hero, explanatory flow, single pricing card, enquiry and FAQ. Explain how a hosted Model Context Protocol connection can expose approved merchant information and link to the merchant’s existing booking or checkout. With approved access to a supported merchant booking or order API, an agent could check availability, show the details and charges, ask the customer to confirm, then submit and return the real status or reference. The merchant owns checkout and payments.
- Show the planned platform evaluation in the opening paragraph only: ChatGPT custom MCP, Dots access, Meta Muse Custom Connectors and xAI’s Grok API. Keep this language as planned validation and avoid badges, endorsements or verified compatibility claims unless the team supplies explicit evidence.
- Use the single **HK$799 per month** proposed pilot for **one location**, including setup, the hosted MCP connection, approved merchant information and the existing booking or checkout link. Use the same amount in the hero CTA and the pricing card in both locales. Remove the old HK$299 amount and the separate custom-price card for direct booking. Keep direct transactions in the technical explanation as conditional on the merchant API.
- Preserve the existing enquiry provider, approved destination and analytics if present. Reuse supported campaign/tracking conventions. Keep any copyable sample MCP URL clearly labelled as illustrative, with keyboard access and a status message. Avoid routing any clicks to a sample endpoint as if it is active. Add no real MCP endpoints, authentication flows, API transactions or payment handling as part of this marketing change.

## Verify before handing the patch back

- Run the repo’s existing lint, typecheck, tests and build, or report the exact blocker and commands run. Check the homepage, detail page, services and enquiry links in both languages, including mobile menus, footer, keyboard navigation, language switching, anchors, FAQ disclosures and responsive text.
- At approximately 390 px and 1280 px, check that the heading hierarchy and readable contrast match the preview, all four cards remain accessible, and the page has no horizontal overflow.
- Assert that the old service name and old MCP price are absent from current marketing surfaces. Confirm that HK$799 is shown consistently and the demo CTA works on staging. Verify legacy route behavior with the actual routing stack. Search metadata, navigation data and redirect maps as well as visible content.
- Smoke-test the existing AnswerTrace calculators/dashboard links and the Ambassador demo/FAQ/contact flows. Check that internal workflow links still work and that all mockup labels describe what is illustrative or planned. Use fixtures or test destinations for enquiries.
- Return a file-by-file change summary, route mapping, test outputs, screenshots or preview URLs if available, and any remaining production questions. Prepare the patch or draft PR for human review. Release, DNS and production data changes require the team’s separate approval.

---
