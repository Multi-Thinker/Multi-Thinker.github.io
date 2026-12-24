# Talha Habib — pre-deployment review
Repository: https://github.com/Multi-Thinker/Multi-Thinker.github.io (main), CNAME talhahabib.com. No remote changes have been made.

## Run locally
- To rebuild: Node 22 and Python 3.12 + Pillow (pip install Pillow==11.3.0), then `npm run build`.
- To review the prebuilt version: unzip this bundle and run `npm run preview` from this directory (Python needed), then browse http://localhost:8080. The site requires a static HTTP server; opening a single index.html as file:// will not resolve the root-relative assets.
- `npm test` validates all static pages, internal links, metadata, social image dimensions, portrait payload and domain mapping.
- The GitHub Pages workflow is manual-only until separately authorized. Configure Pages to use GitHub Actions before invoking; preserve existing custom domain. No deployment executed. A legacy cache-worker retirement script is included to avoid old cached pages, and /blog forwards to /playbook.

## Review checklist
- 23 separate canonical pages (home, 7 sections, links, 9 case studies, 5 playbook articles), full HTML in every page; one approved presentation shell, same section data for terminal and regular visitors. Home nav selects an art/section preview; section CTA opens the direct page. Direct page navigation links remain normal links.
- Old repo's profile links, icons, npm profile and two repository-documented packages (idunique and web-technology-detector), CodePen, LinkedIn, Toptal, Credly, Calendly and Google Calendar. Verification of current npm registry status, Credly live badge, meeting destinations and current Toptal availability remains pending. Current CV email used. Public PDF derived from V6 with personal phone removed; source CV unchanged.
- Article content is drafted from the approved working topics; review author voice and client-specific facts before publishing. No fabricated dates or LinkedIn posts; Community links to actual LinkedIn profile. Public client screenshots/code not included.
- OGP cards generated as 1200×630 PNGs, with FIFO lanes cover and portrait graphic. JSON-LD ProfilePage/Person, Article, CreativeWork, breadcrumbs, canonical URLs, sitemap, RSS, robots and optional llms.txt. Search eligibility isn't a promise of ranking or citation.
- Portrait: original approved draft 54,000 position/normal/RGB records retained byte-for-byte; 54,000 additional true mesh surface samples available in upper half of density control. 50% default = original 54,000 before occlusion. Depth sorted full precision, adaptive rendered dot radius for small art frame, unchanged solid QEM 27,500 faces. Original source GLB and uploaded draft remain untouched, not included in the delivery archive.
- Local static tests and canvas/interaction mock passed. Chromium binary unavailable in the current execution environment: full browser/responsive and actual-device performance checks still pending. The mock render is an art render, not a real browser screenshot.
- No new design navigation, geometry reconstruction, Git commits, DNS or deployment. Review bundle includes source and prebuilt static output, excluding original private resume source and development-only scripts requiring source assets.
