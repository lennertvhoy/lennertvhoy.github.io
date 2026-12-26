#!/usr/bin/env python3
"""Authoritative cross-site navigation generator & drift verifier for lennertvhoy.github.io.

Reads navigation.json and emits static HTML with one responsive list of links,
a compact footer and scoped CSS. The header uses the site's own favicon.

Usage:
  python3 scripts/render_navigation.py --bar <section-id> [--locale en|nl|fr]
  python3 scripts/render_navigation.py --footer <section-id> [--locale en|nl|fr]
  python3 scripts/render_navigation.py --css [auto|light-auto|dark|stateport]
  python3 scripts/render_navigation.py --sync-markers <file> --active <id> [--locale en|nl|fr] [--css-mode ...]
  python3 scripts/render_navigation.py --check index.html harness-benchmark/index.html
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "navigation.json"

BAR_START = "<!-- lvh-ecosystem-bar:start -->"
BAR_END = "<!-- lvh-ecosystem-bar:end -->"
FOOTER_START = "<!-- lvh-ecosystem-footer:start -->"
FOOTER_END = "<!-- lvh-ecosystem-footer:end -->"
CSS_START = "/* lvh-ecosystem-nav:start */"
CSS_END = "/* lvh-ecosystem-nav:end */"


def load_manifest() -> dict:
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def esc(value: str) -> str:
    return html.escape(value, quote=True)


# Navigation labels, home destination and footer landmark in each page language.
LABELS = {
    "en": ("Site sections", "Home", "More links"),
    "nl": ("Hoofdnavigatie", "Startpagina", "Meer links"),
    "fr": ("Navigation principale", "Accueil", "Autres liens"),
}


def section_url(sec: dict, locale: str = "en") -> str:
    return sec.get(f"{locale}_url", sec["url"])


def english_tag(locale: str) -> str:
    return ' <small lang="en">[EN]</small>' if locale != "en" else ""


def render_bar(
    manifest: dict,
    active_id: str,
    locale: str = "en",
    extra_class: str = "",
) -> str:
    nav_label, home, _ = LABELS[locale]
    name = esc(manifest["site_name"])
    nav_cls = esc(f"lvh-eco-bar {extra_class}".strip())
    home_current = ' aria-current="page"' if active_id == "home" else ""
    home_label = f"{name}, {home}" + (" [EN]" if locale != "en" else "")
    links = []
    for sec in manifest["sections"]:
        label = esc(sec.get(f"{locale}_label", sec["label"]))
        if f"{locale}_url" not in sec:
            label += english_tag(locale)
        url = esc(section_url(sec, locale))
        current = ' aria-current="location"' if sec["id"] == active_id else ""
        links.append(f'      <li><a class="lvh-eco-link" href="{url}"{current}>{label}</a></li>')
    items = "\n".join(links)
    return f"""<nav class="{nav_cls}" aria-label="{nav_label}" data-lvh-nav-version="{esc(manifest['nav_version'])}" data-lvh-active="{esc(active_id)}">
  <div class="lvh-eco-inner">
    <a class="lvh-eco-home" href="{esc(manifest['home_url'])}"{home_current} aria-label="{home_label}">
      <img class="lvh-eco-mark" src="{esc(manifest['home_url'])}favicon.svg" width="26" height="26" alt="">
      <span>{name}{english_tag(locale)}</span>
    </a>
    <ul class="lvh-eco-links">
{items}
    </ul>
  </div>
</nav>"""


def render_footer_matrix(manifest: dict, active_id: str, locale: str = "en") -> str:
    """Keep the original entry point for sites importing the generator."""
    _, home, landmark = LABELS[locale]
    suffix = english_tag(locale)
    return f"""<nav class="lvh-eco-footer" aria-label="{landmark}" data-lvh-nav-version="{esc(manifest['nav_version'])}" data-lvh-active="{esc(active_id)}">
  <div class="lvh-eco-inner">
    <a href="{esc(manifest['home_url'])}">{home}{suffix}</a>
    <a href="{esc(manifest['github_url'])}">GitHub{suffix}</a>
  </div>
