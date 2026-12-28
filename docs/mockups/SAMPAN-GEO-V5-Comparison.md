# SAMPAN GEO | Live Home to V5

**Engineering handoff · 28 December 2026 · Home / Introduction only**

The current page teaches how AI finds a website. V5 starts with a commercial question about competing for recommendations, shows evidence a customer can interpret, then offers a free check, a plan or a conversation. Preserve the working product behind those choices.

## What was checked

- On [www.sampan.ai](https://www.sampan.ai/), selecting SEO / GEO / AEO opened the service inside the corporate shell. The observed URL remained at the root. Introduction and Demo Dashboard were distinct views. The corporate homepage also has a short solution card and FAQ. Both stay intact.
- On [aeo.sampan.ai](https://aeo.sampan.ai/), the standalone app used Home and Dashboard. Its SEO form, question simulator and dashboard opened through the menu. Neither an analysis nor a configuration save was submitted. No separate /aeo route is assumed.
- [V5 reference](https://github.com/aibuddygame/sampan-geo/blob/b89ab8a7ea6e476cc0f8bd912a0c9b6c48d67a4a/docs/mockups/SAMPAN-GEO-V5.html) matches the enclosed HTML byte for byte. It is an offline design reference with simulated actions.
- [Application source inspected](https://github.com/aibuddygame/sampan-geo/tree/b242a1307af8eda91e1c3d485da95f00e2f58701/web) matches the standalone menu. The separate corporate build and its deployment relationship are unconfirmed. The code review is not proof that both sites deploy the same commit.

## 1. Screen-by-screen comparison

| Area | Existing experience | V5 design and implementation implications |
|---|---|---|
| Corporate entry | Corporate page presents SEO / GEO / AEO as one solution among four, with a short readiness assessment introduction. | Preserve this route into the service. Replace only what users see after selecting the service introduction. |
| Header | Corporate version already has SAMPAN.ai navigation, booking and language controls. Standalone begins with its own app bar. | V5 puts a white SAMPAN.ai header over a navy product bar. Reuse a host header once. Add the corporate row only to standalone Home where missing. |
| Corporate navigation | Five navigation choices, including the current SEO / GEO / AEO solution. | Keep the current order, burgundy active underline, booking button and language control. Mockup instructions to pick a menu item are placeholders. |
| Service name | AnswerTrace appears alongside a separate square globe icon, in the hero and in repeated brand messages. | SAMPAN GEO in white and gold. Remove the legacy badge, image, old alt text, repeated wordmarks and hidden strings from the new public experience. Retain the SAMPAN sail. |
| Product navigation | Corporate uses Introduction, SEO Helper, GEO / AEO Helper and Demo Dashboard. Standalone uses Home and Dashboard at the ends. | V5 uses Home and Dashboard plus both helpers. Gold active indicator replaces mint. Keep existing view identities and access rules. Preserve Demo Dashboard wording where needed to identify the corporate demo. |
| Page hierarchy | Compact, dark, centred app layout with four main Home components. | Wider landing page with full-width hero, tool strip, example, process, pricing, FAQ, final invitation and footer. Keep non-Home containers unchanged. |
| Palette | Near-black/slate app surfaces with cyan/emerald accents. Main company site uses a lighter corporate shell. | Navy product identity, white and gold hero text, burgundy actions on light panels, cool grey reading areas. Darker than the corporate site but lighter through the body than the current app. |
| Hero | Bordered dark card, loss-focused headline, rotating questions and warning/solution strips. | One stable question, “Does AI recommend you or your competitors?” Body copy distinguishes recommendations, website citations and pages to improve. Remove the carousel and alert strips. |
| Hero artwork | Text and alerts occupy the right column. | Gold sail at the centre of a dotted navy globe with orbit lines and sample metric cards. V5 draws a static canvas. No animation service or live data feed is needed. |
| Hero actions | Main checks appear later in the educational content or in navigation. | Put the free visibility check first and the local example second. Make it clear the free experience simulates one buyer question. |
| Shortcuts | Checks are distributed across two explanatory pillars and the benefits area. | Add a strip with SEO Helper, GEO / AEO Helper and Demo Dashboard directly below the hero, with icons and single-line descriptions. |
| Original research animation | A three-step question, research and response diagram supports replay and individual steps. | Retire from Home. Show the commercial example first. Retain the research visualisation inside the existing simulator. |
| Original content inventory | Four blocks describe pages, direct answers, specifications and proof. | These no longer have standalone cards. Retain examples of missing details and supporting sources in the workflow and readability example. |
| Original pillars | Two panels explain discovery versus interpretation, each with a site-check action. | Move the difference to the FAQ and put the actual tools earlier. Do not remove either tool. |
| Original benefits | Four cards cover recommendations, visible details, buyer questions and fixes. | Replace generic benefit cards with a worked example, observed issue and corrective action. |
| Analytics example | No comparable Home preview. The dashboard is a separate application view. | Introduce fictional Harbour Accounting / 海港會計 with a 20-answer, four-week sample. Three switchable panels update values, a trend and a recommendation. |
| Workflow | Existing three steps describe what the agent does. | Four expandable steps describe what a customer and the team do. Agree on questions, inspect evidence, check readability, approve edits and repeat the checks. |
| Readability | The old Home describes what a crawler can retrieve. | Interactive example compares raw HTML, rendered content and extracted text. Show why a price can disappear. This example is separate from dashboard Content Analysis. |
| Commercial offer | No plan comparison on the observed Introduction or standalone Home. | Three plan cards, Growth highlighted in soft gold, plan-specific enquiries and a link back to the free tools. No checkout. |
| FAQ | Corporate FAQ covers multiple products. No dedicated four-item FAQ in the previous service Home. | Add service-specific answers on terminology, model availability, limits of recommendations and agency pilots. Keep corporate FAQ unchanged. |
| Closing action | Education ends with SEO and GEO actions and benefit cards. | Invite visitors to bring one real buyer question to a SAMPAN GEO demo. General and plan enquiries should preserve their context. |
| Footer | Existing corporate footer includes other solutions, resources, About, Contact and VX Real attribution. | Standalone mockup has a compact SAMPAN.ai footer with use cases, governance, contact and Powered by VX Real. Keep the host footer intact if present. |
| Language | Standalone source uses English strings. Corporate shell already has a language switch. | English first for new visitors, Traditional Chinese available throughout Home, including examples, charts, labels and enquiry states. Respect a deliberate language selection. |
| Metadata | Standalone layout includes old brand titles, logo references, social previews, a WebApplication name and a VX Real URL. | Use the GEO identity and correct host URL for service-owned metadata. Never copy the offline noindex directive into production or globally rename the corporate homepage. |
| Mobile | Standalone uses a single flex menu in the inspected source. | V5 collapses corporate navigation, stacks the product wordmark and controls, switches to two rows on narrow phones and stacks cards. Keep all four destinations accessible. |

## 2. Behaviour that must differ from the offline HTML

| Control | Offline V5 | Production behaviour |
|---|---|---|
| SAMPAN.ai mark | Opens corporate root | Use existing corporate home action. |
| SAMPAN GEO mark / Home | Jumps to intro | Select Home and bring its heading into view. |
| SEO Helper | Opens sample modal with a fictional page and score | Open the existing URL scoring form, including its validation and results. |
| GEO / AEO Helper and primary hero button | Open a sample question modal | Open the existing simulator with customer question and optional URL. No automatic scan. |
| Explore sample results | Scrolls to demo | Keep local, labelled and free of network calls. |
| Dashboard navigation and demo shortcut | Both point to the illustration | Open the existing full dashboard or existing corporate demo directly. Preserve permissions. |
| Full dashboard | Modal with root URL and menu instructions | Use the actual dashboard selection handler, avoiding a round trip to Home. |
| Readability example | Three fictional states | Retain as illustrative. If a real content analysis deep link already exists, reuse it. Otherwise open the real dashboard with directions. |
| Plan / demo / contact | Creates a draft from website and buyer question and offers a mailto link | Reuse approved enquiry flow. Preserve selected plan and language. If only email is available, identify it as a draft, with no false sent state. |
| Other corporate services | Several controls merely explain where to click | Use verified corporate actions. Do not fabricate URL paths or publish instructional placeholders. |

## 3. Example data and interpretation

| Panel | V5 metrics | Four-week series | Customer takeaway |
|---|---|---|---|
| Visibility | 80% mentioned, 45% citing the site, 6 cited URLs | 60, 80, 80, 100% | 16 of 20 answers mention the firm and 9 cite the website. Inspect third-party sources. |
| Competitors | 32% share of voice, 3 competing brands, 12 co-mentions | 20, 30, 33, 40% | 16 of 50 brand mentions belong to the firm. The denominator is mentions, not answers. |
| Accuracy | 85% accurate, 2 incorrect and 1 unverified | 60, 80, 100, 100% | 17 of 20 accurate. Two wrongly include audit work. Clarify fees and repeat the test. |

The hero repeats 80%, 45% and 32%. Keep the sample label visible. The four-week charts show the first metric in each panel. Do not infer the period total by averaging percentages without denominators. Explain that the fictional HK$900 monthly fee appears after scripts load but disappears from extracted body text. It is unrelated to SAMPAN pricing.

## 4. Commercial decisions

| Term | Starter | Growth | Enterprise |
|---|---|---|---|
| Monthly charge | HK$680 | HK$2,480 | Discuss directly, no minimum displayed |
| Models | 1 selected | 3 selected | Agreed scope |
| Tracking | 50 prompts daily | Same 100 prompts daily on each model | Agreed frequency and limits |
| Comparisons | 3 competitors | 5 competitors | Multiple brands and markets by agreement |
| Deliverables | Mentions, citations, weekly and monthly reports | Cross-model comparison and suggested improvements in weekly and monthly reports | Discuss languages, integrations, dedicated support and co-branded reports |
| Action | Ask about Starter | Ask about Growth | Discuss your needs |

These are the agreed commercial terms. V5 itself still labels pricing provisional. For release, replace that internal copy with customer-facing enquiry wording and clearly identify anything still subject to availability. Do not silently reduce Growth to 60 prompts, increase its price or add an Enterprise floor. Confirm actual provider routing, full daily capacity, report delivery and the 21-metric inventory before making those claims. In the inspected Python code the engine label is recorded while the model client uses a configured VLLM_MODEL. That does not establish separate provider coverage.

## 5. Handoff and sign-off

Use the accompanying Gemini prompt with the HTML. Ask for two preview URLs or a clear note on which deployment could not be built. Compare both languages and all four menu destinations. Confirm real contact routing, metadata and service branding. Require the team to identify the corporate source before promising that a standalone change will update both sites. The marketing mockup alone delivers no new backend capability.
