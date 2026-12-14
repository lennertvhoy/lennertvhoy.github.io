#!/usr/bin/env python3
"""Authoritative cross-site navigation generator & drift verifier for lennertvhoy.github.io.

Reads navigation.json (single source of truth) and generates:
  - Accessible, zero-JS static HTML top ecosystem bar (with native <details> "All sections" switcher)
  - Accessible static HTML footer directory matrix
  - Scoped, theme-aware CSS (.lvh-eco-*) with zero external dependencies

Usage:
  python3 scripts/render_navigation.py --bar <section-id> [--locale en|nl]
  python3 scripts/render_navigation.py --footer <section-id> [--locale en|nl]
  python3 scripts/render_navigation.py --css [auto|light-auto|dark|stateport]
  python3 scripts/render_navigation.py --sync-markers <file> --active <id> [--locale en|nl] [--css-mode ...]
  python3 scripts/render_navigation.py --check-all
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


def section_label(sec: dict, locale: str = "en") -> str:
    if locale == "nl" and sec.get("nl_label"):
        return sec["nl_label"]
    return sec["label"]


def section_url(sec: dict, locale: str = "en") -> str:
    if locale == "nl" and sec.get("nl_url"):
        return sec["nl_url"]
    return sec["url"]


def render_bar(
    manifest: dict,
    active_id: str,
    locale: str = "en",
    extra_class: str = "",
) -> str:
    """Render the slim universal top ecosystem strip with native <details> switcher."""
    version = manifest["nav_version"]
    home_url = manifest["home_url"]
    sections = manifest["sections"]
    shortcuts = manifest["shortcuts"]

    active_sec = next((s for s in sections if s["id"] == active_id), None)
    is_home = active_id == "home"

    all_label = "Alle onderdelen" if locale == "nl" else "All sections"
    here_badge = "Hier" if locale == "nl" else "Here"
    dir_heading = (
        "Alles op lennertvhoy.github.io" if locale == "nl" else "All of lennertvhoy.github.io"
    )
    home_link_label = "Overzicht ->" if locale == "nl" else "Directory Home ->"
    quick_label = "Snelkoppelingen:" if locale == "nl" else "Quick links:"
    home_short = "Home"

    # Desktop inline links
    inline_items: list[str] = []
    for sec in sections:
        sid = sec["id"]
        lbl = esc(section_label(sec, locale))
        url = esc(section_url(sec, locale))
        is_cur = sid == active_id
        cls = ' class="lvh-eco-link is-active"' if is_cur else ' class="lvh-eco-link"'
        cur_attr = ' aria-current="page"' if is_cur else ""
        inline_items.append(f'<li><a{cls} href="{url}"{cur_attr}>{lbl}</a></li>')

    # Crumb for narrow screens
    crumb_html = ""
    if active_sec is not None:
        c_lbl = esc(section_label(active_sec, locale))
        c_url = esc(section_url(active_sec, locale))
        crumb_html = (
            f'<span class="lvh-eco-sep" aria-hidden="true">/</span>'
            f'<a class="lvh-eco-crumb" href="{c_url}" aria-current="page">{c_lbl}</a>'
        )

    # Switcher directory cards
    cards: list[str] = []
    for sec in sections:
        sid = sec["id"]
        lbl = esc(section_label(sec, locale))
        url = esc(section_url(sec, locale))
        meta = esc(sec["meta"])
        desc = esc(sec["short_summary"])
        is_cur = sid == active_id
        cls = "lvh-eco-card is-active" if is_cur else "lvh-eco-card"
        cur_attr = ' aria-current="page"' if is_cur else ""
        badge = f'<span class="lvh-eco-here">{esc(here_badge)}</span>' if is_cur else f'<span class="lvh-eco-meta">{meta}</span>'
        cards.append(
            f'<a class="{cls}" href="{url}"{cur_attr}>'
            f'<span class="lvh-eco-card-top">'
            f'<span class="lvh-eco-card-title">{lbl}</span>'
            f'{badge}'
            f'</span>'
            f'<span class="lvh-eco-card-desc">{desc}</span>'
            f'</a>'
        )

    shortcut_links = " ".join(
        f'<a class="lvh-eco-shortcut" href="{esc(sc["url"])}">{esc(sc["label"])}</a>'
        for sc in shortcuts
        if sc["id"] != "home"
    )

    home_cls = "lvh-eco-home is-active" if is_home else "lvh-eco-home"
    home_cur = ' aria-current="page"' if is_home else ""
    nav_cls = f"lvh-eco-bar {extra_class}".strip()

    return (
        f'<nav class="{esc(nav_cls)}" aria-label="Site sections" '
        f'data-lvh-nav-version="{esc(version)}" data-lvh-active="{esc(active_id)}">\n'
        f'  <div class="lvh-eco-inner">\n'
        f'    <div class="lvh-eco-left">\n'
        f'      <a class="{home_cls}" href="{esc(home_url)}"{home_cur} aria-label="lennertvhoy.github.io Home">\n'
        f'        <span class="lvh-eco-mark" aria-hidden="true">LV</span>\n'
        f'        <span class="lvh-eco-home-full">{esc(manifest["site_name"])}</span>\n'
        f'        <span class="lvh-eco-home-short">{esc(home_short)}</span>\n'
        f'      </a>\n'
        f'      {crumb_html}\n'
        f'    </div>\n'
        f'    <ul class="lvh-eco-links">\n'
        f'      ' + "\n      ".join(inline_items) + '\n'
        f'    </ul>\n'
        f'    <details class="lvh-eco-menu">\n'
        f'      <summary class="lvh-eco-trigger">'
        f'<span>{esc(all_label)}</span>'
        f'<span class="lvh-eco-caret" aria-hidden="true">&#9662;</span>'
        f'</summary>\n'
        f'      <div class="lvh-eco-panel">\n'
        f'        <div class="lvh-eco-panel-head">\n'
        f'          <span class="lvh-eco-panel-title">{esc(dir_heading)}</span>\n'
        f'          <a class="lvh-eco-panel-home" href="{esc(home_url)}">{esc(home_link_label)}</a>\n'
        f'        </div>\n'
        f'        <div class="lvh-eco-grid">\n'
        f'          ' + "\n          ".join(cards) + '\n'
        f'        </div>\n'
        f'        <div class="lvh-eco-shortcuts">\n'
        f'          <span class="lvh-eco-shortcuts-label">{esc(quick_label)}</span>\n'
        f'          {shortcut_links}\n'
        f'        </div>\n'
        f'      </div>\n'
        f'    </details>\n'
        f'  </div>\n'
        f'</nav>'
    )


def render_footer_matrix(
    manifest: dict,
    active_id: str,
    locale: str = "en",
) -> str:
    """Render the canonical footer directory band."""
    version = manifest["nav_version"]
    home_url = manifest["home_url"]
    sections = manifest["sections"]
    heading = (
        "Verder op lennertvhoy.github.io" if locale == "nl" else "Across lennertvhoy.github.io"
    )
    here_badge = "Hier" if locale == "nl" else "Here"
    home_lbl = "Overzicht" if locale == "nl" else "Home"
    diag_lbl = "Probleem oplossen" if locale == "nl" else "Diagnose a Problem"
    guide_lbl = "Governing AI Agents"

    items: list[str] = []
    for sec in sections:
        sid = sec["id"]
        lbl = esc(section_label(sec, locale))
        url = esc(section_url(sec, locale))
        desc = esc(sec["short_summary"])
        is_cur = sid == active_id
        cls = "lvh-eco-fitem is-active" if is_cur else "lvh-eco-fitem"
        cur_attr = ' aria-current="page"' if is_cur else ""
        badge = f' <span class="lvh-eco-fhere">{esc(here_badge)}</span>' if is_cur else ""
        items.append(
            f'<a class="{cls}" href="{url}"{cur_attr}>'
            f'<span class="lvh-eco-ftitle">{lbl}{badge}</span>'
            f'<span class="lvh-eco-fdesc">{desc}</span>'
            f'</a>'
        )

    return (
        f'<section class="lvh-eco-footer" aria-label="Site directory" '
        f'data-lvh-nav-version="{esc(version)}" data-lvh-active="{esc(active_id)}">\n'
        f'  <div class="lvh-eco-footer-inner">\n'
        f'    <div class="lvh-eco-footer-head">\n'
        f'      <a class="lvh-eco-footer-brand" href="{esc(home_url)}">{esc(heading)}</a>\n'
        f'      <div class="lvh-eco-footer-quick">\n'
        f'        <a href="{esc(home_url)}">{esc(home_lbl)}</a>\n'
        f'        <a href="https://lennertvhoy.github.io/governing-ai-agents/">{esc(guide_lbl)}</a>\n'
        f'        <a href="https://lennertvhoy.github.io/Lenny_Guides/diagnostics/">{esc(diag_lbl)}</a>\n'
        f'        <a href="{esc(manifest["github_url"])}">GitHub</a>\n'
        f'      </div>\n'
        f'    </div>\n'
        f'    <div class="lvh-eco-footer-grid">\n'
        f'      ' + "\n      ".join(items) + '\n'
        f'    </div>\n'
        f'  </div>\n'
        f'</section>'
    )


def render_css(mode: str = "auto") -> str:
    """Render scoped, zero-dependency CSS for .lvh-eco-bar and .lvh-eco-footer.

    Modes:
      - auto: dark default; switches to light on [data-theme="light"] or [data-md-color-scheme="default"]
      - light-auto: light default; switches to dark on prefers-color-scheme: dark or [data-theme="dark"]
      - dark: fixed dark palette (e.g. full-viewport dark canvas benchmark)
      - stateport: harmonized with StatePort's #0B132B navy header & light body (WCAG AAA contrast)
    """
    dark_vars = """  --lvh-bg: #11111b;
  --lvh-surface: #181825;
  --lvh-surface-hover: #313244;
  --lvh-ink: #cdd6f4;
  --lvh-muted: #bac2de;
  --lvh-border: #313244;
  --lvh-accent: #eba0ac;
  --lvh-accent-ink: #11111b;
  --lvh-accent-soft: rgba(235, 160, 172, 0.16);
  --lvh-shadow: 0 18px 42px rgba(17, 17, 27, 0.65);"""

    light_vars = """  --lvh-bg: #e6dfd5;
  --lvh-surface: #fffdf8;
  --lvh-surface-hover: #eee8df;
  --lvh-ink: #252433;
  --lvh-muted: #45475a;
  --lvh-border: #d8d0c6;
  --lvh-accent: #762f44;
  --lvh-accent-ink: #fffdf8;
  --lvh-accent-soft: rgba(118, 47, 68, 0.12);
  --lvh-shadow: 0 18px 42px rgba(37, 36, 51, 0.15);"""

    stateport_vars = """  --lvh-bg: #11111b;
  --lvh-surface: #181825;
  --lvh-surface-hover: #313244;
  --lvh-ink: #cdd6f4;
  --lvh-muted: #bac2de;
  --lvh-border: #313244;
  --lvh-accent: #eba0ac;
  --lvh-accent-ink: #11111b;
  --lvh-accent-soft: rgba(235, 160, 172, 0.16);
  --lvh-shadow: 0 18px 42px rgba(17, 17, 27, 0.65);"""

    if mode == "light-auto":
        theme_block = f"""
