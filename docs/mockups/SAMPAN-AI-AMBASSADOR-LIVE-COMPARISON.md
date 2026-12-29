# Corporate AI Ambassador | Live-site comparison and implementation handoff

**Reviewed 29 December 2026 (Hong Kong time).** The HTML in this handoff is the latest review mockup, revision 6. It is a standalone preview of the dedicated Ambassador service page. Proposed prices, allowances and implementation scope are for pilot review.

- Live comparison baseline. The homepage and its Ambassador, Video Studio, Governance, FAQ and contact sections were inspected. [www.sampan.ai](https://www.sampan.ai/)
- Dedicated service baseline. The subdomain returned HTTP 502 during this review. Historical observations below come from the earlier captured review page and cannot verify current availability or feature parity on the subdomain. [Dedicated service](https://ambassador.sampan.ai/) · [Prior service snapshot](https://github.com/aibuddygame/sampan-geo/blob/96b3f51c3c2e93b9082e444683c4a6b4d65c7535/apps/web/mockup/ambassador.html)
- Current presentation references. [Latest Ambassador mockup](SAMPAN-Corporate-AI-Ambassador-Mockup.html) · [GEO V5 header and colour reference](https://github.com/aibuddygame/sampan-geo/blob/b89ab8a7ea6e476cc0f8bd912a0c9b6c48d67a4a/docs/mockups/SAMPAN-GEO-V5.html) · [Gemini implementation prompt](Gemini-SAMPAN-AI-Ambassador-Prompt.md)

To preview the HTML, download the file or check out this branch and open it in a browser. The portrait and icon are embedded. Internal interactions run locally. External links require network access.

## Page-by-page comparison

| Area | What the live SAMPAN.ai homepage shows | What the latest Ambassador mockup changes |
| --- | --- | --- |
| Page role | Corporate homepage presents Ambassador first and introduces the wider four-solution portfolio. | Creates a dedicated Ambassador journey in the order hero, capabilities, Sophie demo, pricing, FAQ and enquiry. Visitors can see an offering and next step on one page. |
| Main header | SAMPAN.ai logo, five navigation labels, a demo CTA and language switch. The five labels are already present on the live homepage. | Uses the GEO V5 header structure, logo, nav ordering, white header surface, burgundy CTA and active underline. The active item is Corporate AI Ambassador. On narrow screens the mobile button opens the GEO-style menu with service links, page shortcuts and booking. |
| Main navigation destinations | Homepage shows the five controls as buttons. Exact production handlers must be confirmed in the source. | The SAMPAN.ai logo returns home. Corporate AI Ambassador goes to the mockup overview, SEO / GEO / AEO opens the AEO service, Video Studio points to the homepage platform section, and AI Transformation and All Solutions both point to the homepage solutions section in the mockup. Book a demo points to the page enquiry. |
| Page navigation and colour | The homepage combines the product and portfolio content under its main navigation. | Adds a sticky navy product row labelled **AI AMBASSADOR** with Home, Demo, Pricing and FAQ. The current section uses a gold highlight. The hero and contact band use the GEO V5 navy gradient, with gold primary hero actions and a light reading surface elsewhere. |
| Language | English was displayed on the live homepage during review, with a bilingual switch. | Defaults to English on a fresh load. The 繁中 control translates the page, labels and titles, including navigation, demo, pricing and FAQ. The headline is language-neutral in both languages. Cantonese and English remain in plan descriptions where they describe the proposed capability. |
| Hero message | The main headline names the product. Supporting text describes a branded avatar, approved knowledge and team handover. | Uses the headline **Give your website an AI ambassador.** and identifies the product with the Corporate AI Ambassador label above it. Adds avatar selection for homepage service and **From HK$499 per month**. Retains the tagline and the Sophie character. |
| Hero actions and portrait | Offers a booking CTA and a path to all four solutions, with Sophie shown as an interactive preview. | Moves the hero actions to **Try the demo** and **View plans**. Uses a static Sophie portrait with clearer preview labelling. Booking remains available in the header and closing section. |
| Customer-facing capabilities | Four cards in the visitor-to-handover section explain knowledge grounding, avatar and speech pilots, connected actions, video and in-video Q&A. | Uses six outcome-focused cards. See the capability mapping below. Replaces technical presentation terms such as lip sync with the visitor outcome and plan-specific language. |
| Sophie demo | A scripted training enquiry illustrates a single visitor question and possible team follow-up. | Adds three selectable examples for training scope, language support and talking to staff. Each shows the question, scripted answer and sample source or handover. The panel identifies itself as a text simulation and forms no live enquiry. It links to avatar and voice examples. |
| Video offer | A dedicated Video Studio teaser presents scripts and storyboards and the portfolio mentions Mplifier. In-player Q&A and related video options are presented as items to evaluate. | Positions avatar content as a named plan and feature. It reuses the same avatar for branded posts, reels and captioned videos in portrait or landscape format. In-video Q&A remains a roadmap item in the Ambassador FAQ. The separate Video Studio offering still belongs on the wider site. |
| Pricing | The homepage FAQ scopes pilot pricing in a demo meeting around integration, use, deployment and support. There is no public numeric tier grid in the Ambassador sections reviewed. | Adds four comparable cards with the three proposed HKD monthly rates and a fourth **Enterprise / Custom quote** card. Includes expandable usage or scope. Standard enquiries point to the dedicated contact section. Enterprise opens an email enquiry draft. |
| Governance | Has a separate governance and deployment section covering data boundaries, retention, likeness and voice consent, approval, embedding, APIs and hosting. | Uses two relevant FAQ answers for consent and team control, with approved knowledge, human escalation, roles, approvals, access, retention, updates and unanswered-question reporting. Reuses link labels for governance and use cases in the compact footer. The homepage remains the broader governance reference. |
| FAQ | Fifteen cross-product questions include product definitions, language, actions, the video offering, GEO, workflows, governance and pilot scoping. | Uses five questions relevant to selecting an Ambassador plan. The answers explain setup inputs, library versus custom avatar, consent, usage measurement, control and items still being evaluated. |
| Closing enquiry | Invites visitors to bring one business use case and book a demo. | Asks for one question customers often ask, then provides an email CTA. The mockup opens an email draft. The production integration should use the approved enquiry handler and mailbox. |
| Footer | Has a wider enterprise-services column, resources, About/Contact controls and a VX Real logo credit. | Uses the compact GEO-style footer with SAMPAN.ai branding, Use cases, Security & governance, Contact and a linked VX Real credit. |

## The six capability changes

| Live homepage emphasis | Latest Ambassador presentation |
| --- | --- |
| Approved company knowledge | The service sets up approved FAQs, product facts and policies. The team can check what the answer is based on. |
| Branded avatar and speech pilot | Choose a library avatar for homepage customer service. Visitors can type or speak and hear Hong Kong Cantonese replies in the entry-plan scope. Bespoke avatar design is promoted under Live Streaming. |
| Clarify or refer a question | Describe specific handover cases, such as a custom quote or sensitive enquiry, with an email recap for the team. |
| Script or storyboard preview | Show same-avatar creation of AI videos, reels and branded posts in Content Studio, including captioning and portrait or landscape formats. |
| Real-time speech under evaluation | Show the proposed higher tier with a custom interactive avatar and an advanced company database. The plan describes live Cantonese and English conversations with text fallback. |
| Individually scoped CRM and approvals | Present Enterprise as the full AI transformation engagement. The ambassador connects to AI agents and business systems for scoped bookings, CRM follow-up, messaging or approvals. |

## Proposed plan copy and limits

| Plan | Price | Core offer | Published mockup allowance or scope |
| --- | --- | --- | --- |
| Corporate AI Ambassador | HK$499/month | One avatar from the library on the homepage, basic knowledge setup, text Q&A, Cantonese replies and email handover. | 1 website, 1 library avatar, up to 30 approved Q&As, 250 answered turns and 30 audio minutes per month. |
| Avatar Content Studio | HK$1,299/month | Entry plan plus AI videos, reels and branded posts from the same avatar. | Up to 60 approved Q&As, 500 answered turns, 60 audio minutes and 10 rendered video minutes per month. |
| Live Streaming | HK$2,499/month | Content Studio plus a custom interactive avatar that answers from an advanced company database in live Cantonese or English video conversations. | Up to 100 approved Q&As, 1,000 non-live answered turns, 120 non-live audio minutes, 10 rendered video minutes and 150 live session minutes per month, with one live session at a time. |
| Enterprise | Custom quote | Corporate AI Ambassadors connected to AI agents and business systems as part of a scoped transformation engagement. | Discuss workflows and capacity. Options include multiple websites or avatars, CRM, bookings, messaging, approvals, single sign-on, dedicated deployment and support. |

The FAQ defines audio minutes as input plus output. Live streaming is measured by connected session time. Rendered video, non-live audio and live sessions have separate allowances. The mockup presents these values as proposed pilot limits.

## Dedicated service page changes against the earlier snapshot

| Earlier service snapshot | Latest mockup |
| --- | --- |
| An audio-driven hero describes turning one portrait and a recording into a talking video. | Leads with homepage customer service and approved corporate knowledge. Video production and live interaction are separate paid options. |
| Three interactive steps explain Portrait, Voice and Synthesis, including motion and video generation. | The visitor-facing page leads with six capabilities and one short Sophie Q&A panel. The existing synthesis workflow remains useful as a linked technical demo or product workspace. |
| Example Applications shows customer support, English training and Cantonese dubbing samples. | Condenses these into practical features and plan descriptions and keeps a link to avatar and voice examples. The team should preserve the original media and its entry points. |
| Demo CTAs lead to the demo workspace. | The main hero demo CTA jumps to the scripted Sophie example. The dedicated link should lead to the confirmed voice/avatar demo route from production source. If the landing page and current demo share a route, resolve that before changing the homepage link. |
| The prior review applied the earlier shared site shell around the original product body. | The new marketing mockup uses GEO V5 as the design reference and adds the AI AMBASSADOR secondary navigation, the four proposed cards, a focused FAQ and a dedicated enquiry band. |

## Handoff and acceptance

1. Confirm what repository, revision and route actually serve the dedicated production service. A docs-only mockup and an earlier HTML capture are design evidence. Use the deployed app source for the engineering patch.
2. Integrate the new dedicated landing layout using the project's shared header, menu and footer. Preserve current actual service and homepage handlers, generated samples, video assets, embedded workspaces and enquiry wiring. Keep AEO and unrelated homepage modules outside this implementation.
3. Verify the live destinations for Video Studio, AI Transformation, All Solutions, Use cases and Security & governance. The mockup uses homepage section links as preview destinations. Route the voice-example link to the existing dedicated demo view, without linking it back to the new landing page.
4. Confirm product, commercial and operations sign-off on the proposed pricing, entitlements, languages, custom avatar scope, capabilities and support terms before public rollout.
5. On staging, test desktop and small-screen navigation, the English default and Traditional Chinese switch, all four prices and unit labels, details, sample-source and staff-handover states, real demo access, and the actual enquiry path. Check keyboard and focus, asset loads, deep links and horizontal overflow.
6. This handoff verifies the static preview revision. Production route mapping, deployment and service checks on the dedicated subdomain remain pending.

## Key decisions across recent mockup revisions

- Switched from the early cream hero and Chinese-first draft to the exact GEO V5 design reference and English-first language selection.
- Replaced Core Ambassador with Corporate AI Ambassador and made avatar selection from the library and basic knowledge setup explicit.
- Positioned Content Studio as same-avatar production, Live Streaming as a custom interactive avatar connected to an advanced company database, and Enterprise as AI transformation with ambassadors, agents and business systems.
- Moved Enterprise into the same pricing-card grid as the three monthly plans. Removed lip-sync terminology from customer-facing copy.
- Reused the GEO V5 main-header structure and mobile menu. Simplified the secondary label to **AI AMBASSADOR** and removed the language qualifier from the hero headline.
