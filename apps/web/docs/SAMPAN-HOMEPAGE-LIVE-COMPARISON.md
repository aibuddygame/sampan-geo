# SAMPAN.ai live homepage vs latest mockup

**Reviewed on 31 December 2026, Hong Kong time.** Compared the currently deployed English and Traditional Chinese homepage against the latest bilingual mockup. Also opened the deployed AI Agent Connect view and the Book a demo contact dialog. The comparison covers visible UI and navigation. Contact delivery, MCP endpoint behavior and search indexing remain to verify. [Live SAMPAN.ai homepage](https://www.sampan.ai/)

[Standalone homepage HTML](../SAMPAN-Homepage-Mockup.html?raw=true) · [English source](../mockup/en.html) · [Traditional Chinese source](../mockup/zh-hant.html) · [Production Gemini prompt](GEMINI-AI-AGENT-CONNECT-PRODUCTION-PROMPT.md)

## What production already has

- The live navbar, service grid and footer already show **AI Agent Connect** as the third service. The four services appear in the intended order. Keep those entries and their working destinations.
- The live AI Agent Connect view already shows the **HK$799/month** one-location pilot. It also shows the booking walkthrough and the planned platform evaluations. Keep the price and page. The live example field and offline example use different endpoint strings, so preserve the configured live value and verify it in the active source before making any endpoint claim.
- The header’s **Book a demo** opens an existing **Talk to SAMPAN.ai** dialog. The visible fields include Name, a combined Work Email or Phone field, optional service interests and optional Message. No enquiry was submitted during the comparison.
- The mockup’s current work is the homepage story, technical foundation, inline contact form and copy updates. It does not require recreating AI Agent Connect or the legacy Video Studio page.

## Page-by-page implementation differences

| Area | Observed live | Latest mockup | Production action |
| --- | --- | --- | --- |
| Header and languages | SAMPAN.ai logo, four current services, All Solutions, Book a demo and English/Traditional Chinese toggle. | Same service order. English default and equivalent Traditional Chinese content. The grouped preview links homepage Book a demo to `#contact`. | Reuse the existing header, mobile navigation and locale state. Keep working service destinations. Route the homepage’s demo CTA to the inline form and preserve contact access from other pages. |
| Hero | Ambassador-first hero with Sophie, the brand tagline and two CTAs. | Adds “Enterprise AI for Hong Kong businesses” and simplifies the copy about approved information and staff follow-up. The offline Sophie artwork carries a simulated-demo label. | Adopt the short contextual line and revised copy. Keep the existing working hero/demo behavior and label it according to what actually runs in production. |
| Customer journey | Ambassador-focused example about training, followed by four capability summaries. | One illustration follows a customer planning a dinner for 12 through AI discovery, either AI-to-system booking or website Ambassador help, then internal staff follow-up. | Replace the old block under `#ai-agents` with the responsive journey. Keep the two customer paths as parallel alternatives. Show each of the four solution links. |
| Separate booking feature | A dedicated AI Agent Connect homepage section shows a booking example. | That homepage section is removed. Agent-to-system booking is one branch of the shared customer journey. | Remove the standalone homepage block. Keep the full service view and its working entry points. Retain `#platform` as an alias in the journey where needed for older preview links. |
| Four-solution grid | Four cards in the intended order, with several prototype-oriented labels and a longer ontology description. | Intro explains the four parts as one business journey. Short labels identify website customer service, search and AI visibility, the proposed merchant pilot, and internal workflows. | Keep `#solutions` and destination routing. Adopt the localized introductions and card copy. Keep a proposed-pilot status on AI Agent Connect. |
| Governance and technical planning | General controls plus a second row on technical deployment options. | One approved knowledge base supports four uses. A four-step graphic shows source collection, review, publishing/retrieval/connection, and testing. A separate note keeps approval and staff controls explicit. | Replace the overview under `#deployment`. Keep detailed security material available via the established route. Distinguish public web content, scoped RAG, and authorized MCP/API actions. |
| Contact form | The homepage has demo CTAs and footer contact access. The live form appears in a dialog. | An inline **Contact us** form appears after the knowledge workflow and before FAQ. Name and email are required. Company, phone and message are optional. | Add the inline form at `#contact`, with **Contact us** / **聯絡我們** as the submit label. Inspect the live dialog’s submission flow and reuse its approved transport when available. |
| Sample figures | No matching pilot scorecard was found on the deployed homepage. | The earlier internal draft’s fictional pilot scorecard was removed. The final mockup shows the contact form in that position. | Keep the approved final form. Leave fictional pilot metrics out of the page. |
| FAQ | 15 questions. Includes the earlier Mplifier/Video Studio wording and in-video Q&A question. | Still 15 questions per language. Adds an AI Agent Connect question and covers reuse of the same Ambassador in videos. Simplifies language and handover copy. | Update both locale dictionaries. Keep the other product, data, developer and rollout questions, along with keyboard-operable disclosures. |
| Closing CTA | Headline and copy focus on fitting an Ambassador to the customer’s website. | General **Book a demo** section for all four services, with **Request a demo** leading to the inline form. | Update the headline and intro. Point the action to `#contact` without removing the existing contact route or dialog from other journeys. |
| Footer | Current four solutions and the VX Real credit. The browser showed About and Contact under resources. | Retains the brand and credit. The linked preview also shows demo, use cases, security and an admin prototype. The standalone attachment adapts these links for one-file use. | Preserve working footer links. Link approved existing resources when available. Keep administrative pages behind their existing access controls and omit offline-only links from production. |
| Typography and metadata | Existing design and an English document title focused on digital ambassadors and workflows. | Shared responsive typography, Traditional Chinese font fallback, and broader four-service title, description and social copy. | Apply the styles and copy through the current design system and metadata API. Keep approved production canonicals, indexing and tracking settings. The review HTML’s `noindex` is for preview use. |

## Customer journey and service links

| Step in the example | Target destination | Important boundary |
| --- | --- | --- |
| The customer asks AI to find a private dining venue | SEO / GEO / AEO | Publish clear, accessible, approved business information. Avoid promising ranking, citation or visibility. |
| The customer’s assistant looks up booking details | AI Agent Connect | A hosted tool can provide approved details or a booking link. Direct submission requires a compatible merchant API and customer confirmation. |
| The customer asks on the restaurant’s website | Corporate AI Ambassador | The Ambassador answers from approved information and hands special requests to staff. |
| A deposit waiver requires action | Enterprise AI Transformation | A scoped internal workflow can assign and route the exception. Staff retain the approval decision. |

The standalone attachment uses same-page anchors and selected public links or enquiry actions so it works as one file. The linked preview pages use relative HTML routes. Reuse the active production routes or navigation state for production links.

## Contact form mapping and release questions

| Item | Confirmed in the mockup | Check in production |
| --- | --- | --- |
| Position and entry points | Below the knowledge workflow and above FAQ. Home header, hero and closing demo buttons point to `#contact`. | Verify smooth anchor navigation, visible focus and usable layout below the sticky header. Keep the dialog on existing non-home journeys unless a separate change is approved. |
| Visible fields | Required Name and Email. Optional Company, Phone and Message. | Confirm how the live contact flow accepts the email and phone fields. Map optional fields explicitly if the existing payload lacks them. Preserve the current dialog’s supported service-interest fields where it is still used. |
| Submit | **Contact us** / **聯絡我們**. Static HTML builds a prefilled email draft and lets the visitor send it. | Trace the current dialog’s submission handler in the active repo. Use the existing approved enquiry destination and tracking. Show “sent” only after an actual accepted submission. If only an email draft is available, label that behavior clearly. |
| Validation and privacy | Required fields, input types, length limits and a direct email fallback. | Apply the existing server-side validation and anti-spam controls if using a backend. Protect submitted data and ensure analytics receives no contact field values. Confirm success, failure and retry states with test data. |
| What to retain | The regular service-specific contact page and all four product destinations. | Verify the AEO tools, Ambassador demo, AI Agent Connect view and the Transformation route after the homepage changes. |

## Verification coverage

- **Live:** Viewed the freshly loaded English and Traditional Chinese homepage, opened AI Agent Connect and observed the HK$799 price, then opened the contact dialog without entering or sending any information.
- **Mockup:** The customer journey and knowledge section were checked at desktop and mobile widths in both languages. The final form’s labels, required fields and anchors were validated. A local scripted check verified that the email draft preserves special characters and omits empty optional fields.
- **For staging:** Verify the actual production form handler, delivery results and all locale-specific routes. The static preview cannot verify lead delivery, connected merchant transactions or production deployment.