</nav>"""


def render_css(mode: str = "auto") -> str:
    """Dark by default, with a light option for pages following system colours."""
    dark = """  --lvh-bg: #11111b;
  --lvh-ink: #cdd6f4;
  --lvh-accent: #eba0ac;"""
    light = """  --lvh-bg: #fffdf8;
  --lvh-ink: #252433;
  --lvh-accent: #762f44;"""
    scope = ":is(.lvh-eco-bar, .lvh-eco-footer)"
    default = light if mode == "light-auto" else dark
    theme = f"{scope} {{\n{default}\n}}"
    if mode == "light-auto":
        theme += f"""
@media (prefers-color-scheme: dark) {{
  :root:not([data-theme="light"]) {scope} {{
{dark}
  }}
}}
[data-theme="dark"] {scope} {{
{dark}
}}"""
    elif mode == "auto":
        theme += f"""
[data-theme="light"] {scope},
[data-md-color-scheme="default"] {scope} {{
{light}
}}"""

    return theme + """
.lvh-eco-bar, .lvh-eco-footer {
  color: var(--lvh-ink);
  background: var(--lvh-bg);
  font: 500 15px/1.4 system-ui, sans-serif;
}
.lvh-eco-inner {
  box-sizing: border-box;
  max-width: 1180px;
  margin: 0 auto;
  padding: 8px clamp(12px, 4vw, 36px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0 24px;
}
.lvh-eco-inner a {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  gap: .25em;
  color: inherit;
  text-decoration: none;
  text-underline-offset: .3em;
}
.lvh-eco-inner .lvh-eco-home {
  gap: 9px;
  font-weight: 650;
}
.lvh-eco-inner small {
  font-size: 11px;
  font-weight: 400;
}
.lvh-eco-inner .lvh-eco-links {
  display: flex;
  list-style: none;
  padding: 0;
  margin: 0;
  gap: clamp(16px, 3vw, 36px);
}
.lvh-eco-links li {
  padding: 0;
  margin: 0;
}
.lvh-eco-inner a:hover,
.lvh-eco-inner a[aria-current="location"] {
  color: var(--lvh-accent);
  text-decoration: underline;
}
.lvh-eco-inner a:focus-visible {
  outline: 2px solid var(--lvh-accent);
  outline-offset: 1px;
}
@media (max-width: 740px) {
  .lvh-eco-bar .lvh-eco-inner {
    justify-content: center;
    padding: 4px 8px;
  }
  .lvh-eco-inner .lvh-eco-links {
    flex-basis: 100%;
    gap: 0;
    font-size: 14px;
  }
  .lvh-eco-links li {
    flex: 1 1 0;
    min-width: 0;
  }
  .lvh-eco-links a {
    flex-wrap: wrap;
    align-content: center;
    row-gap: 0;
  }
}
@media (max-width: 359px) {
  .lvh-eco-inner .lvh-eco-links { font-size: 13px; }
  .lvh-eco-links small { font-size: 10px; }
}
@media screen and (min-width:1000px){

  .lvh-eco-bar .lvh-eco-inner {display:grid;grid-template-columns:1fr auto 1fr;max-width:1192px;min-height:80px}
  .lvh-eco-bar .lvh-eco-inner .lvh-eco-links {gap:clamp(1.6rem,3vw,2.85rem);font:500 15px/1.4 Inter,system-ui,sans-serif;}
  .lvh-eco-bar .lvh-eco-inner .lvh-eco-home {justify-self:start;font:600 24px/1.1 "Times New Roman",serif;letter-spacing:-.037em;white-space:nowrap;}
}
@media print {
  .lvh-eco-bar, .lvh-eco-footer { display: none !important; }
}"""


def replace_block(text: str, start_marker: str, end_marker: str, payload: str) -> str:
    pattern = re.compile(
        re.escape(start_marker) + r".*?" + re.escape(end_marker),
        re.DOTALL,
    )
    replacement = f"{start_marker}\n{payload}\n{end_marker}"
    if not pattern.search(text):
        raise ValueError(f"Markers {start_marker} .. {end_marker} not found")
    return pattern.sub(lambda _: replacement, text, count=1)


