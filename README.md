# Mohammed Yasin · Vortex Portfolio

Security engineer working on kernel-level offense and cloud-native defense. The homepage is a scroll-pinned three.js "vortex": seven curved project cards, one per entry of `PROJECTS`, spiral through a dark stage as you scroll, and each opens into a full case-study panel. The runtime has no bundler, no CDN, and no photo assets.

```bash
npm start            # or: node server.js, ./start.sh, start.bat
npm run build        # regenerate the static layer, OG image, sitemap, and SW
```

Open **http://localhost:7890**. Scroll (or drag, or use the keyboard) to travel the spiral, hover a card for a glint, and click it to open its case study.

## Content

All portfolio content is in [`public/js/config.js`](public/js/config.js):

| Export | What it drives |
| :--- | :--- |
| `SITE` | Canonical URL, title, description for generated pages and metadata |
| `OWNER` | Name, role, location/timezone, contact links |
| `ABOUT` | About summary and stats, also used by `/resume/` |
| `PROJECTS` | The vortex cards, case-study panels, `/work/` pages, sitemap, and service-worker precache. Each entry carries its own colour, ink, art layout, headline, and stats |
| `EXPERIENCE` | Experience timeline and résumé |
| `CLIENT_WORK` | Proprietary client work in the résumé |
| `SKILLS` | Skills list on the résumé and in JSON-LD |

To add a project, append an entry to `PROJECTS` (with its `colour`, `ink`, `layout` of `band`, `side`, or `full`, `headline`, and `stats`) and run `npm run build`. The scene sizes the spiral from `PROJECTS.length`, and the card art is drawn from the entry's data, so no other code changes are needed.

## Static layer

`npm run build` ([`scripts/build-static.js`](scripts/build-static.js)) generates:

- `/work/` — crawlable index of every project
- `/work/<id>/` — per-project case study with metadata, JSON-LD, and prev/next links
- `/resume/` — printable résumé with an honest "Print / Save as PDF" flow
- `/404.html`, `robots.txt`, `sitemap.xml`
- `assets/meta/og.png` — 1200×630 social card, generated without native dependencies
- `sw.js` — versioned offline cache; registered only over HTTPS (or `?sw=1` locally)

`index.html` also gets its no-JS and no-WebGL project lists injected from `config.js`, so those fallbacks cannot drift from the real content. The build is deterministic; CI fails if generated files are stale.

## Features

- **Scroll-pinned vortex**: a runway of `100svh + (N-1)*46svh` holds a sticky `100svh` stage. Scroll progress runs `0..N-1` and drives the camera along a spiral of curved cards. Motion uses exponential, frame-rate-independent easing, and the view snaps to the nearest card 170 ms after scrolling stops.
- **Two spiral rigs**: one for wide viewports and one for tall ones (aspect < .85), so phones and portrait windows get a composition of their own.
- **Procedural card art**: every card is drawn on a 1024×640 canvas in one of three layouts (`band`, `side`, `full`) from its project's colour, ink, headline, and stats. No photo assets.
- **Hover and click**: a raycast finds the hovered card, adds a glint, and shows a pill that follows the cursor. Clicking opens a shared-element flight of the card into its case-study panel (.95 s open, .85 s close).
- **Input**: wheel/touch scrolling, mouse drag-to-scroll, and keyboard (arrows, PageUp/PageDown, Space, Home/End, Enter to open).
- **Index dialog and Contact popover**: a quick list of every project and a lightweight contact popover.
- **Light and dark theme**: [`theme-init.js`](public/js/theme-init.js) applies the saved theme (`localStorage` key `rw-theme`) before first paint to avoid a flash.
- **Reduced motion**: with `prefers-reduced-motion`, easing, flights, and snaps are shortened or replaced with cuts.
- **Fallbacks**: without WebGL the page shows a plain row of cards. Without JavaScript it shows a static project list. The boot watchdog switches to the fallback if the scene stalls.
- **Deep links**: `/#/<project-id>` (e.g. `/#/neurontrace`) opens that project's case study. The hash updates as panels open and close.
- **Installable / offline**: manifest, generated icons, iOS standalone meta, and an opt-in service worker with network-first navigation.
- **Self-hosted type**: Anybody (variable, SIL OFL) for the vortex, and Space Grotesk + Space Mono for the static pages, all credited in [OFL.txt](public/fonts/OFL.txt), with no external font requests.
- **SEO / sharing**: canonical URLs, Open Graph / Twitter large-image cards, generated OG image, sitemap, robots, and JSON-LD for the person and each project.
- **Analytics-ready, not analytics-dependent**: [`analytics.js`](public/js/analytics.js) forwards events to `window.va`, Plausible, or gtag only if the host enables one, and always emits a `portfolio:analytics` DOM event.

