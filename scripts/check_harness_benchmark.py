#!/usr/bin/env python3
"""Stdlib verifier for lennertvhoy.github.io/harness-benchmark/ (NL gateway) and hub discovery indexes.

Checks:
  1. Zero {{STAT:...}} placeholders left in harness-benchmark/.
  2. Archived chart assets (7 SVGs + 7 PNGs) remain valid on disk for existing direct links.
  3. Required gateway links present: Field Note #02, all 5 A/B-promoted templates, PDF paper, benchmark repo.
  4. card.png present with valid PNG signature and exact 1200x627 dimensions.
  5. Strict CSP, lang="nl", og:locale="nl_BE", zero executable inline <script> tags.
  6. Zero broken internal links or #anchor targets inside harness-benchmark/index.html.
  7. Zero banned Dutch calques/false friends, zero private workstation tools/paths, zero internal IDs.
  8. Em-dash density <= 5.0 per 1,000 visible words.
  9. Cross-surface discovery JSON/XML syntax validity (navigation.json, public-index.json, sitemap.xml, feed.xml).
"""

from __future__ import annotations

import json
import re
import struct
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HB_DIR = ROOT / "harness-benchmark"
INDEX_HTML = HB_DIR / "index.html"
CHARTS_DIR = HB_DIR / "charts"
CARD_PNG = HB_DIR / "card.png"

PNG_SIG = b"\x89PNG\r\n\x1a\n"

EXPECTED_CHARTS = (
    "chart1_scaffolding_crossover",
    "chart2_historical_migration",
    "chart3_bloat_vs_friction",
    "chart4_quantization_sensitivity",
    "chart5_e4_and_failure_modes",
    "chart6_compiler_probes",
    "chart_gut_feelings_scorecard",
)

BANNED_CALQUES = (
    "afhankelijkheidsvrije",
    "gebruikersreis-ontvangstbewijzen",
    "quotasmeltingen",
    "beheersingspoorten",
    "geheimhygiëne",
    "golf-orkestratie",
    "hostnamen oplossen",
    "eens over de poort",
    "tests dit vangen",
    "opstartbrief",
    "duw commits",
    "falen de gate",
    "systeemwijd",
    "blijft alleen heel",
    "flessenhals",
    "vervallen herhaling",
    "rooktest",
)

PRIVATE_LEAKS = (
    "/home/ff",
    "HEADLESS-18",
    ".kimi-code",
    "codex-runtimes",
    "ms-brief",
    "ms-search",
    "ms-pack",
    "herdr",
    "game-yield",
    "workpilot",
    "archmap",
    "ff-update-guard",
    "oomd-watch",
    "imggen",
    "BL-116",
    "Wave 1",
    "Wave 2",
    "Wave 4",
    "Wave 5",
    "limitsFetchedAt",
    "lvh-theme",
)

SELF_INFLATION = (
    "Masterclass",
    "Four-Year Empirical Distillate",
    "Foundational Tenet",
    "Constitutional Rule",
    "Flagship Proof",
    "Measured Field Evidence",
    "Closing Operator Mantra",
    "Three huge superpowers",
    "Patterns worth stealing",
)


class PageAuditParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: set[str] = set()
        self.hrefs: list[str] = []
        self.srcs: list[str] = []
        self.inline_exec_scripts: int = 0
        self.csp_values: list[str] = []
        self.html_lang: str | None = None
        self.og_locale: str | None = None
        self._in_script = False
        self._script_is_jsonld = False
        self._script_has_src = False
        self._script_buf: list[str] = []
        self._skip_depth = 0
        self.visible_chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        amap = dict(attrs)
        if tag == "html":
            self.html_lang = amap.get("lang")
        if tag == "meta":
            if (amap.get("http-equiv") or "").lower() == "content-security-policy":
                if amap.get("content"):
                    self.csp_values.append(amap["content"])
            if amap.get("property") == "og:locale":
                self.og_locale = amap.get("content")
        if amap.get("id"):
            self.ids.add(amap["id"])
        if tag in ("a", "link") and amap.get("href"):
            self.hrefs.append(amap["href"])
        if tag in ("img", "script") and amap.get("src"):
            self.srcs.append(amap["src"])
        if tag == "script":
            self._in_script = True
            self._script_is_jsonld = (amap.get("type") or "").lower() == "application/ld+json"
            self._script_has_src = bool(amap.get("src"))
            self._script_buf = []
            self._skip_depth += 1
        elif tag in ("style", "head"):
            self._skip_depth += 1

    def handle_endtag(self, tag: str) -> None:
        if tag == "script":
            if self._in_script and not self._script_has_src and not self._script_is_jsonld:
                if "".join(self._script_buf).strip():
                    self.inline_exec_scripts += 1
            self._in_script = False
            self._skip_depth = max(0, self._skip_depth - 1)
        elif tag in ("style", "head"):
            self._skip_depth = max(0, self._skip_depth - 1)

    def handle_data(self, data: str) -> None:
        if self._in_script:
            self._script_buf.append(data)
        elif self._skip_depth == 0:
            self.visible_chunks.append(data)


