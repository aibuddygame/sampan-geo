# SAMPAN.ai HTML mockups

This bilingual set uses the same SAMPAN.ai header, four-service navigation, language switch, Book a demo action and footer across the home, service and supporting pages.

Download [the complete ZIP](https://github.com/aibuddygame/sampan-geo/blob/codex/four-solution-mockup-handoff/apps/web/SAMPAN-Website-Mockup.zip), extract it and open the English or Traditional Chinese homepage. Keep the assets directory next to the HTML. GitHub's file view shows the HTML source.

| Page | English HTML | Traditional Chinese HTML | Intended live route |
| --- | --- | --- | --- |
| Homepage | [index.html](index.html) | [zh-hant.html](zh-hant.html) | `/` |
| Corporate AI Ambassador | [en-ambassador.html](en-ambassador.html) | [zh-hant-ambassador.html](zh-hant-ambassador.html) | `/ambassador` |
| AnswerTrace SEO / GEO / AEO | [en-seo-geo.html](en-seo-geo.html) | [zh-hant-seo-geo.html](zh-hant-seo-geo.html) | `/seo-geo` |
| AI Video Studio | [en-video-studio.html](en-video-studio.html) | [zh-hant-video-studio.html](zh-hant-video-studio.html) | `/video-studio` |
| Enterprise AI Transformation | [en-ai-agent-onboarding.html](en-ai-agent-onboarding.html) | [zh-hant-ai-agent-onboarding.html](zh-hant-ai-agent-onboarding.html) | `/ai-agent-onboarding` |
| Supporting pages | HTML files in this folder | Files prefixed `zh-hant-` | Same page slugs |

Traditional Chinese service and supporting routes add the `/zh-hant` prefix. The homepage cards and navbar lead to the first-party service pages. The AnswerTrace and Ambassador pages use their live product body designs inside the shared SAMPAN.ai shell. The product page bodies use the English copy shown by the live products in both language routes. The preview links onward to the actual tools, and the Ambassador audio and video examples play from the product site.

The HTML uses relative links and shared CSS. Navigation, language switching, FAQ disclosures, and the product walkthrough steps work offline. The contact links open an email draft. The product demos require internet access, and the mockup disables app-only prototype controls. For implementation and review context, see [the mockup handoff](https://github.com/aibuddygame/sampan-geo/blob/codex/four-solution-mockup-handoff/apps/web/docs/MOCKUP-HANDOFF.md). This export is a design and routing reference for the live implementation.