.lvh-eco-bar, .lvh-eco-footer {{
{light_vars}
}}
@media (prefers-color-scheme: dark) {{
  :root:not([data-theme="light"]) .lvh-eco-bar,
  :root:not([data-theme="light"]) .lvh-eco-footer {{
{dark_vars}
  }}
}}
[data-theme="dark"] .lvh-eco-bar,
[data-theme="dark"] .lvh-eco-footer {{
{dark_vars}
}}
"""
    elif mode == "dark":
        theme_block = f"""
.lvh-eco-bar, .lvh-eco-footer {{
{dark_vars}
}}
"""
    elif mode == "stateport":
        theme_block = f"""
.lvh-eco-bar, .lvh-eco-footer {{
{stateport_vars}
}}
"""
    else:  # auto (dark default, light on explicit light scheme)
        theme_block = f"""
.lvh-eco-bar, .lvh-eco-footer {{
{dark_vars}
}}
[data-theme="light"] .lvh-eco-bar,
[data-theme="light"] .lvh-eco-footer,
[data-md-color-scheme="default"] .lvh-eco-bar,
[data-md-color-scheme="default"] .lvh-eco-footer {{
{light_vars}
}}
"""

    return f"""{theme_block.strip()}
.lvh-eco-bar {{
  position: relative;
  z-index: 60;
  background: var(--lvh-bg);
  color: var(--lvh-ink);
  border-bottom: 1px solid var(--lvh-border);
  font-family: "Inter", "Open Sans", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13px;
  line-height: 1.35;
  -webkit-font-smoothing: antialiased;
}}
.lvh-eco-bar *, .lvh-eco-footer * {{
  box-sizing: border-box;
}}
.lvh-eco-inner {{
  max-width: 1220px;
  margin: 0 auto;
  padding: 6px 16px;
  min-height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  position: relative;
}}
.lvh-eco-left {{
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  flex-shrink: 0;
}}
.lvh-eco-home {{
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--lvh-ink);
  text-decoration: none;
  font-weight: 600;
  letter-spacing: -0.01em;
  padding: 3px 6px 3px 3px;
  border-radius: 6px;
  white-space: nowrap;
}}
.lvh-eco-home:hover, .lvh-eco-home:focus-visible {{
  background: var(--lvh-surface-hover);
  color: var(--lvh-accent);
}}
.lvh-eco-home.is-active {{
  color: var(--lvh-accent);
}}
.lvh-eco-mark {{
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 5px;
  background: var(--lvh-accent);
  color: var(--lvh-accent-ink);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.03em;
  flex-shrink: 0;
}}
.lvh-eco-home-short {{ display: none; }}
.lvh-eco-sep {{
  display: none;
  color: var(--lvh-muted);
  opacity: 0.65;
}}
.lvh-eco-crumb {{
  display: none;
  color: var(--lvh-accent);
  text-decoration: none;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 140px;
}}
.lvh-eco-links {{
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  gap: 2px;
  flex: 1 1 auto;
  justify-content: center;
  min-width: 0;
}}
.lvh-eco-links li {{
  margin: 0;
  padding: 0;
}}
.lvh-eco-link {{
  display: inline-flex;
  align-items: center;
  padding: 4px 9px;
  border-radius: 6px;
  color: var(--lvh-muted);
  text-decoration: none;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color 120ms ease, color 120ms ease;
}}
.lvh-eco-link:hover, .lvh-eco-link:focus-visible {{
  background: var(--lvh-surface-hover);
  color: var(--lvh-ink);
}}
.lvh-eco-link.is-active {{
  background: var(--lvh-accent-soft);
  color: var(--lvh-accent);
  font-weight: 700;
}}
.lvh-eco-menu {{
  position: relative;
  flex-shrink: 0;
}}
.lvh-eco-trigger {{
  list-style: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid var(--lvh-border);
  background: var(--lvh-surface);
  color: var(--lvh-ink);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
}}
.lvh-eco-trigger::-webkit-details-marker {{ display: none; }}
.lvh-eco-trigger:hover, .lvh-eco-trigger:focus-visible {{
  border-color: var(--lvh-accent);
  color: var(--lvh-accent);
}}
.lvh-eco-menu[open] .lvh-eco-trigger {{
  border-color: var(--lvh-accent);
  background: var(--lvh-accent-soft);
  color: var(--lvh-accent);
}}
.lvh-eco-caret {{
  font-size: 10px;
  transition: transform 140ms ease;
}}
.lvh-eco-menu[open] .lvh-eco-caret {{
  transform: rotate(180deg);
}}
.lvh-eco-panel {{
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  width: min(640px, calc(100vw - 24px));
  background: var(--lvh-surface);
  color: var(--lvh-ink);
  border: 1px solid var(--lvh-border);
  border-radius: 10px;
  box-shadow: var(--lvh-shadow);
  padding: 14px;
  z-index: 999;
  text-align: left;
}}
.lvh-eco-panel-head {{
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--lvh-border);
}}
.lvh-eco-panel-title {{
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--lvh-muted);
}}
.lvh-eco-panel-home {{
  color: var(--lvh-accent);
  text-decoration: none;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}}
