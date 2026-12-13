# lennertvhoy.github.io

Open engineering knowledge base, digital workshop index, and machine-readable catalog maintained by **Lennert Van Hoyweghen** (`@lennertvhoy`).

- **Live Hub:** https://lennertvhoy.github.io/
- **Companion Field Manual:** https://lennertvhoy.github.io/Lenny_Guides/
- **Field Notes:** https://lennertvhoy.github.io/field-notes/
- **Open Book (*The Last Light*):** https://lennertvhoy.github.io/Lenny_Guides/book/
- **Stack:** Static HTML, CSS, and vanilla JavaScript — zero build step, zero third-party fonts or trackers.

## Structure

- `index.html` — Knowledge-base front door with a 2-column "Start Here by Question" hero, 4 direct interactive labs (+ `sumi-cosmos` pass comparison lightbox), unified Field Manual & *The Last Light* showcase, 4-layer interactive System Map, unified filterable catalog of all 17 active & 3 archived repositories, Field Principles, and `/` search palette.
- `styles.css` — WCAG AA verified dark charcoal and archival paper light themes (`color-scheme` matched), opaque system-map cards, responsive mobile navigation bar, and accessible focus states.
- `app.js` — Theme toggle, unified catalog category + text filter, gutter-routed SVG system map with inline mobile inspector, `sumi-cosmos` pass comparison lightbox (gracefully fetching `assets/sumi-passes/manifest.json` with fallback to `assets/sumi-cosmos.webp`), and fuzzy `/` / `Ctrl+K` command palette.
- `assets/og-hub.png`, `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` — Metadata-stripped `1200x630` OpenGraph card and multi-format favicons.
- `robots.txt`, `sitemap.xml`, `feed.xml`, `llms.txt`, `public-index.json` — Crawler, RSS/Atom, LLM directory, and structured JSON discovery endpoints.
- `.nojekyll` — Serves static assets directly on GitHub Pages.

## Local Preview

```bash
python3 -m http.server 8080
```

## License

MIT — Copyright (c) 2026 Lennert Van Hoyweghen. See [LICENSE](LICENSE).
