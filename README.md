# Talha Habib — Signal, v2 review candidate
Repository: https://github.com/Multi-Thinker/Multi-Thinker.github.io. Production: https://talhahabib.com. This candidate is not committed or deployed.

## Start
Node 22+, Python 3.12+, Pillow 11.3.0 (`python3 -m pip install Pillow==11.3.0`). No frontend npm dependencies.
- `npm run check` — validate configuration, rebuild, run static and visitor endpoint tests.
- `npm run preview` — serve prebuilt dist at http://localhost:8080. Do not open index.html directly.
- `npm run release` — build/check and stage the source plus compiled output in release/ for inspection or a GitHub Pages branch-root release. Does not touch Git or deploy. Compare staged files against the existing repo before replacing old generated routes/assets; keep the custom domain and Pages settings.
- `npm run audit:lighthouse` — optional Lighthouse HTML report against production; needs a local Chrome installation and npm access. To audit a local preview use `npx lighthouse@12 http://localhost:8080 --output=html --output-path=./lighthouse-local.html`.
- Manual GitHub Actions workflow remains available for a future switch to Actions-based Pages; current branch-root hosting does not need a change in Pages source.

## Configuration — edit config/site.json, not the renderer
| Group | Purpose |
|---|---|
| site | identity, origin, title, availability and existing publication date |
| palette / shades | CSS accent, backgrounds, text, borders, radar, network, legend |
| typography | type families, fluid heading and brand sizing, body, article, nav/control sizes |
| layout | mobile/tablet/large/ultra breakpoints, maximum width, artwork minimum heights |
| animation | transition/hold/easing, cursor, pulses, marker movement, ambient net and radar, max FPS/DPR/pixels |
| animation.autoAz | minDeg/maxDeg/startDeg, full back-and-forth periodMs, enabled, manual pause |
| animation.manualAz | drag and scrolling sensitivity, angle caps, button step |
| animation.particles | density/dot/radius defaults and bounds, shape point count, signature RGB gradients |
| links / profileLinks / navigation | destinations, visible text, icon keys, profile order and nav labels |
| og | artwork palette, type sizes, grid, fixed approved 1200×630 layout |
| analytics | GA4 ID, optional event flags, visible article-engagement threshold, DNT/GPC |
| searchVerification | Google and Bing ownership tokens (public meta tags) |
| visitors | optional consent-based Worker endpoint; never put credentials here |

Example: autoAz minDeg -45, maxDeg 70, startDeg 0, periodMs 70000. Set manual bounds to encompass automated bounds. accentHoldMs 6000 means six seconds at each accent, beyond transition time. Change icon by adding a trusted local SVG to assets/icons and assigning its filename including .svg to the link (existing bare icon keys use PNG). Existing localStorage choices intentionally override new tuning defaults until reset in browser site settings. Config is public, not an .env secret file. Some composition-specific rendering math and CSS details remain internal.

## Authoring
`npm run new:post -- my-topic "My Topic"`
`npm run new:page -- my-page "My Page"`
Edit the resulting JSON in content/posts or content/pages: title, description, parts (heading/text), references (label/href), and section for pages. Drafts are excluded. 
`npm run publish -- post my-topic` (or page my-page) promotes to local published content, validates and builds; no remote commit/deploy.
`npm run ogp -- --id playbook-my-topic` generates one card from current route index; `npm run build` refreshes the index, cards, sitemap, feed, llms.txt and metadata. Add --force to invalidate a card's local build cache. Generated default motifs are not bespoke editorial illustrations; the approved FIFO cover is preserved.
Existing article/case study source is src/content.mjs; newer content uses JSON files.

## Asset strategy
Fingerprinted JS/CSS/portrait files, cached deterministic lossless OG PNG builds, native gzip decompression for the complete portrait, raw binary fallback. Load the portrait only on About activation; all 108,000 position/normal/RGB records and all 27,500 solid triangles are identical to the existing payload. Runtime bounds and reduced-motion support retained; no fidelity reduction. No service worker caches indefinitely: old workers retire, and browser/host HTTP caching applies. GitHub Pages controls its HTTP cache headers; content hashing avoids stale asset URLs.

## SEO and alerts
Static canonical routes, visible cover images, dimensions/alt text, Article author and publication dates, JSON-LD, sitemap, RSS, robots and optional llms.txt. These support discovery rather than guarantee citation or ranking. Verify production URLs and measured Lighthouse after approval/deploy.
See visitor/README.md for optional free-plan Cloudflare Worker + private Discord or email (Resend) alerts, with Telegram as an optional legacy provider. Configured for Discord: minimal page/country alerts default on, with opt-out, DNT/GPC and durable delivery retries. GA4 remains opt-in.


## Analytics / search onboarding
Existing GA4 property: talhahabib.com (web stream G-1PQ8EF5FQS). The analytics script loads only after independent opt-in from the footer Privacy control; advertising storage and personalization are denied. Enhanced measurement was disabled to avoid automatic collection of link URLs, form activity or duplicate interaction events. Only selected event categories and query-free page/referrer paths are supplied. No terminal commands or text inputs are recorded. Discord remains a separate, optional once-per-session alert, not a reporting database. The footer controls permit declining both or changing either choice.
After release: verify ownership in Google Search Console and Bing Webmaster Tools, submit https://talhahabib.com/sitemap.xml to each, link GA4 with Search Console, then validate a consented visit in GA4 Realtime and run Lighthouse on production. Sitemap, canonical markup, structured data, and llms.txt remain independent of analytics. Consent, blockers, and browser privacy features limit measured traffic.