.lvh-eco-panel-home:hover, .lvh-eco-panel-home:focus-visible {{
  text-decoration: underline;
}}
.lvh-eco-grid {{
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}}
.lvh-eco-card {{
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 9px 11px;
  border-radius: 7px;
  border: 1px solid var(--lvh-border);
  background: var(--lvh-bg);
  color: var(--lvh-ink);
  text-decoration: none;
  transition: border-color 120ms ease, background-color 120ms ease;
}}
.lvh-eco-card:hover, .lvh-eco-card:focus-visible {{
  border-color: var(--lvh-accent);
  background: var(--lvh-surface-hover);
}}
.lvh-eco-card.is-active {{
  border-color: var(--lvh-accent);
  background: var(--lvh-accent-soft);
}}
.lvh-eco-card-top {{
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}}
.lvh-eco-card-title {{
  font-size: 13.5px;
  font-weight: 700;
  color: var(--lvh-ink);
}}
.lvh-eco-card.is-active .lvh-eco-card-title {{
  color: var(--lvh-accent);
}}
.lvh-eco-meta {{
  font-size: 11px;
  color: var(--lvh-muted);
  white-space: nowrap;
}}
.lvh-eco-here {{
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--lvh-accent);
  color: var(--lvh-accent-ink);
  white-space: nowrap;
}}
.lvh-eco-card-desc {{
  font-size: 12px;
  color: var(--lvh-muted);
  line-height: 1.4;
}}
.lvh-eco-shortcuts {{
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--lvh-border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  font-size: 12px;
}}
.lvh-eco-shortcuts-label {{
  color: var(--lvh-muted);
  font-weight: 600;
}}
.lvh-eco-shortcut {{
  display: inline-flex;
  align-items: center;
  color: var(--lvh-ink);
  text-decoration: none;
  padding: 0.3rem 0.65rem;
  border-radius: 5px;
  background: var(--lvh-bg);
  border: 1px solid var(--lvh-border);
}}
.lvh-eco-shortcut:hover, .lvh-eco-shortcut:focus-visible {{
  border-color: var(--lvh-accent);
  color: var(--lvh-accent);
}}
.lvh-eco-bar :focus-visible, .lvh-eco-footer :focus-visible {{
  outline: 2px solid var(--lvh-accent);
  outline-offset: 2px;
}}

