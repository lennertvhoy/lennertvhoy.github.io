#!/usr/bin/env python3
"""Stdlib verifier for lennertvhoy.github.io/harness-benchmark/ and hub discovery indexes.

Checks:
  1. Zero {{STAT:...}} placeholders left in harness-benchmark/.
  2. All 7 locked charts present as both SVG and PNG with valid headers.
  3. card.png present with valid PNG signature and exact 1200x630 dimensions.
  4. Strict CSP, lang="nl", og:locale="nl_BE", zero executable inline <script> tags.
  5. Zero broken internal links or #anchor targets inside harness-benchmark/index.html.
  6. Zero banned Dutch calques/false friends, zero private workstation tools/paths, zero internal IDs.
  7. Em-dash density <= 5.0 per 1,000 visible words.
  8. Required benchmark results, caveats, legacy bookmarks and article links.
  9. Cross-surface discovery, search entries, template cards and social metadata.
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

SITE = "https://lennertvhoy.github.io/"
GATEWAY = SITE + "harness-benchmark/"
NARRATIVE = SITE + "field-notes/harness-benchmark/"
PAPER = SITE + "StatePort-Site/papers/stateport-empirical-benchmark-v1.0.html"
TEMPLATES = {
    f"https://github.com/lennertvhoy/{name}State_Template"
    for name in ("Project", "Study", "Research", "Course", "Runbook")
}
LEGACY_SECTIONS = (
    "kernvraag", "evolutie", "meetopzet", "kruispunt", "ceremonie", "lokaal-7b",
    "schijngroen", "rattle-probes", "tien-gevoelens", "ab-optimalisatie", "testprompt", "beperkingen",
)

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

# Keep real workstation identifiers outside public checkouts. Test route and path
# shapes anywhere, and also consult the local names on machines that have them.
PRIVATE_LEAKS = ("BL-116", "Wave 1", "Wave 2", "Wave 4", "Wave 5", "limitsFetchedAt", "lvh-theme")
PRIVATE_PATH = re.compile(r"(?i)(?:/(?:home|Users)/[^/\s]+|HEADLESS-\d+|\.[a-z]+-code/|codex-runtimes|\b[A-Za-z0-9.-]+\.ts\.net\b)")


def private_names() -> set[str]:
    path = Path.home() / ".config/pedagogical-compiler/local-glue.yaml"
    names = {item.casefold() for item in PRIVATE_LEAKS}
    if path.is_file():
        # This small local file has one quoted tool name per line.
        text = path.read_text(encoding="utf-8").partition("private_tools:")[2]
        names.update(item.casefold() for item in re.findall(r'(?m)^\s*-\s*["\x27]([a-zA-Z0-9_-]+)["\x27]\s*$', text))
    return names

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
        self.duplicate_ids: set[str] = set()
        self.links: set[str] = set()
        self.meta: dict[str, str] = {}
        self.canonical = ""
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
        if tag == "a" and amap.get("href"):
            self.links.add(amap["href"])
        if tag == "link" and amap.get("rel") == "canonical":
            self.canonical = amap.get("href")
        if tag == "html":
            self.html_lang = amap.get("lang")
        if tag == "meta":
            key = amap.get("name") or amap.get("property")
            if key:
                self.meta[key] = amap.get("content") or ""
            if (amap.get("http-equiv") or "").lower() == "content-security-policy":
                if amap.get("content"):
                    self.csp_values.append(amap["content"])
            if amap.get("property") == "og:locale":
                self.og_locale = amap.get("content")
        if amap.get("id"):
            if amap["id"] in self.ids:
                self.duplicate_ids.add(amap["id"])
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

    # 2. Charts (7 SVGs + 7 PNGs)
    for stem in EXPECTED_CHARTS:
        errors.extend(check_svg(CHARTS_DIR / f"{stem}.svg"))
        errors.extend(check_png(CHARTS_DIR / f"{stem}.png"))
    # 3. OG card.png (1200x630)
    errors.extend(check_png(CARD_PNG, expected_dims=(1200, 630)))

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
    if PRIVATE_PATH.search(visible_text):
        errors.append("Private workstation path or output name found in prose")
    for leak in private_names():
        if leak.lower() in visible_low:
            leaks_found.append("private marker")
            errors.append("Private workstation or internal label found in prose")

    for phrase in SELF_INFLATION:
        if phrase.lower() in visible_low:
            errors.append(f"Self-inflation label found: {phrase!r}")

    if em_per_1k > 5.0:
        errors.append(f"Em-dash density too high: {em_dashes} in {word_count} words ({em_per_1k:.2f}/1000 > 5.0)")

    # A link in a metadata tag or an HTML comment is not a reader-facing link.
    for stem in EXPECTED_CHARTS:
        for ext in ("svg", "png"):
            if f"charts/{stem}.{ext}" not in parser.links:
                errors.append(f"Missing chart download: {stem}.{ext}")
    bookmarks = {"prompt-nl", "prompt-en", "fig-scorecard", "scope-heading"}
    bookmarks.update(f"fig-chart{i}" for i in range(1, 7))
    bookmarks.update(LEGACY_SECTIONS)
    bookmarks.update("h-" + section for section in LEGACY_SECTIONS)
    for target in sorted(bookmarks - parser.ids):
        errors.append(f"Missing bookmark: #{target}")
    if parser.duplicate_ids:
        errors.append(f"Duplicate gateway IDs: {sorted(parser.duplicate_ids)}")
    for url in (NARRATIVE, PAPER, "https://github.com/lennertvhoy/stateport-scaffolding-bench"):
        if url not in parser.links:
            errors.append(f"Missing gateway link: {url}")
    if parser.canonical != GATEWAY or parser.meta.get("og:url") != GATEWAY:
        errors.append("Dutch gateway must retain its own canonical and social URL")
    for key in ("og:image", "twitter:image"):
        if parser.meta.get(key) != GATEWAY + "card.png":
            errors.append(f"Incorrect {key}")
    headline = parser.meta.get("og:title")
    if not headline or headline != parser.meta.get("twitter:title") or headline not in visible_text:
        errors.append("Inconsistent gateway titles")

    prose = " ".join(visible_text.split())
    for marker in (
        "Nederlandse samenvatting", "Field Note #02 [EN]", "36 van de 138", "26,1%",
        "5 keer op 104", "31 keer op 34", "ss-02", "15 van de 18", "uniek nummer",
        "Dat stond nergens in de opdracht", "ss-01", "16 proeven", "In 14 daarvan",
        "controlewaarde (hash)", "regel 298", "Regel 293", "316 proeven", "242 om vooraf", "56 verkennende",
        "18 aparte", "146 proeven", "grafische interface", "96 lokale proeven", "HTTP",
        "aandeel geslaagde verborgen tests", "4 paren met Gemini 4 Neon High",
        "16 andere paren", "Gemini Helium", "2,29 procentpunt", "zo weinig vergelijkingen",
        "één model", "één vergelijking apart", "niet voor meer tests", "alle drie de geteste varianten",
        "het dubbele nummer", "alle drie de gewijzigde beoordeling",
    ):
        if marker not in prose:
            errors.append(f"Missing gateway result or limitation: {marker}")
    if word_count > 1000:
        errors.append("Keep the full narrative in Field Note #02 and the Dutch summary below 1,000 words")

    hub = PageAuditParser()
    hub.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    errors.extend(check_png(ROOT / "assets/og-hub.png", expected_dims=(1200, 630)))
    for url in TEMPLATES | {NARRATIVE, PAPER, "harness-benchmark/"}:
        if url not in hub.links:
            errors.append(f"Missing hub link: {url}")
    guide = (ROOT / "llms.txt").read_text(encoding="utf-8")
    for url in TEMPLATES | {NARRATIVE, PAPER, GATEWAY}:
        if f"({url})" not in guide:
            errors.append(f"llms.txt missing {url}")

    # Discovery files must expose the two pages separately.
    for jname in ("navigation.json", "public-index.json"):
        try:
            data = json.loads((ROOT / jname).read_text(encoding="utf-8"))
            if jname == "navigation.json":
                guides = next(s for s in data["sections"] if s["id"] == "guides")
                for pref in ("/harness-benchmark/", "/layer-8-5/"):
                    if pref not in guides["prefixes"]:
                        errors.append(f"navigation.json guides.prefixes missing {pref}")
            if jname == "public-index.json":
                for entries, url in (
                    (data["field_notes"]["articles"], NARRATIVE),
                    (data["essays"], GATEWAY),
                    (data["guides"]["featured_guides"], SITE + "layer-8-5/"),
                ):
                    if sum(item["url"] == url for item in entries) != 1:
                        errors.append(f"Expected one search entry for {url}")
                active = {item["url"] for item in data["active_repositories"] if not item.get("archived")}
                for url in TEMPLATES - active:
                    errors.append(f"Template missing from active search results: {url}")
        except Exception as exc:
            errors.append(f"Invalid JSON in {jname}: {exc}")

    for xname in ("sitemap.xml", "feed.xml"):
        try:
            xtxt = (ROOT / xname).read_text(encoding="utf-8")
            root = ET.fromstring(xtxt)
            if xname == "feed.xml":
                urls = [link.get("href") for link in root.findall("{*}entry/{*}link[@rel='alternate']")]
            else:
                urls = [loc.text for loc in root.findall("{*}url/{*}loc")]
            for url in (GATEWAY, NARRATIVE, SITE + "layer-8-5/"):
                if urls.count(url) != 1:
                    errors.append(f"{xname} must contain exactly one entry for {url}")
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