def check_files(manifest: dict, paths: list[Path]) -> int:
    """Verify every supplied HTML/template file carries the current nav_version and all canonical URLs."""
    version = manifest["nav_version"]
    failed = 0
    for path in paths:
        if not path.is_file():
            print(f"[MISS]  {path}: file not found")
            failed += 1
            continue
        content = path.read_text(encoding="utf-8", errors="ignore")
        lang = re.search(r'<html\b[^>]*\blang=["\'](nl|fr)(?:-[a-z]+)?["\']', content, re.I)
        locale = lang[1].lower() if lang else "en"
        required_urls = [section_url(s, locale) for s in manifest["sections"]]
        missing: list[str] = []
        if version not in content:
            missing.append(f"nav_version={version}")
        for u in required_urls:
            if u not in content:
                missing.append(u)
        if missing:
            extra = f" (+{len(missing) - 4} more)" if len(missing) > 4 else ""
            print(f"[DRIFT] {path}: missing {', '.join(missing[:4])}{extra}")
            failed += 1
        else:
            print(f"[OK]    {path}: nav_version={version}, all {len(required_urls)} canonical sections present")
    return 1 if failed else 0


def sync_markers(
    manifest: dict,
    paths: list[Path],
    active_id: str,
    locale: str = "en",
    css_mode: str | None = None,
    extra_class: str = "",
) -> int:
    """Update bar, footer, and optional CSS marker blocks in place."""
    bar_html = render_bar(manifest, active_id, locale=locale, extra_class=extra_class)
    footer_html = render_footer_matrix(manifest, active_id, locale=locale)
    css_text = render_css(css_mode) if css_mode else None
    for path in paths:
        text = path.read_text(encoding="utf-8")
        orig = text
        if BAR_START in text and BAR_END in text:
            text = replace_block(text, BAR_START, BAR_END, bar_html)
        if FOOTER_START in text and FOOTER_END in text:
            text = replace_block(text, FOOTER_START, FOOTER_END, footer_html)
        if css_text is not None and CSS_START in text and CSS_END in text:
            text = replace_block(text, CSS_START, CSS_END, css_text)
        if text != orig:
            path.write_text(text, encoding="utf-8")
            print(f"[SYNC]  {path}")
        else:
            print(f"[SAME]  {path}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bar", metavar="SECTION_ID", help="Print bar HTML for section")
    parser.add_argument("--footer", metavar="SECTION_ID", help="Print footer HTML for section")
    parser.add_argument("--css", choices=["auto", "light-auto", "dark", "stateport"], help="Print scoped CSS")
    parser.add_argument("--locale", choices=["en", "nl", "fr"], default="en")
    parser.add_argument("--extra-class", default="")
    parser.add_argument("--sync-markers", nargs="+", metavar="FILE", help="Sync bar/footer/CSS markers in files")
    parser.add_argument("--active", default="home", help="Active section ID for --sync-markers")
    parser.add_argument("--css-mode", choices=["auto", "light-auto", "dark", "stateport"], help="Optional CSS mode for --sync-markers")
    parser.add_argument("--check", nargs="+", metavar="FILE", help="Verify files carry current nav_version and all canonical URLs")
    args = parser.parse_args()

    manifest = load_manifest()
    if args.sync_markers:
        return sync_markers(
            manifest,
            [Path(p) for p in args.sync_markers],
            active_id=args.active,
            locale=args.locale,
            css_mode=args.css_mode,
            extra_class=args.extra_class,
        )
    if args.bar:
        print(render_bar(manifest, args.bar, locale=args.locale, extra_class=args.extra_class))
        return 0
    if args.footer:
        print(render_footer_matrix(manifest, args.footer, locale=args.locale))
        return 0
    if args.css:
        print(render_css(args.css))
        return 0
    if args.check:
        return check_files(manifest, [Path(p) for p in args.check])
    parser.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main())