/* Footer cross-site directory */
.lvh-eco-footer {{
  background: var(--lvh-bg);
  color: var(--lvh-ink);
  border-top: 1px solid var(--lvh-border);
  font-family: "Inter", "Open Sans", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 13px;
  line-height: 1.45;
  padding: 24px 16px;
}}
.lvh-eco-footer-inner {{
  max-width: 1180px;
  margin: 0 auto;
}}
.lvh-eco-footer-head {{
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 14px;
}}
.lvh-eco-footer-brand {{
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--lvh-ink);
  text-decoration: none;
}}
.lvh-eco-footer-brand:hover {{ color: var(--lvh-accent); }}
.lvh-eco-footer-quick {{
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  font-size: 12.5px;
}}
.lvh-eco-footer-quick a {{
  display: inline-flex;
  align-items: center;
  padding: 0.3rem 0.4rem;
  border-radius: 5px;
  color: var(--lvh-muted);
  text-decoration: none;
  font-weight: 500;
}}
.lvh-eco-footer-quick a:hover {{
  color: var(--lvh-accent);
  text-decoration: underline;
}}
.lvh-eco-footer-grid {{
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
}}
.lvh-eco-fitem {{
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 9px 10px;
  border-radius: 7px;
  border: 1px solid var(--lvh-border);
  background: var(--lvh-surface);
  color: var(--lvh-ink);
  text-decoration: none;
}}
.lvh-eco-fitem:hover, .lvh-eco-fitem:focus-visible {{
  border-color: var(--lvh-accent);
  background: var(--lvh-surface-hover);
}}
.lvh-eco-fitem.is-active {{
  border-color: var(--lvh-accent);
  background: var(--lvh-accent-soft);
}}
.lvh-eco-ftitle {{
  font-size: 13px;
  font-weight: 700;
  color: var(--lvh-ink);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}}
