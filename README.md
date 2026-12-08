# lennertvhoy.github.io

Personal portfolio and Complete Public Index for **Lennert Van Hoyweghen** — repo-native AI agent workflows, local-first Linux and Wayland tools, creative & systems research, open publications, and every public GitHub repository, live site, interactive app, archive, and profile.

- **Live URL:** https://lennertvhoy.github.io/
- **Stack:** Static HTML, CSS, and vanilla JavaScript. Zero build step, zero third-party fonts or trackers.

## Structure

- `index.html` — Semantic single-page portfolio with hero, 4-layer ecosystem map, 12-card filterable featured work grid, writing & interactive timeline block, operating principles, Almanac highlights strip, `#directory` Complete Public Index (7 live sites/apps, 16 active repos, 3 archived repos, 2 profiles), and `⌘K` command palette dialog.
- `styles.css` — Warm off-black dark theme and archival paper light theme with responsive layout and accessible focus states.
- `app.js` — Theme toggle (`localStorage` + `prefers-color-scheme`), featured work category filter, interactive SVG/CSS ecosystem architecture map, `#directory` category + instant search filter, and fuzzy `⌘K` / `/` command palette.
- `assets/` — Visual previews for `boundary-chess-engine` and `sumi-cosmos`.
- `.nojekyll` — Serves static assets directly on GitHub Pages without Jekyll processing.

## Local Preview

```bash
python3 -m http.server 8080
```

## License

MIT — Copyright (c) 2026 Lennert Van Hoyweghen. See [LICENSE](LICENSE).
