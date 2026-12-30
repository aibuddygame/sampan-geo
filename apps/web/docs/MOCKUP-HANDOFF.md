# SAMPAN.ai website handoff — AI Agent Connect

- **Review date** 30 December 2026
- **Status** Bilingual static mockup and production implementation handoff
- **Previous approved website mockup** [PR #4 merge, 8318b2b](https://github.com/aibuddygame/sampan-geo/tree/8318b2b7df30769976de9da6c4e8281fe8a2ec1a/apps/web)
- **Live reference** [SAMPAN.ai homepage](https://www.sampan.ai/)

[Download the full offline ZIP](../SAMPAN-Website-Mockup.zip?raw=true) · [Preview file map](../mockup/README.md) · [Gemini implementation prompt](GEMINI-AI-AGENT-CONNECT-PRODUCTION-PROMPT.md)

## What changed on the website

**AI Agent Connect replaces Video Studio as the third standalone service.** It gives compatible AI agents a defined way to look up approved merchant information and send customers to a booking or checkout page. Direct submission is a separate integration with the merchant’s approved booking or order API, after the customer confirms. Avatar Content Studio remains part of the Corporate AI Ambassador offering.

On 30 December the public homepage still displayed Video Studio in its main navbar, a video feature between the Ambassador walkthrough and service catalogue, and AI Video & Content Automation in the catalogue and footer. The latest preview is the target for those changes.

### Shared navigation and service map

| Order | Customer-facing service | English preview | Traditional Chinese preview |
| --- | --- | --- | --- |
| 1 | Corporate AI Ambassador / 企業 AI 大使 | [Ambassador](../mockup/en-ambassador.html) | [企業 AI 大使](../mockup/zh-hant-ambassador.html) |
| 2 | SEO / GEO / AEO | [SEO / GEO / AEO](../mockup/en-seo-geo.html) | [SEO / GEO / AEO](../mockup/zh-hant-seo-geo.html) |
| 3 | AI Agent Connect / AI 代理連接 | [AI Agent Connect](../mockup/en-merchant-mcp.html) | [AI 代理連接](../mockup/zh-hant-merchant-mcp.html) |
| 4 | Enterprise AI Transformation / 企業 AI 轉型 | [Enterprise AI Transformation](../mockup/en-ai-agent-onboarding.html) | [企業 AI 轉型](../mockup/zh-hant-ai-agent-onboarding.html) |

- The shared header and footer use AI Agent Connect in the former Video Studio position. The navbar uses the shorter label AI Transformation in English. All Solutions links to the four-card homepage section. Book a demo links to the enquiry flow. VX Real remains credited in the footer.
- English is the default offline entry. The language control switches to the equivalent Traditional Chinese page. The Ambassador mockup embeds its own language switch and product navigation for Overview, Demo, Pricing and FAQ.
- The scope is four standalone services. The retired Knowledge Hub and Commerce & Messaging are absent from the main service catalogue and navigation. Approved company information remains an Ambassador capability.
- The previous English and Traditional Chinese Video Studio files are removed from the current static preview. The production team must inspect actual legacy URLs and bookmarks before deciding their redirect or retirement treatment. The old mockup’s application routes are historical references, and the offline filenames are review filenames.

### Homepage in display order

| Section | Previous four-service mockup | Latest preview |
| --- | --- | --- |
| 1. Corporate AI Ambassador | Ambassador-led opening with Sophie | Keeps Sophie, the approved brand tagline, demo CTA and four-service jump link. Adds a short Hong Kong enterprise AI introduction and simplifies the approved-information and staff-handover message. |
| 2. From a visitor question to staff handover | Training enquiry plus capabilities about knowledge, speech, connected actions and video Q&A | Keeps the simulated training enquiry. Four short features explain approved answers, the brand's voice, staff handover and reuse of the same avatar for videos, reels and posts. The Content Studio option stays in this Ambassador context. |
| 3. AI Agent Connect | AI Video Studio feature and storyboard teaser | Replaces the whole module. Introduces the hosted MCP connection, existing booking and checkout handoff, and the requirement for a supported API before direct transactions. Includes an illustrative restaurant booking with a same-language service link. Retains the homepage section anchor `#platform`. |
| 4. Four enterprise AI solutions | Third card was AI Video & Content Automation | Third card is AI Agent Connect. The other three cards explain website customer service, search and AI visibility, and internal workflow automation. The dark section, two-column desktop grid and individual service destinations give all four services a clear entry point. |
| 5. Data, content and deployment | Separate governance and technical deployment card groups | Consolidates into approved information, brand and customer approvals, and deployment with staff oversight. Keeps the link to Security & Governance. |
| 6. FAQ | Included a standalone Mplifier/Video Studio question and older video positioning | Keeps 15 bilingual disclosures. Explains AI Agent Connect, the API boundary, Ambassador text and speech support, and reuse of the same avatar for content. Retains SEO/AEO, internal workflow, developer, privacy and rollout questions. |
| 7. Book a demo | Closing CTA focused on putting an Ambassador on a website | Opens the enquiry discussion to all four services. The contact page adds a clearly named AI Agent Connect pilot option. |

The homepage HTML title, metadata description and social metadata now describe SAMPAN.ai across its four current services. The offline copy carries review indexing rules.

### AI Agent Connect page

1. **Hero:** The benefit is bookings and orders through compatible AI agents. The opening explains that SAMPAN would host a Model Context Protocol (MCP) connection for approved merchant data. A supported merchant API is required to check availability and submit a booking or order after customer confirmation.
2. **Platform references:** The opening names ChatGPT custom MCP, Dots access, Meta Muse Custom Connectors and xAI’s Grok API as planned tests. The separate compatibility section was removed. These names indicate evaluation targets, with account and tool access to be verified in the pilot.
3. **Connection example:** The mockup shows a copyable sample URL and three illustrative tools. `get_business_info` provides details such as address and hours. `list_services` provides approved menu, services and prices. `get_booking_link` hands the customer off to the merchant’s page. The copy control has a selection fallback if clipboard access fails.
4. **Booking and order flow:** Check availability or prepare the request, show the details and charges, obtain the customer’s approval, then submit to the merchant system and return its actual status and reference when available. The depicted flow is a conditional API capability.
5. **Single pricing card:** The proposed merchant pilot is **HK$799 per month for one location**. It covers setup, a hosted MCP connection, approved merchant information and a link to the existing booking or checkout page. The opening CTA also displays HK$799 and jumps to pricing. The earlier HK$299 price and separate custom-scope direct-booking card are retired. No public price is shown for direct transaction integration.
6. **Enquiry and FAQ:** The CTA opens an email draft for the pilot. The FAQ explains where customers complete a booking or purchase, who handles payment, what needs to change on the merchant site and why the example endpoint is illustrative.

The merchant booking/ordering system is the source of availability, pricing, transaction state and references when an API is connected. Where payment is needed, the merchant handles it through its checkout. The preview illustrates a service proposal with sample data. It provides no merchant backend, live MCP endpoint, write tools, payment processing or compatibility certification.

### Supporting pages and visual changes

- **All Solutions:** The old video card and an internal video-led example now point to AI Agent Connect and explain approved information, linked checkout and potential API submission.
- **Contact:** The merchant pilot option uses the AI Agent Connect name and asks for the current location, booking or checkout links and booking or ordering system. The rest of the enquiry journey remains available. The static enquiry button prepares an email draft.
- **Corporate AI Ambassador:** The preview carries the separately approved Ambassador revision, with Sophie’s example, a multilingual hero, product FAQ and the Corporate AI Ambassador (HK$499), Avatar Content Studio (HK$1,299), Live Streaming (HK$2,499) and Enterprise (contact) cards. The Video Studio replacement did not remove the Ambassador's Content Studio option or turn the Ambassador page into a merchant MCP page. [Separate Ambassador pricing handoff](https://github.com/aibuddygame/sampan-geo/pull/6)
- **SEO / GEO / AEO:** The AnswerTrace body, search walkthrough and existing AEO tools link remain. Changes in this handoff are shared navigation and typography. The landing-page preview contains no replacement for the live tools.
- **Enterprise AI Transformation:** Keeps its overview, integrations and staff-approval content. The homepage card now describes the outcome in plain language and points to the retained service route. The ontology and purchase-approval preview remain separate supporting content.
- **Typography:** The shared `mockup/assets/typography.css` sets the font stack, a responsive type scale, intro and reading text, navigation and button text. The three main heading levels use 36–60 px, 28–42 px and 19–22 px. Body text is typically 16 px, lead text 18 px, and main navigation 13 px. The stylesheet has a Traditional Chinese font stack. Product-specific colours, pricing figures and compact interface labels retain their roles. The new intro in the dark solutions section uses a light text colour for contrast.

## From preview to production

Use the production team's active source tree and shared components. Apply the mockup as a reference for layout, copy, hierarchy and states. Confirm the live routing framework, language defaults, shared navigational configuration and current contact destinations before editing. Reuse the live GEO tools, Ambassador demo and content, approved assets, and deployment configuration. Replace old marketing references in shared navigation, the catalogue, metadata, and contact options across both languages.

The expected deliverable from the Gemini prompt is a reviewable production-source patch and QA notes. Hosting, DNS, production release and merchant integration require separate implementation and validation. [Gemini implementation prompt](GEMINI-AI-AGENT-CONNECT-PRODUCTION-PROMPT.md)

## Verification

- The preview has 28 HTML files, a matching offline ZIP and English default. It includes the same four destinations in the homepages, with bilingual service links and 15 homepage FAQs per language.
- The homepage and four service types were checked in the browser at 390 px and 1280 px. The corresponding heading, lead and nav sizes matched without horizontal overflow on those pages.
- The pricing card and hero CTA both use HK$799 in both languages. The static files preserve the single-price layout and the planned platform references in the hero paragraph.
- The ZIP and its unpacked preview were compared byte for byte for all common HTML and asset files. Internal links and asset paths were checked. The production app build and merchant transactions are outside this mockup validation.