.lvh-eco-fitem.is-active .lvh-eco-ftitle {{
  color: var(--lvh-accent);
}}
.lvh-eco-fhere {{
  font-size: 10px;
  font-weight: 700;
  padding: 1px 5px;
  border-radius: 999px;
  background: var(--lvh-accent);
  color: var(--lvh-accent-ink);
}}
.lvh-eco-fdesc {{
  font-size: 11.5px;
  color: var(--lvh-muted);
  line-height: 1.38;
}}

@media (max-width: 1060px) {{
  .lvh-eco-links {{ display: none; }}
  .lvh-eco-sep, .lvh-eco-crumb {{ display: inline; }}
}}
@media (max-width: 620px) {{
  .lvh-eco-grid {{ grid-template-columns: 1fr; }}
  .lvh-eco-inner {{ padding: 6px 12px; }}
}}
@media (max-width: 440px) {{
  .lvh-eco-home-full {{ display: none; }}
  .lvh-eco-home-short {{ display: inline; }}
}}
@media print {{
  .lvh-eco-bar, .lvh-eco-footer {{ display: none !important; }}
}}"""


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
    required_urls = [s["url"] for s in manifest["sections"]]
    failed = 0
    for path in paths:
        if not path.is_file():
            print(f"[MISS]  {path}: file not found")
            failed += 1
            continue
        content = path.read_text(encoding="utf-8", errors="ignore")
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
    parser.add_argument("--footer", metavar="SECTION_ID", help="Print footer matrix HTML for section")
    parser.add_argument("--css", choices=["auto", "light-auto", "dark", "stateport"], help="Print scoped CSS")
    parser.add_argument("--locale", choices=["en", "nl"], default="en")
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
