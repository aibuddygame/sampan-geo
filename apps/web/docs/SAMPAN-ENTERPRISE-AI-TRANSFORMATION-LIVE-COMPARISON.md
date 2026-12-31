# Enterprise AI Transformation — live service view comparison

**Reviewed 31 December 2026, Hong Kong time.** Opened SAMPAN.ai, selected **AI Transformation** in the main navigation, switched between English and Traditional Chinese, and opened the live enquiry dialog. Production displayed the service view while the browser address stayed at the homepage. Contact delivery and any dedicated production route remain to verify in source. [Live SAMPAN.ai homepage](https://www.sampan.ai/)

[English mockup](../mockup/en-ai-agent-onboarding.html) · [Traditional Chinese mockup](../mockup/zh-hant-ai-agent-onboarding.html) · [Standalone bilingual HTML](../SAMPAN-Enterprise-AI-Transformation-Mockup.html?raw=true) · [Gemini implementation prompt](GEMINI-ENTERPRISE-AI-TRANSFORMATION-PRODUCTION-PROMPT.md)

## What changes for the customer

The live view introduces AI agent onboarding through a short purchase-approval example and three capability cards. The mockup expands it into an **Enterprise AI Transformation** landing page. It presents the four things SAMPAN.ai can help build, explains the deliverables at each stage, and gives visitors evidence of the team's document intelligence research.

| Area | Live service view | Approved mockup and production direction |
| --- | --- | --- |
| Entry points and shared navbar | AI Transformation in the navbar and Enterprise AI Transformation in the footer and solutions catalogue. The English/Traditional Chinese switch works on the live view. | Same shared navigation and service order. Indicate the active service. Keep both languages, the Book a demo action, and each existing entry point. Confirm the application's route or panel identifier before editing. |
| Page title and lead | English heading is AI Agent Onboarding for Business Transformation. The introduction focuses on rules, owners and a measurable workflow pilot. Traditional Chinese similarly leads with AI agent onboarding. | **Enterprise AI Transformation / 企業 AI 轉型** leads with putting AI to work in the systems teams already use. The new introduction covers selecting, building, testing and deploying a workflow. Update the localized page title, description and social copy according to the production metadata system. |
| Hero visual and actions | A short text introduction. The purchase-approval scenario is in the service coverage section. | A two-column hero groups the intro and project/service actions beside **What we can help you build**. Four links jump to the detailed service cards. The purchase example from the live view and earlier draft gives way to this broader overview on the service page. |
| Service coverage | Three cards cover baseline cost and rework, existing software integration, and approval and handover. | Four cards cover workflow automation and integration, AI product launch and scaling, custom and private AI, and growth and market expansion. Each adds specific supported activities. |
| Delivery model | The three live cards briefly mention baselines, pilot criteria, review and expanding to other teams. | **From one workflow to a rollout** is a dedicated four-stage section. Each stage explains the work and ends with a visible **What you get** deliverable. |
| Research | The observed Transformation view contained no research section or model benchmark. | **Research & Lab** covers DocMIDE, the document evidence workflow, the Qwen3.5-4B fine-tuning and the research comparison chart. The paper remains linked. |
| Colour and layout | Light service layout with the existing shared SAMPAN.ai shell. | Uses the rest of the mockup's warm cream and gold hero, navy text, burgundy buttons, light borders, and consistent spacing. Text and cards stack at narrow widths. Reuse production design tokens and responsive utilities. |
| Branding | The shared live footer has the Powered by VX Real credit. | Transformation uses SAMPAN.ai branding only throughout the new copy, metadata and footer. Scope any footer presentation change to this view, since other pages share the footer. The design uses current capabilities and research without a portfolio or past-client section. |
| Enquiry | **Discuss an enterprise AI project** opens the live SAMPAN.ai dialog. The dialog includes Name, Work Email or Phone, service interests, and Message. | The hero action jumps to the closing enquiry section. The linked mockup then uses the latest homepage contact form. The standalone points to SAMPAN.ai to book a demo. Reuse an existing approved production enquiry action and preserve the non-home dialogue behavior unless the homepage contact rollout provides an approved replacement destination. |

## Four service links in the hero

| Mockup anchor | Service | Copy and features |
| --- | --- | --- |
| `#workflows` | Workflow automation & integration | Document and data processing, structured records, existing applications, business rules and approvals. |
| `#product-scaling` | AI product launch & scaling | Review a prototype's security, reliability and architecture, then plan deployment, rollout and technical support. |
| `#private-ai` | Custom & private AI systems | Knowledge retrieval, document tools, tailored assistants, and evaluation of specialist models and self-hosting where suitable. |
| `#market-expansion` | Growth & market expansion | Customer and market research, followed by controlled creative or campaign experiments. |

## Delivery stages and what the client sees

| Stage | Work | Deliverable in the mockup |
| --- | --- | --- |
| Assess and prioritise | Map people, system dependencies, available data, routine cases and the baseline for time, errors or rework. Select a pilot with an owner and clear criteria. | Workflow map, baseline and agreed pilot brief. |
| Build and validate a pilot | Test a working prototype on approved examples and exceptions. Compare results with staff decisions and define the handoff boundary. | Prototype, evaluation results and a decision on whether to proceed. |
| Integrate and launch | Connect approved systems, configure permissions, approval steps and logging, rehearse the fallback, and start with a small group. | Controlled release, operating instructions and a named owner. |
| Monitor and expand | Track quality, exceptions and cost per case. Use staff feedback to plan fixes and decide which workflows are next. | Performance review, improvement list and phased rollout plan. |

## Research wording and measurement

DocMIDE is a fine-tuning framework for extracting or deriving difficult document fields by explicitly retrieving visual evidence. The preprint reports field accuracy of **70.8% before training and 95.9% after training** on a **4,151-pair implicit extraction benchmark** using Qwen3.5-4B. Show these as research results. Customer performance should be measured on their own documents during a pilot. Keep private or self-hosted deployment worded as an option to evaluate. [DocMIDE preprint](https://arxiv.org/abs/2609.24092)

## Production implementation boundaries

- Implement the new customer-facing service view using the active project's components. Keep the existing navigation state and service entry points. The `*-ai-agent-onboarding.html` files are offline references.
- Reuse the current locale switch, site navigation, footer component and contact workflow. Configure SAMPAN.ai-only branding for this view. Any separately deployed product page, API, contact transport or shared branding outside Transformation is outside this review.
- Keep the latest homepage mockup and its implementation prompt as a separate handoff track within this PR. [Homepage comparison](SAMPAN-HOMEPAGE-LIVE-COMPARISON.md)
- Use the standalone HTML for visual review and use the linked bilingual files for content, anchor and layout references.

## Verification

- **Live:** Checked the nav entry, two language views, service headings and fallback footer credit. Opened the enquiry dialog without entering or sending details.
- **Mockup:** Checked the four hero destinations, four rollout deliverables per language, research values, shared navigation and absence of VX Real identifiers in the Transformation HTML. Verified standalone and ZIP contents against the checked-in mockup.
- **Staging:** Verify the actual production route or panel, mobile layout, locale behavior, scoped footer credit, and enquiry handling before release.