def check_png(path: Path, expected_dims: tuple[int, int] | None = None) -> list[str]:
    errs: list[str] = []
    if not path.is_file():
        return [f"Missing PNG: {path.relative_to(ROOT)}"]
    raw = path.read_bytes()
    if len(raw) < 24 or not raw.startswith(PNG_SIG):
        return [f"Invalid PNG signature: {path.relative_to(ROOT)}"]
    width, height = struct.unpack(">II", raw[16:24])
    if expected_dims and (width, height) != expected_dims:
        errs.append(f"{path.relative_to(ROOT)} dimensions {width}x{height} != expected {expected_dims[0]}x{expected_dims[1]}")
    return errs


def check_svg(path: Path) -> list[str]:
    if not path.is_file():
        return [f"Missing SVG: {path.relative_to(ROOT)}"]
    head = path.read_text(encoding="utf-8", errors="ignore")[:1024]
    if "<svg" not in head:
        return [f"Invalid SVG content: {path.relative_to(ROOT)}"]
    return []


def main() -> int:
    errors: list[str] = []

    if not INDEX_HTML.is_file():
        print(f"FAIL: missing {INDEX_HTML}")
        return 1

    html_text = INDEX_HTML.read_text(encoding="utf-8")

    # 1. Zero {{STAT:...}} placeholders
    for p in (INDEX_HTML, HB_DIR / "styles.css", HB_DIR / "app.js"):
        if not p.is_file():
            errors.append(f"Missing required asset: {p.relative_to(ROOT)}")
            continue
        txt = p.read_text(encoding="utf-8")
        if "{{STAT:" in txt:
            errors.append(f"Unresolved {{{{STAT:...}}}} placeholder in {p.relative_to(ROOT)}")

    # 2. Archived chart assets remain valid on disk for direct links
    for stem in EXPECTED_CHARTS:
        errors.extend(check_svg(CHARTS_DIR / f"{stem}.svg"))
        errors.extend(check_png(CHARTS_DIR / f"{stem}.png"))

    # 2b. Required gateway links (Field Note #02, 5 templates, PDF paper, benchmark repo)
    required_gateway_urls = (
        "https://lennertvhoy.github.io/field-notes/harness-benchmark/",
        "https://github.com/lennertvhoy/ProjectState_Template",
        "https://github.com/lennertvhoy/StudyState_Template",
        "https://github.com/lennertvhoy/RunbookState_Template",
        "https://github.com/lennertvhoy/CourseState_Template",
        "https://github.com/lennertvhoy/ResearchState_Template",
        "https://lennertvhoy.github.io/StatePort-Site/papers/stateport-empirical-benchmark-v1.0.pdf",
        "https://github.com/lennertvhoy/stateport-scaffolding-bench",
    )
    for req_url in required_gateway_urls:
        if req_url not in html_text:
            errors.append(f"Gateway index.html missing required URL: {req_url}")

    # 3. OG card.png (1200x627)
    errors.extend(check_png(CARD_PNG, expected_dims=(1200, 627)))

    # 4. Parse HTML for CSP, locale, inline scripts, anchors, relative links, visible text
    parser = PageAuditParser()
    parser.feed(html_text)

    if parser.html_lang != "nl":
        errors.append(f"Expected <html lang='nl'>, got {parser.html_lang!r}")
    if parser.og_locale != "nl_BE":
        errors.append(f"Expected og:locale='nl_BE', got {parser.og_locale!r}")
    if not parser.csp_values:
        errors.append("Missing Content-Security-Policy meta tag")
    else:
        csp = parser.csp_values[0]
        for token in ("default-src 'none'", "script-src 'self'", "style-src 'self'", "object-src 'none'"):
            if token not in csp:
                errors.append(f"CSP missing required directive: {token}")
    if parser.inline_exec_scripts > 0:
        errors.append(f"Found {parser.inline_exec_scripts} inline executable <script> tag(s)")

    # 5. Internal anchor and relative file checks
    for href in parser.hrefs:
        if href.startswith("#"):
            target_id = href[1:]
            if target_id and target_id not in parser.ids:
                errors.append(f"Broken internal anchor: {href}")
        elif not re.match(r"^(https?:|mailto:|data:)", href):
            rel_path = href.split("#", 1)[0].split("?", 1)[0]
            if rel_path:
                resolved = (HB_DIR / rel_path).resolve()
                if not resolved.exists():
                    errors.append(f"Broken relative href: {href} -> {resolved}")

    for src in parser.srcs:
        if not re.match(r"^(https?:|data:)", src):
            rel_path = src.split("#", 1)[0].split("?", 1)[0]
            resolved = (HB_DIR / rel_path).resolve()
            if not resolved.exists():
                errors.append(f"Broken relative src: {src} -> {resolved}")

    # 6. Visible prose checks (calques, private leaks, self-inflation, em-dash density)
    visible_text = " ".join(parser.visible_chunks)
    visible_low = visible_text.lower()
    words = re.findall(r"[A-Za-zÀ-ÖØ-öø-ÿ0-9_'-]+", visible_text)
    word_count = len(words)
    em_dashes = visible_text.count("—")
    em_per_1k = (em_dashes / word_count * 1000.0) if word_count else 0.0

    calques_found: list[str] = []
    for c in BANNED_CALQUES:
        if c.lower() in visible_low:
            calques_found.append(c)
            errors.append(f"Banned Dutch calque found: {c!r}")

    leaks_found: list[str] = []
    for leak in PRIVATE_LEAKS:
        if leak.lower() in visible_low:
            leaks_found.append(leak)
            errors.append(f"Private workstation/internal leak found in prose: {leak!r}")

    for phrase in SELF_INFLATION:
        if phrase.lower() in visible_low:
            errors.append(f"Self-inflation label found: {phrase!r}")

    if em_per_1k > 5.0:
        errors.append(f"Em-dash density too high: {em_dashes} in {word_count} words ({em_per_1k:.2f}/1000 > 5.0)")

    # 7. Discovery files validity
    for jname in ("navigation.json", "public-index.json"):
        try:
            data = json.loads((ROOT / jname).read_text(encoding="utf-8"))
            if jname == "navigation.json":
                guides = next(s for s in data["sections"] if s["id"] == "guides")
                for pref in ("/harness-benchmark/", "/layer-8-5/"):
                    if pref not in guides["prefixes"]:
                        errors.append(f"navigation.json guides.prefixes missing {pref}")
            if jname == "public-index.json":
                all_urls: set[str] = set()
                def _walk_urls(obj):
                    if isinstance(obj, dict):
                        if isinstance(obj.get("url"), str):
                            all_urls.add(obj["url"])
                        for v in obj.values():
                            _walk_urls(v)
                    elif isinstance(obj, list):
                        for v in obj:
                            _walk_urls(v)
                _walk_urls(data)
                for expected_url in (
                    "https://lennertvhoy.github.io/harness-benchmark/",
                    "https://lennertvhoy.github.io/field-notes/harness-benchmark/",
                    "https://lennertvhoy.github.io/layer-8-5/",
                ):
                    if expected_url not in all_urls:
                        errors.append(f"public-index.json missing {expected_url}")
        except Exception as exc:
            errors.append(f"Invalid JSON in {jname}: {exc}")

    for xname in ("sitemap.xml", "feed.xml"):
        try:
            xtxt = (ROOT / xname).read_text(encoding="utf-8")
            ET.fromstring(xtxt)
            for url in (
                "https://lennertvhoy.github.io/harness-benchmark/",
                "https://lennertvhoy.github.io/field-notes/harness-benchmark/",
                "https://lennertvhoy.github.io/layer-8-5/",
            ):
                if url not in xtxt:
                    errors.append(f"{xname} missing {url}")
        except Exception as exc:
            errors.append(f"Invalid XML in {xname}: {exc}")

    print(
        f"Harness Benchmark Audit: words={word_count}, em_dashes={em_dashes} "
        f"({em_per_1k:.2f}/1000), calques={len(calques_found)}, leaks={len(leaks_found)}, "
        f"charts={len(EXPECTED_CHARTS)}x(SVG+PNG), errors={len(errors)}"
    )
    if errors:
        for e in errors:
            print(f"  [FAIL] {e}")
        return 1
    print("PASS: All harness-benchmark and cross-surface discovery checks succeeded.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
