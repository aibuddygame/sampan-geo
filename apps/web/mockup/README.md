# SAMPAN.ai service page review

Open [index.html](index.html) in a browser after downloading or checking out this branch. Keep the assets folder beside the HTML. GitHub shows the file source.

| Review page | What to inspect |
| --- | --- |
| [AnswerTrace](aeo.html) | Shared header and footer, existing research walkthrough, SEO and GEO / AEO content, and the link to the live tools |
| [Corporate AI Ambassador](ambassador.html) | Shared header and footer, portrait, voice and synthesis stages, English and Cantonese samples, and the link to the live demo entry |
| [Public homepage](https://www.sampan.ai/) | Reference for the SAMPAN.ai logo, four-service navigation, demo button, bilingual switch and compact footer |

You can also serve this folder from the repository root.

```sh
python3 -m http.server 30102 --bind 127.0.0.1 --directory apps/web/mockup
```

Open [http://127.0.0.1:30102/](http://127.0.0.1:30102/). Both pages use the same [layout script](assets/sampan-shell.js), [stylesheet](assets/sampan-shell.css) and logos. The language switch changes the shared interface and leaves the two product walkthroughs in their original English. The demo button takes reviewers to the public homepage where the contact form is available. Product APIs, dashboard sessions and the Ambassador demo run on their original sites. The Ambassador live demo displayed a Coming Soon screen during review.

## Integrate into the service apps

1. Use the production homepage layout components if their source is available to both apps. This review also includes a portable layout using the same visual reference. Copy `sampan-shell.css`, `sampan-shell.js`, `icon.svg` and `vxreal-logo.png` together into the service app's public assets. The script resolves the logos alongside itself.
2. Mount `<sampan-site-header data-service="aeo"></sampan-site-header>` or `<sampan-site-header data-service="ambassador"></sampan-site-header>` before the existing application content. Mount `<sampan-site-footer></sampan-site-footer>` after it. Load the stylesheet and load the script once after both elements exist. Use the production site's initial locale as needed. Use the `sampan-locale-change` event if the application supports matching body translations.
3. Keep the same views, state, APIs and event handlers. Place AnswerTrace's Home, SEO Helper, GEO / AEO Helper and Dashboard controls inside its application area. Place the Ambassador walkthrough and Live Demo controls inside its application area, using **Corporate AI Ambassador** for the product label. The static walkthroughs are only for visual review.
4. Bind the `sampan-book-demo` event to the existing SAMPAN.ai enquiry flow once its source is available. Call `event.preventDefault()` in that handler to override the homepage fallback. The live Video Studio and AI Transformation buttons use homepage state without a separate URL. Their preview links use the homepage Video Studio section and solutions section respectively.
5. On staging, compare desktop and mobile with the homepage. Check the mobile menu and keyboard focus, both languages, service links, live enquiry flow, both audit helpers, Dashboard and Ambassador media and demo access before release.

Earlier full-site mockups and the downloadable archive are available at the [PR #4 merge commit](https://github.com/aibuddygame/sampan-geo/tree/8318b2b7df30769976de9da6c4e8281fe8a2ec1a/apps/web). This branch's preview folder contains the files for the two service pages.
