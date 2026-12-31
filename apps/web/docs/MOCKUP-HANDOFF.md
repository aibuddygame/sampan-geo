# SAMPAN.ai website handoff — AI Agent Connect

- **Review date** 31 December 2026
- **Status** Bilingual static mockup and production implementation handoff
- **Previous approved website mockup** [PR #4 merge, 8318b2b](https://github.com/aibuddygame/sampan-geo/tree/8318b2b7df30769976de9da6c4e8281fe8a2ec1a/apps/web)
- **Live reference** [SAMPAN.ai homepage](https://www.sampan.ai/)

[Download the full offline ZIP](../SAMPAN-Website-Mockup.zip?raw=true) · [Standalone homepage](../SAMPAN-Homepage-Mockup.html?raw=true) · [Live comparison](SAMPAN-HOMEPAGE-LIVE-COMPARISON.md) · [Gemini implementation prompt](GEMINI-AI-AGENT-CONNECT-PRODUCTION-PROMPT.md)

## What changed on the website

**AI Agent Connect replaces Video Studio as the third standalone service.** It gives compatible AI agents a defined way to look up approved merchant information and send customers to a booking or checkout page. Direct submission is a separate integration with the merchant’s approved booking or order API, after the customer confirms. Avatar Content Studio remains part of the Corporate AI Ambassador offering.

On 31 December the deployed site already had AI Agent Connect in the current slot and showed HK$799 per month on its service page. This revision focuses on the homepage journey, technical section, inline contact form and final copy. See the [live comparison](SAMPAN-HOMEPAGE-LIVE-COMPARISON.md) for the current production baseline.

### Shared navigation and service map

| Order | Customer-facing service | English preview | Traditional Chinese preview |
| --- | --- | --- | --- |
| 1 | Corporate AI Ambassador / 企業 AI 大使 | [Ambassador](../mockup/en-ambassador.html) | [企業 AI 大使](../mockup/zh-hant-ambassador.html) |
| 2 | SEO / GEO / AEO | [SEO / GEO / AEO](../mockup/en-seo-geo.html) | [SEO / GEO / AEO](../mockup/zh-hant-seo-geo.html) |
| 3 | AI Agent Connect / AI 代理連接 | [AI Agent Connect](../mockup/en-merchant-mcp.html) | [AI 代理連接](../mockup/zh-hant-merchant-mcp.html) |
| 4 | Enterprise AI Transformation / 企業 AI 轉型 | [Enterprise AI Transformation](../mockup/en-ai-agent-onboarding.html) | [企業 AI 轉型](../mockup/zh-hant-ai-agent-onboarding.html) |

- The shared header and footer use AI Agent Connect in the former Video Studio position. The navbar uses the shorter label AI Transformation in English. All Solutions links to the four-card homepage section. The homepage Book a demo buttons link to the inline contact form. VX Real remains credited in the footer.
- English is the default offline entry. The language control switches to the equivalent Traditional Chinese page. The Ambassador mockup embeds its own language switch and product navigation for Overview, Demo, Pricing and FAQ.
- The scope is four standalone services. The retired Knowledge Hub and Commerce & Messaging are absent from the main service catalogue and navigation. Approved company information remains an Ambassador capability.
- The previous English and Traditional Chinese Video Studio files are removed from the current static preview. The production team must inspect actual legacy URLs and bookmarks before deciding their redirect or retirement treatment. The old mockup’s application routes are historical references, and the offline filenames are review filenames.

### Homepage in display order

| Section | Final homepage |
| --- | --- |
| 1. Corporate AI Ambassador | Sophie, the brand tagline, the enterprise AI introduction and demo and catalogue shortcuts. |
| 2. Customer journey | Illustrates discovery, a choice between AI Agent Connect and asking the website Ambassador, then follow-up and staff approval. It replaces the training enquiry walkthrough and incorporates booking without a separate homepage feature. |
| 3. Four enterprise AI solutions | The four retained services, with updated business outcomes and same-language links. |
| 4. Governance, technical planning and contact | One approved knowledge base supports public search, approved retrieval and scoped system actions. Four steps explain source collection, approval, application and testing. The inline form follows this workflow. |
| 5. FAQ | Fifteen questions per locale, including Agent Connect and Avatar Content Studio copy. |
| 6. Book a demo | A general enquiry CTA for all four services, leading to the inline form. |

The homepage form requires name and email, with company, phone and message optional. **Contact us** / **聯絡我們** opens a prefilled email draft in the mockup. Production should inspect the existing contact dialog handler and keep its approved delivery workflow. The sample pilot scorecard was removed from the final design.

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
- **Enterprise AI Transformation:** The latest service page introduces four capabilities, four rollout stages with explicit deliverables and a DocMIDE research section. It uses SAMPAN.ai-only branding in this view. [Live Transformation comparison](SAMPAN-ENTERPRISE-AI-TRANSFORMATION-LIVE-COMPARISON.md) · [Transformation Gemini prompt](GEMINI-ENTERPRISE-AI-TRANSFORMATION-PRODUCTION-PROMPT.md)
- **Typography:** The shared `mockup/assets/typography.css` sets the font stack, a responsive type scale, intro and reading text, navigation and button text. The three main heading levels use 36–60 px, 28–42 px and 19–22 px. Body text is typically 16 px, lead text 18 px, and main navigation 13 px. The stylesheet has a Traditional Chinese font stack. Product-specific colours, pricing figures and compact interface labels retain their roles. The new intro in the dark solutions section uses a light text colour for contrast.

## From preview to production

Use the production team's active source tree and shared components. Apply the mockup as a reference for layout, copy, hierarchy and states. Confirm the live routing framework, language defaults, shared navigational configuration and current contact destinations before editing. Reuse the live GEO tools, Ambassador demo and content, approved assets, and deployment configuration. Replace old marketing references in shared navigation, the catalogue, metadata, and contact options across both languages.

The expected deliverable from the Gemini prompt is a reviewable production-source patch and QA notes. Hosting, DNS, production release and merchant integration require separate implementation and validation. [Gemini implementation prompt](GEMINI-AI-AGENT-CONNECT-PRODUCTION-PROMPT.md)

## Verification

- The preview has 28 HTML files, a matching offline ZIP and English default. It includes the same four destinations in the homepages, with bilingual service links and 15 homepage FAQs per language.
- The homepage and four service types were checked in the browser at 390 px and 1280 px. The corresponding heading, lead and nav sizes matched without horizontal overflow on those pages.
- The pricing card and hero CTA both use HK$799 in both languages. The static files preserve the single-price layout and the planned platform references in the hero paragraph.
- The ZIP and its unpacked preview were compared byte for byte for all common HTML and asset files. Internal links and asset paths were checked. The production app build and merchant transactions are outside this mockup validation.
