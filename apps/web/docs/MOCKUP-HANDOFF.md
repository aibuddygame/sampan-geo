# SAMPAN.ai website mockup handoff

**Review baseline:** 21 December 2026, W-S30. SAMPAN.ai is the enterprise AI website of VX Real Limited. The Corporate AI Ambassador leads the site with the tagline “Your Brand. Your Knowledge. Your Voice.”

The [HTML mockup directory](../mockup/README.md) and [downloadable ZIP](../SAMPAN-Website-Mockup.zip?raw=true) contain the current review. The shared header and footer appear on each page. The AnswerTrace and Ambassador pages use the body designs of their respective live products, with navigation to the live tools. The body examples use the English content displayed by the live products with either language of the SAMPAN.ai shell. GitHub's Next.js source on the base branch represents an earlier revision.

## Current site structure

| Order | Homepage section | Review requirement |
| --- | --- | --- |
| 1 | Corporate AI Ambassador | Sophie portrait, flagship message, Book a demo and Explore all four solutions |
| 2 | From a visitor question to staff handover | Illustrative enquiry, approved sample source and staff escalation |
| 3 | AI Video Studio | Corporate AI Ambassador as a presenter, with storyboard preview available on the detail page |
| 4 | Four enterprise AI solutions | Midnight-blue section, two columns on wide screens and one on small screens. Each card links to one service page. |
| 5 | Keep your team in charge of data, content and deployment | Approval, deployment and data-handling considerations for a pilot |
| 6 | Frequently asked questions | 15 expandable buyer FAQs |
| 7 | Book a demo | Closing enquiry action leading to the contact page and a prefilled email draft |

Use the same order in English and Traditional Chinese. The local review opens in English and the language switch opens Traditional Chinese. The navigation links to Corporate AI Ambassador, SEO / GEO / AEO, Video Studio and AI Transformation. **All Solutions** jumps to the homepage catalogue. **Book a demo** is the primary action. The standalone Knowledge Hub and Commerce & Messaging offerings have been retired from the catalogue and navigation. Approved company knowledge, FAQs and staff handover remain Ambassador functions.

## Service pages and editorial priorities

| Order | Solution | English | Traditional Chinese | Current local mockup |
| --- | --- | --- | --- | --- |
| 1 | Corporate AI Ambassador | `/ambassador` | `/zh-hant/ambassador` | Branded AI Ambassador body with portrait, voice and synthesis steps, prerecorded English and Cantonese examples, and a live demo link |
| 2 | SEO / GEO / AEO | `/seo-geo` | `/zh-hant/seo-geo` | AnswerTrace body with the research walkthrough, SEO and GEO / AEO pillars, and a link to the live tools |
| 3 | AI Video & Content Automation | `/video-studio` | `/zh-hant/video-studio` | Storyboard prototype and examples for Mplifier Content Lens and Story Desk |
| 4 | Enterprise AI Transformation | `/ai-agent-onboarding` | `/zh-hant/ai-agent-onboarding` | Service overview with workflow scoping, human approval and a purchase-approval simulation |

### Next content task 1 — Mplifier

Expand the existing Video Studio page as **AI Video & Content Generation**. Lead with Mplifier and give each workflow one approved example. **Content Lens** starts with a rights-cleared recording and shows the source moment, timecode and resulting clip plan. **Story Desk** starts with an audience or campaign brief and shows the resulting hook, script and storyboard. The Corporate AI Ambassador can appear as an optional presenter. Use **Discuss a video pilot** for the enquiry. Clearly label sample output and capabilities awaiting validation, including automated rendering and avatar integration.

### Next content task 2 — VX Real

Expand the current AI Agent Onboarding page under the customer-facing title **Enterprise AI Transformation**. Use VX Real’s business transformation scope to explain workflow assessment, document or data processing and integration with existing systems. Show one end-to-end purchase-approval example, including process owner, input documents, decision rules, human approval and how a pilot would measure cycle time or rework. Link the example to the standalone simulation at `/ontology-workflow`. Use **Discuss your workflow** for the enquiry. [VX Real solutions](https://vxreal.com/solutions)

Keep the existing service URLs and their bilingual counterparts during these content updates. The Mplifier and VX Real pages are the next editorial work. The Ambassador and AnswerTrace pages are ready for copy review in the local mockup.

## Preview, implementation and review

- **Offline review.** Extract the full four-solution ZIP. Open `index.html` for English, `zh-hant.html` for Traditional Chinese or `mobile.html` for narrow-screen review. Keep the HTML and assets together. Page links and FAQ disclosures work in the offline copy.
- **Interactive review.** With the current mockup source, run `npm ci` and `npm run dev` under `apps/web/`, then open `http://127.0.0.1:30101/`. The Next.js, React and Tailwind mockup uses sample data for the visitor text demo, admin FAQ approval and rollback, ontology workflow and storyboard builder. Preview state resets on reload. The separate SEO/GEO application remains in `web/`.
- **Verified at W-S27.** Eight web tests passed. The Next.js build passed on retry after an advisory appeared. The export contains 26 bilingual route pages and two review entry points. Export checks covered internal links, the four-card order in both languages and removal of the two retired offerings. Browser review confirmed the seven-section English homepage and 15 FAQs.
- **Before hosting.** Review the dependency advisory, verify product demo URLs after migration and confirm the English and Traditional Chinese copy, responsive layout, accessibility, labels and enquiry destinations. Treat voice, rendering, live connector actions and production controls as separate pilot work. Review tenant isolation, credentials, consent, approval and data retention before connecting customer data.
- **Content review.** Supply approved copy and assets in both languages. Confirm claim, source and permission before adding customer examples. Keep the seven homepage sections and four service destinations consistent across navigation and content.

## Reference documents

| Topic | Reference |
| --- | --- |
| Original product brief, audience and conversion goals | [Product brief](01-PRODUCT-BRIEF.md) |
| Original IA, copy, style and interaction specs | [Site IA and copy](02-SITE-IA-AND-COPY.md), [Design specification](03-MOCKUP-DESIGN-SPEC.md) |
| Admin portal, visitor demo and knowledge approval | [Admin and demo design](04-ADMIN-AND-DEMO.md) |
| Engineering boundaries, build plan and acceptance | [Implementation plan](05-IMPLEMENTATION-PLAN.md), [Original Codex brief](06-CODEX-PROMPT.md) |
| Earlier scope, decisions and project setup | [Decisions and launch gates](07-DECISIONS.md), [Project handoff](08-CHATGPT-PROJECT-HANDOFF.md), [Source map](SOURCE-MAP.md) |
| Repository layout, local run instructions and implementation history | [Website README](../README.md), [Mockup progress](../PROGRESS.md), [Roadmap](../../../docs/03-MVP-ROADMAP.md), [Decision log](../../../docs/07-DECISION-LOG.md) |
| Original website specification review | [GitHub PR #3](https://github.com/aibuddygame/sampan-geo/pull/3) |
