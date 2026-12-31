# Gemini prompt — implement the final SAMPAN.ai homepage

Copy the prompt below into Gemini with access to the **active production source**. Supply the files in the [preview map](../mockup/README.md) and the [live comparison](SAMPAN-HOMEPAGE-LIVE-COMPARISON.md). The standalone HTML is for visual review. The linked bilingual files are the copy and interaction reference.

---

Implement the final SAMPAN.ai homepage in the active production repository and prepare a reviewable patch. Read the current framework, component hierarchy, shared shell, locale dictionaries, navigation state, contact handler and repository instructions first. Use existing routes, components and design tokens where practical.

## Baseline to verify

Production inspection on 31 December 2026 showed the four current service labels in the navbar, catalogue and footer. The AI Agent Connect view already showed **HK$799 per month**. The home still showed an Ambassador-only training walkthrough, a separate booking feature and the earlier governance content. Book a demo opened a contact dialog. Verify this baseline in your checkout before editing. Document any newer differences you find.

Use these references:

- `apps/web/docs/SAMPAN-HOMEPAGE-LIVE-COMPARISON.md`
- `apps/web/mockup/en.html` and `apps/web/mockup/zh-hant.html`
- `apps/web/mockup/assets/homepage-story.css` and `assets/typography.css` under the same mockup folder
- `apps/web/mockup/assets/homepage-contact.js` as the offline email-draft example
- `apps/web/SAMPAN-Homepage-Mockup.html` for one-file visual review

## Implement the homepage

1. Keep the Corporate AI Ambassador hero, Sophie, the tagline, Book a demo and all-solutions jump. Add the localized enterprise AI context line and the revised hero introduction. Retain the existing demo behavior and label visual previews accurately.
2. Replace the old training enquiry and capability cards at `#ai-agents` with the dinner-for-12 story. Show search discovery first. Branch to either the customer’s AI agent via AI Agent Connect or the website’s Corporate AI Ambassador. End with the internal approval example. Connect all four nodes to the existing production destinations. At narrow widths, stack the branches while preserving the two distinct paths.
3. Remove the freestanding booking feature from the homepage. Keep the working AI Agent Connect view, existing router state and its service links. Preserve any confirmed inbound anchors, with `#platform` pointing into the new journey where applicable. Keep the deployed price, copy control and endpoint configuration. The mockup sample endpoint is illustrative.
4. Keep the four service cards in this order: Corporate AI Ambassador, SEO / GEO / AEO, AI Agent Connect, Enterprise AI Transformation. Update the brief intro, card labels and localized descriptions. Preserve `#solutions` and keep Avatar Content Studio as a capability within Corporate AI Ambassador.
5. Under `#deployment`, implement the knowledge-base workflow from the approved mockup. Show Collect sources, Review what can be shared, Publish/retrieve/connect, and Test and improve. Explain public web content for discoverability, approved retrieval (RAG) for the Ambassador, and scoped MCP/API tools for actions. Keep customer confirmation and human approval boundaries explicit. Retain the approved governance destination.
6. Add the inline contact form after the technical section and before FAQ. Use the final label **Contact us** / **聯絡我們**. Leave out the removed pilot metrics and the old “What a pilot can measure” section.
7. Keep 15 FAQs per locale. Apply the latest Agent Connect, language, handover and Avatar Content Studio wording. Remove the old Mplifier/Video Studio FAQ. Update the closing CTA so it covers all four services and points to `#contact`.
8. Preserve English as the default and the Traditional Chinese switch. Reuse shared typography, colors and responsive tokens. Update the homepage metadata in both languages. Preserve current production indexing settings, canonical and social conventions. Preview-only `.html` URLs and `noindex` do not belong in production.

## Wire the contact form to the existing enquiry flow

- Render associated labels and appropriate input types. Require name and email. Keep company, phone and message optional. Route the homepage header, hero and closing demo actions to the form. Preserve existing contact routes and non-home dialog behavior.
- Inspect the live contact dialog before wiring submissions. It currently presents Name, Work Email or Phone, optional service interests and optional Message. Reuse its validated request path and approved recipient if available. Map the new email, phone and company fields to the actual schema. Preserve current callers and supported message formatting. Document any decision needed for optional fields that have no existing destination.
- Keep current consent, spam protection and analytics behavior. Apply server-side validation for backend requests, avoid leaking form data in analytics or URLs, prevent duplicate submission while pending, and provide localized success and error feedback. Test delivery with a mock or approved staging destination. If the only approved path is a prefilled email draft, clearly explain how the visitor sends it and report the production delivery decision as pending.

## Acceptance and handoff

- Check both languages on desktop and at roughly 390 px. Verify the new section order, branch diagram, all four card destinations, readable text, form anchors, focus, required fields, FAQ and footer. Confirm that old standalone homepage feature and scorecard copy do not appear.
- Test the implemented contact flow with valid and invalid inputs, empty optional fields, failed delivery and retry. Verify that successful UI feedback follows actual acceptance. Confirm navigation still preserves the AEO tools, Ambassador demo, AI Agent Connect page and Enterprise AI Transformation flow.
- Run repository checks for lint, types, tests and build. Return a file-by-file summary, an updated live-to-mockup checklist, staging preview or screenshots if available, and any remaining release questions. Submit a patch for review. Production deployment is a separate team action.

---