## Vendored three.js and the CSP

three.js r170 is vendored at [`public/vendor/three@0.170.0/three.module.min.js`](public/vendor/three@0.170.0/three.module.min.js) (MIT) and imported through [`public/js/vortex/three.js`](public/js/vortex/three.js). The CSP (`script-src 'self'`, no inline scripts) rules out CDNs, inline scripts, and import maps, so the modules import it by relative path. The Anybody variable font is vendored at `public/fonts/anybody-latin.woff2` (SIL OFL).

## Deploying to Vercel

The site is fully static. `vercel.json` runs `node scripts/build-static.js` during the build, serves `public/`, adds a CSP/security headers, and sets cache policy per asset type. Static routes are real directories, so there is no SPA catch-all rewrite.

```bash
npx vercel          # preview deployment
npx vercel --prod   # production
```

To enable Vercel Analytics, turn it on in the project dashboard. The CSP already allows the same-origin `/_vercel/insights/` script and beacon. No tracker is loaded otherwise.

## Tests

The runtime stays dependency-free; Playwright is a dev-only dependency.

```bash
npm install
npx playwright install chromium
npm test                    # build + static checks + smoke + behaviour suites
npm run test:static         # fast Node checks for generated HTML/SEO/SW
npm run test:e2e            # Playwright: vortex boot, panels, deep links, a11y, no-JS, mobile
npm run test:behaviour      # Playwright: hover, drag, snap, scroll lock, flight, count-up, keys
BROWSER=firefox npm run test:e2e   # either suite also runs on Firefox (WebKit needs system libs)
```

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs the same suite and fails if `public/` generated files are stale.

## Architecture

| System | File |
| :--- | :--- |
| Page shell, runway, sticky stage, fallbacks | [index.html](public/index.html), [css/vortex.css](public/css/vortex.css) |
| three.js re-export (vendored build) | [js/vortex/three.js](public/js/vortex/three.js) |
| Project data derived from `config.js` | [js/vortex/data.js](public/js/vortex/data.js) |
| Scroll progress, easing, snap, drag, keyboard state | [js/vortex/state.js](public/js/vortex/state.js) |
| Procedural 1024×640 card art (band/side/full) | [js/vortex/art.js](public/js/vortex/art.js) |
| Card and glint shaders | [js/vortex/shaders.js](public/js/vortex/shaders.js) |
| Renderer, spiral rigs, raycast hover, render loop | [js/vortex/scene.js](public/js/vortex/scene.js) |
| Case-study panel and flight, Index dialog, Contact popover, theme toggle, deep links | [js/vortex/ui.js](public/js/vortex/ui.js) |
| Entry point wiring scene, state, and UI | [js/vortex/main.js](public/js/vortex/main.js) |
| Pre-paint theme (`rw-theme`) | [js/theme-init.js](public/js/theme-init.js) |
| Boot watchdog and fallback trigger | [js/boot-watchdog.js](public/js/boot-watchdog.js) |
| Content and per-project colour/ink/layout/headline/stats | [js/config.js](public/js/config.js) |
| Static-page runtime and analytics hooks | [js/static.js](public/js/static.js), [js/analytics.js](public/js/analytics.js) |
| Static route/OG/sitemap/SW generator | [scripts/build-static.js](scripts/build-static.js) |
| Zero-dependency PNG + bitmap-font OG renderer | [scripts/png.js](scripts/png.js) |

Regenerate the PWA icons (zero-dependency PNG encoder) with:

```bash
node scripts/generate-icons.js
```

The OG image is regenerated by `npm run build`. It uses a bundled 5×7 bitmap font so the build needs no native image libraries.
