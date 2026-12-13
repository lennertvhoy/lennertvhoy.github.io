# lennertvhoy.github.io

Static HTML, CSS, and vanilla JavaScript hub for [lennertvhoy.github.io](https://lennertvhoy.github.io/).

## Structure

- `navigation.json`: Single source of truth for the 3-tab cross-site navigation bar (`Guides`, `Interactive Labs`, `Tools`).
- `scripts/render_navigation.py`: Generates and syncs cross-site nav bar, footer, and CSS blocks (`--sync-markers`, `--check`).
- `index.html`, `styles.css`, `app.js`: Main hub page with 3 starting cards, 4 interactive labs, featured guides, 8 curated open-source tools, and dynamic `⌘K` / `/` search loaded from `public-index.json`.
- `public-index.json` & `scripts/refresh_public_index.py`: Machine-readable catalog and live URL health checker.
- `llms.txt`, `sitemap.xml`, `feed.xml`: Machine-readable directory, sitemap, and Atom feed.

## Local checks

```bash
python3 scripts/render_navigation.py --check index.html
python3 scripts/refresh_public_index.py --check-urls --strict-new-urls
```
