# Gemini prompt — implement the SAMPAN.ai Enterprise AI Transformation page

Copy the prompt below into Gemini with the active production repository and the [live comparison](SAMPAN-ENTERPRISE-AI-TRANSFORMATION-LIVE-COMPARISON.md). The [standalone HTML](../SAMPAN-Enterprise-AI-Transformation-Mockup.html?raw=true) is for visual review.

---

Implement the approved **Enterprise AI Transformation / 企業 AI 轉型** service view in the active SAMPAN.ai production source and return a reviewable patch. Inspect the repo instructions, router or panel state, layout, locale dictionaries, SEO metadata, and current contact action before editing.

## Baseline and source references

On 31 December 2026, selecting **AI Transformation** from the live main nav opened an in-app service view at the homepage URL. It showed the older AI Agent Onboarding heading, a short purchase-approval description, three capability cards and an enquiry CTA. That CTA opened the existing contact dialog. Its shared footer showed the VX Real credit. Confirm the current implementation before making changes.

Use these versioned references:

- `apps/web/mockup/en-ai-agent-onboarding.html` and `apps/web/mockup/zh-hant-ai-agent-onboarding.html` for approved content and anchors.
- `apps/web/mockup/assets/enterprise-transformation.css` for layout and styling reference.
- `apps/web/docs/SAMPAN-ENTERPRISE-AI-TRANSFORMATION-LIVE-COMPARISON.md` for the comparison and rollout checklist.
- `apps/web/SAMPAN-Enterprise-AI-Transformation-Mockup.html` for visual review.
- [DocMIDE arXiv preprint](https://arxiv.org/abs/2609.24092) for the research numbers and fine-tuning wording.

## Implement the view

1. **Shared shell and routing.** Retain the shared SAMPAN.ai navbar, service order, All Solutions, Book a demo, and English/Traditional Chinese switch. Make the nav, relevant catalogue card and footer entry open the same updated view. Keep current route semantics and check actual old links before adding redirects. The offline HTML filenames are review references.
2. **Hero and service cards.** Use **Enterprise AI Transformation** as the H1 and the approved introduction. Place **What we can help you build** in the hero beside the lead and primary action. Link the four entries to `#workflows`, `#product-scaling`, `#private-ai` and `#market-expansion`. Use the detailed cards for workflow automation and integration, AI product launch and scaling, custom and private AI systems, and growth and market expansion. Keep the old purchase example out of this hero and keep any existing demo reachable from its established location.
3. **Delivery.** Under `#delivery`, implement the four approved stages in order: **Assess and prioritise**, **Build and validate a pilot**, **Integrate and launch**, and **Monitor and expand**. Each stage needs its approved explanation and **What you get** output. Keep the baseline, approved data, human approvals, monitoring and operating handoff explicit. Use the draft's two-column treatment on wider screens and one column at narrower widths.
4. **Research.** Under `#research`, present DocMIDE as a fine-tuning framework for evidence-grounded document extraction, with Qwen3.5-4B as the study's base model. Show 70.8% and 95.9% field accuracy on the published 4,151-pair benchmark. Keep the metric label and preprint link adjacent to the comparison. Describe self-hosting as an option to evaluate with the customer's documents and deployment constraints.
5. **Styles and branding.** Match the shared SAMPAN.ai cream, warm gold, navy and burgundy palette and typography. Build with the project's existing tokens and components, using the CSS as reference. Use SAMPAN.ai-only branding here, including page copy, source-link labels, logo alt text, URLs and metadata. Hide the VX Real credit on this view with the shared footer's supported configuration or a narrowly scoped option. Keep other pages' footer configuration intact. Leave historical portfolios and client examples out of this page.
6. **Enquiry.** Keep the approved **Discuss your AI project** flow. The hero can lead to the closing enquiry section at `#enterprise-contact`. For the final action, reuse the live contact dialog or an approved live homepage contact flow and preserve existing validation, locale, service-interest selection, destination and tracking behavior. The standalone website link is an offline sharing accommodation. Do not use an invented contact URL or mailbox.
7. **Metadata and functions.** Apply the current production indexing and canonical conventions and update the page-specific content. The static review's `noindex` is for preview use. Preserve the other services, AEO tools, Ambassador demo and contact behaviors. The homepage has a separate implementation prompt in this PR.

## Acceptance and handoff

- Test English default and the Traditional Chinese switch. Verify the activated nav state, all hero card anchors, keyboard navigation, sizing and no horizontal overflow at mobile and desktop widths.
- Check that the new layout shows four service cards, four explicit stage deliverables and the research benchmark with its preprint. Verify the absence of VX Real text or linked brand assets on the rendered Transformation page. Check that unrelated pages still render their existing footer.
- Verify the enquiry action opens the intended live flow on staging and preserves the correct language and service context. Use a test destination or mocked requests for form tests and confirm the success, error and retry behaviors already supported by the current handler.
- Run the repo's lint, type checks, tests and build. Report exact commands, outputs and any remaining route, metadata or enquiry questions. Provide the changes as a reviewable diff or draft PR with a staging view. Leave production deployment to the team after approval.

---
