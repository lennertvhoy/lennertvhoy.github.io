#!/usr/bin/env python3
"""Verify live ecosystem URLs (HTTP 200 + content markers) and refresh public-index.json.

Hardened for CI reliability:
- Checks expected HTML/text/binary content markers per live site (HTTP 200 alone can hide broken pages).
- Retries transient HTTP/network failures with short exponential backoff and distinguishes rate limits.
- Preserves last-known-good metadata on transient failure instead of overwriting fields with blanks.
- Writes validated JSON atomically via temp file + os.replace.

Uses only the Python 3 standard library.
"""

from __future__ import annotations

import argparse
import copy
import json
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

GITHUB_USER = "lennertvhoy"
GITHUB_API_URL = f"https://api.github.com/users/{GITHUB_USER}/repos?type=public&per_page=100"
USER_AGENT = "lennertvhoy-ecosystem-health/2.1"

TRANSIENT_HTTP_CODES: frozenset[int] = frozenset({429, 500, 502, 503, 504})
DEFAULT_MAX_ATTEMPTS = 3
BACKOFF_BASE_SECONDS = 0.5
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
PDF_SIGNATURE = b"%PDF-"
TEACHING_PDF_URL = "https://lennertvhoy.github.io/governing-ai-agents/governing-ai-agents-teaching-edition.pdf"
TEACHING_PDF_PAGES = 74
TEACHING_PDF_MIB = 3.3
TEACHING_PDF_LABEL = f"{TEACHING_PDF_PAGES} pages · {TEACHING_PDF_MIB} MiB"
STATEPORT_DOWNLOAD = "https://lennertvhoy.github.io/StatePort-Site/download/"
STATEPORT_MARKERS = ("Alpha.41", "Linux x86-64", "Windows 10/11 x64", "Python 3.11+",
                     "Git for Windows", "no Linux sandbox", "Ubuntu 24.04", "WSL2")
ID3_SIGNATURE = b"ID3"


@dataclass(frozen=True)
class SiteCheck:
    url: str
    markers: tuple[str, ...] = ()
    binary_prefix: bytes | None = None


CORE_CHECKS: tuple[SiteCheck, ...] = (
    SiteCheck("https://lennertvhoy.github.io/", (
        "lennertvhoy", "<title>", "data-lvh-nav-version", 'id="start"', 'id="audio-guide"',
        TEACHING_PDF_URL, TEACHING_PDF_LABEL, STATEPORT_DOWNLOAD, *STATEPORT_MARKERS,
    )),
    SiteCheck("https://lennertvhoy.github.io/assets/audio/hub-tour-audio.mp3", binary_prefix=ID3_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/", ("Lenny Guides", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/assets/audio/guides-overview.mp3", binary_prefix=ID3_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/nl/", ("data-lvh-nav-version",)),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/fr/", ("data-lvh-nav-version",)),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/interactive/", ("Interactive Labs", "data-lvh-nav-version", 'data-lvh-active="labs"')),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/nl/interactive/", ("Interactieve labs", "data-lvh-nav-version", 'data-lvh-active="labs"')),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/fr/interactive/", ("Labs interactifs", "data-lvh-nav-version", 'data-lvh-active="labs"')),
    SiteCheck("https://lennertvhoy.github.io/governing-ai-agents/", ("Governing AI Agents", "audio-guide", "data-lvh-nav-version")),
    SiteCheck(TEACHING_PDF_URL, binary_prefix=PDF_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/governing-ai-agents/governing-ai-agents-audio-guide.mp3", binary_prefix=ID3_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/wayland-raw-accel/", ("wayland-raw-accel", "audio-guide", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/wayland-raw-accel/assets/wayland-raw-accel-audio.mp3", binary_prefix=ID3_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/StatePort-Site/", ("StatePort", "data-lvh-nav-version")),
    SiteCheck(STATEPORT_DOWNLOAD, ("alpha.41", "Linux x86-64", "Windows 10/11 x64", "Python 3.11+",
                                  "Git for Windows", "WSL2", "Ubuntu 24.04")),
    SiteCheck("https://lennertvhoy.github.io/StatePort-Site/assets/media/stateport-overview-audio.mp3", binary_prefix=ID3_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/field-notes/", ("Field notes", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/field-notes/tor-routed-agent/", ("<h1>An Autonomous, Tor-Routed AI Agent on a Consumer GPU</h1>", "somebody else running out of patience.", "through Tor", "audio-guide", "tor-routed-agent-audio-v2.mp3", "8:54", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/field-notes/tor-routed-agent/tor-routed-agent-audio-v2.mp3", binary_prefix=ID3_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/sumi-cosmos/", ("sumi-cosmos", "Lightbox", "audio-guide", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/sumi-cosmos/assets/sumi-cosmos-audio.mp3", binary_prefix=ID3_SIGNATURE),
)

STRICT_NEW_CHECKS: tuple[SiteCheck, ...] = (
    SiteCheck("https://lennertvhoy.github.io/harness-benchmark/", (
        "Nederlandse samenvatting", 'id="tien-gevoelens"', 'id="ab-optimalisatie"', 'id="testprompt"',
        "4 paren met Gemini 4 Neon High", "16 andere paren", "Gemini Helium", "2,29 procentpunt",
        "data-lvh-nav-version", "36 van de 138", "242 om vooraf", "56 verkennende", "18 aparte",
        'href="https://lennertvhoy.github.io/field-notes/harness-benchmark/"',
        'href="https://lennertvhoy.github.io/StatePort-Site/papers/stateport-empirical-benchmark-v1.0.html"',
    )),
    SiteCheck("https://lennertvhoy.github.io/field-notes/harness-benchmark/", ("data-lvh-nav-version", "ProjectState", "StudyState")),
    SiteCheck("https://lennertvhoy.github.io/StatePort-Site/papers/stateport-empirical-benchmark-v1.0.html", ("ProjectState", "StudyState")),
    *(SiteCheck(f"https://github.com/lennertvhoy/{name}State_Template", (f"{name}State_Template",))
      for name in ("Project", "Study", "Research", "Course", "Runbook")),
    SiteCheck("https://lennertvhoy.github.io/harness-benchmark/card.png", binary_prefix=PNG_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/harness-benchmark/charts/chart1_scaffolding_crossover.svg", ("<svg",)),
    SiteCheck("https://lennertvhoy.github.io/harness-benchmark/charts/chart2_historical_migration.svg", ("<svg",)),
    SiteCheck("https://lennertvhoy.github.io/harness-benchmark/charts/chart3_bloat_vs_friction.svg", ("<svg",)),
    SiteCheck("https://lennertvhoy.github.io/harness-benchmark/charts/chart4_quantization_sensitivity.svg", ("<svg",)),
    SiteCheck("https://lennertvhoy.github.io/harness-benchmark/charts/chart5_e4_and_failure_modes.svg", ("<svg",)),
    SiteCheck("https://lennertvhoy.github.io/harness-benchmark/charts/chart6_compiler_probes.svg", ("<svg",)),
    SiteCheck("https://lennertvhoy.github.io/harness-benchmark/charts/chart_gut_feelings_scorecard.svg", ("<svg",)),
    SiteCheck("https://lennertvhoy.github.io/layer-8-5/", ("What can a coding agent change? · Layer 8.5", 'id="ch4"', 'id="ch5"', "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/layer-8-5/card.png", binary_prefix=PNG_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/stateport-recovery/", ('id="lesson"', 'id="practice"', 'id="scorer"', 'id="attempts"')),
    SiteCheck("https://lennertvhoy.github.io/stateport-recovery/tests.html", ('id="memory"', 'id="readings"', 'id="rebuild"', 'id="evidence"')),
    SiteCheck("https://lennertvhoy.github.io/stateport-recovery/lesson.zip", binary_prefix=b"PK\x03\x04"),
    SiteCheck("https://lennertvhoy.github.io/stateport-recovery/attempts.csv", ("chain,build,attempt,result", "20,4,1,Failed", "20,4,2,Passed")),
    SiteCheck("https://lennertvhoy.github.io/stateport-recovery/card.png", binary_prefix=PNG_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/stateport-recovery/test-card.png", binary_prefix=PNG_SIGNATURE),
    SiteCheck("https://lennertvhoy.github.io/stateport-recovery/windows-memory.csv", ("elapsed_seconds,linux_environment_mib,windows_available_mib", "956,832,1992")),
    SiteCheck("https://lennertvhoy.github.io/stateport-recovery/reading.js", ("attempts", "records.appendChild")),
    SiteCheck("https://lennertvhoy.github.io/stateport-recovery/reading.css", (".receipt", ".contents", "@media print")),
    SiteCheck("https://lennertvhoy.github.io/navigation.json", ('"nav_version"', '"sections"')),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/interactive/context-burn-simulator/", ("Context", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/interactive/fsrs-readiness-visualizer/", ("FSRS", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/interactive/mutation-testing-lab/", ("Mutation", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/diagnostics/", ("Diagnostic", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/prompts/correlated-verifier-problem/", ('<h1 id="the-correlated-verifier-problem">Why two checks can miss the same bug', "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/prompts/agent-failure-modes/", ("Failure Modes", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/prompts/prompt-patterns/", ("Copy-Paste Prompt Patterns", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/local-ai/shared-sqlite-memory-mcp/", ('<h1 id="shared-sqlite-memory-mcp-server">Search project notes across AI tools', "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/workflows/parallel-git-merges-and-quarantine/", ('<h1 id="parallel-git-merges-safe-quarantine-and-crash-logs">Test a change and keep a way back', "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/safety/data-isolation-and-crash-safe-outbox/", ('<h1 id="data-isolation-door-checks-and-crash-safe-outbox">Separate data and prevent repeat sends', "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/workflows/queue-scheduling-and-anti-stall/", ('<h1 id="queue-scheduling-quota-bands-and-anti-stall-monitoring">How to tell if a queue is stuck', "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/workflows/wave-orchestration/", ('<h1 id="wave-orchestration-compute-routing">How to split coding work safely', "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/safety/headless-agent-desktop/", ("Headless", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/workflows/weighted-dimension-grading/", ('<h1 id="weighted-dimension-grading-alignment-optimization">What should you fix first?', "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/safety/secret-hygiene-and-exports/", ('<h1 id="fail-closed-public-exports-secret-hygiene">Keep secrets out of a public GitHub release', "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/governing-ai-agents/", ("Prompt Template Index", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/teaching/classroom-ai-toolkit/", ("Classroom", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/essays/turtles-to-silicon/", ("Silicon", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/Lenny_Guides/linux/mullvad-and-tailscale/", ("Mullvad", "data-lvh-nav-version")),
    SiteCheck("https://lennertvhoy.github.io/feed.xml", ("<feed", "http://www.w3.org/2005/Atom", TEACHING_PDF_LABEL)),
    SiteCheck("https://lennertvhoy.github.io/llms.txt", ("lennertvhoy.github.io", TEACHING_PDF_LABEL, *STATEPORT_MARKERS)),
    SiteCheck("https://lennertvhoy.github.io/public-index.json", (
        '"schema_version"', '"diagnostics"', TEACHING_PDF_URL,
        f'"pdf_pages": {TEACHING_PDF_PAGES}', f'"pdf_size_mib": {TEACHING_PDF_MIB}',
        STATEPORT_DOWNLOAD, *STATEPORT_MARKERS,
    )),
    SiteCheck("https://lennertvhoy.github.io/assets/og-hub.png", binary_prefix=PNG_SIGNATURE),
)

MANAGED_METADATA_FIELDS: tuple[str, ...] = (
    "stars",
    "language",
    "pushed_at",
    "description",
    "homepage",
    "topics",
    "license",
    "archived",
)


def _is_rate_limited(exc: urllib.error.HTTPError) -> bool:
    """Detect HTTP 429 or GitHub X-RateLimit-Remaining: 0 responses."""
    if exc.code == 429:
        return True
    if exc.code == 403 and exc.headers:
        remaining = exc.headers.get("X-RateLimit-Remaining")
        if remaining == "0":
            return True
    return False


def _fetch_with_retry(
    url: str,
    headers: dict[str, str],
    timeout: float = 15.0,
    max_attempts: int = DEFAULT_MAX_ATTEMPTS,
    read_limit: int | None = None,
) -> tuple[int, bytes, Any, str, int]:
    """Perform HTTP GET with short exponential backoff on transient failures.

    Returns (status_code, body_bytes, response_headers, final_url, attempts_used).
    """
    last_exc: Exception | None = None
    for attempt in range(1, max_attempts + 1):
        req = urllib.request.Request(url, method="GET", headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                code = int(getattr(resp, "status", resp.getcode()))
                body = resp.read(read_limit) if read_limit is not None else resp.read()
                final_url = resp.geturl()
                if code in TRANSIENT_HTTP_CODES and attempt < max_attempts:
                    time.sleep(BACKOFF_BASE_SECONDS * (3 ** (attempt - 1)))
                    continue
                return code, body, resp.headers, final_url, attempt
        except urllib.error.HTTPError as exc:
            last_exc = exc
            retryable = exc.code in TRANSIENT_HTTP_CODES or _is_rate_limited(exc)
            if retryable and attempt < max_attempts:
                time.sleep(BACKOFF_BASE_SECONDS * (3 ** (attempt - 1)))
                continue
            raise
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_exc = exc
            if attempt < max_attempts:
                time.sleep(BACKOFF_BASE_SECONDS * (3 ** (attempt - 1)))
                continue
            raise

    assert last_exc is not None
    raise last_exc


def _verify_markers(check: SiteCheck, body: bytes) -> tuple[bool, str]:
    """Validate expected binary prefix or case-insensitive content markers."""
    if check.binary_prefix is not None:
        if not body.startswith(check.binary_prefix):
            return False, "bad-binary-header"
        if check.url == TEACHING_PDF_URL:
            # This Chromium export has one uncompressed /Type /Page marker per page.
            # Do not count the /Pages tree nodes or treat this as a general PDF parser.
            pages = len(re.findall(rb"/Type\s*/Page\b", body))
            size = round(len(body) / (1024 * 1024), 1)
            return (pages, size) == (TEACHING_PDF_PAGES, TEACHING_PDF_MIB), f"{pages} pages, {size} MiB"
        return True, "binary-ok"

    if not check.markers:
        return True, "no-marker"

    text = body.decode("utf-8", errors="ignore").lower()
    missing = [m for m in check.markers if m.lower() not in text]
    if missing:
        return False, f"missing:{','.join(missing)}"
    return True, "marker-ok"


def check_urls(include_strict: bool = False, timeout: float = 15.0) -> int:
    """Check HTTP 200 and expected content markers on live ecosystem URLs."""
    checks = list(CORE_CHECKS)
    if include_strict:
        checks.extend(STRICT_NEW_CHECKS)

    results: list[tuple[str, str, str, int, str]] = []
    failures = 0

    for check in checks:
        start = time.monotonic()
        try:
            read_limit = 4096 if check.binary_prefix is not None else 524288
            if check.url == TEACHING_PDF_URL:
                read_limit = None
            code, body, _headers, _final_url, attempts = _fetch_with_retry(
                check.url,
                headers={"User-Agent": USER_AGENT},
                timeout=timeout,
                read_limit=read_limit,
            )
            elapsed_ms = int((time.monotonic() - start) * 1000)
            marker_ok, marker_note = _verify_markers(check, body)
            ok = code == 200 and marker_ok
            status_label = "OK" if ok else "FAIL"
            if not ok:
                failures += 1
            note = marker_note if attempts == 1 else f"{marker_note}(try={attempts})"
            results.append((status_label, str(code), note, elapsed_ms, check.url))
        except urllib.error.HTTPError as exc:
            elapsed_ms = int((time.monotonic() - start) * 1000)
            failures += 1
            code_note = "RATE_LIMIT" if _is_rate_limited(exc) else "http-err"
            results.append(("FAIL", str(exc.code), code_note, elapsed_ms, check.url))
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            elapsed_ms = int((time.monotonic() - start) * 1000)
            failures += 1
            results.append(("ERR", type(exc).__name__, "net-err", elapsed_ms, check.url))

    print("\nEcosystem URL & Content-Marker Health Check")
    print(f"{'STATUS':<6}  {'CODE':<10}  {'CHECK':<18}  {'TIME':>7}  URL")
    print(f"{'-' * 6}  {'-' * 10}  {'-' * 18}  {'-' * 7}  {'-' * 48}")
    for status_label, code_str, note, elapsed_ms, url in results:
        print(f"{status_label:<6}  {code_str:<10}  {note:<18}  {elapsed_ms:>5}ms  {url}")

    passed = len(results) - failures
    print(f"\nURL check summary: {passed}/{len(results)} returned HTTP 200 with valid content markers.")
    return 0 if failures == 0 else 1


def _parse_next_link(link_header: str | None) -> str | None:
    """Extract the RFC 5988 rel=\"next\" URL from a GitHub Link header."""
    if not link_header:
        return None
    for part in link_header.split(","):
        match = re.match(r'\s*<([^>]+)>\s*;\s*rel="next"\s*', part)
        if match:
            return match.group(1)
    return None


def fetch_public_repos(token: str | None = None, timeout: float = 20.0) -> dict[str, dict[str, Any]]:
    """Fetch public repositories for GITHUB_USER via the GitHub REST API with retries."""
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": USER_AGENT,
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    repos: dict[str, dict[str, Any]] = {}
    next_url: str | None = GITHUB_API_URL

    while next_url:
        _code, body, resp_headers, _final_url, _attempts = _fetch_with_retry(
            next_url,
            headers=headers,
            timeout=timeout,
        )
        payload = json.loads(body.decode("utf-8"))
        link_header = resp_headers.get("Link") if resp_headers else None

        if not isinstance(payload, list):
            raise RuntimeError(f"Unexpected GitHub API payload type: {type(payload).__name__}")

        for repo in payload:
            if repo.get("private"):
                continue
            name = repo.get("name")
            if isinstance(name, str) and name:
                repos[name] = repo

        next_url = _parse_next_link(link_header)

    return repos


def _preserve_nonempty(candidate: Any, existing: Any) -> Any:
    """Return candidate when non-empty; otherwise preserve last-known-good existing value."""
    if isinstance(candidate, str):
        if candidate.strip():
            return candidate.strip()
    elif candidate is not None:
        return candidate
    return existing


def _resolve_license(gh_repo: dict[str, Any], existing_license: Any) -> str | None:
    """Resolve repository license while preserving curated composite license notes."""
    lic_obj = gh_repo.get("license")
    spdx_id = lic_obj.get("spdx_id") if isinstance(lic_obj, dict) else None
    valid_spdx = spdx_id if isinstance(spdx_id, str) and spdx_id not in ("", "NOASSERTION") else None

    if isinstance(existing_license, str) and "/" in existing_license:
        if not valid_spdx or valid_spdx in existing_license:
            return existing_license

    if valid_spdx:
        return valid_spdx
    if isinstance(existing_license, str) and existing_license:
        return existing_license
    return None


def _resolve_homepage(gh_repo: dict[str, Any], existing_homepage: Any) -> str | None:
    """Resolve homepage URL from GitHub metadata, falling back to last-known-good URL."""
    gh_homepage = gh_repo.get("homepage")
    if isinstance(gh_homepage, str) and gh_homepage.strip():
        return gh_homepage.strip()
    if isinstance(existing_homepage, str) and existing_homepage.strip():
        return existing_homepage.strip()
    return None


def _compute_repo_updates(gh_repo: dict[str, Any], entry: dict[str, Any]) -> dict[str, Any]:
    """Compute deterministic GitHub metadata values while preserving last-known-good values."""
    raw_topics = gh_repo.get("topics")
    if isinstance(raw_topics, list):
        topics = sorted({str(topic) for topic in raw_topics if str(topic)})
    else:
        topics = entry.get("topics") or []

    stars_raw = gh_repo.get("stargazers_count")
    stars = int(stars_raw) if isinstance(stars_raw, int) else int(entry.get("stars") or 0)

    return {
        "stars": stars,
        "language": _preserve_nonempty(gh_repo.get("language"), entry.get("language")),
        "pushed_at": _preserve_nonempty(gh_repo.get("pushed_at"), entry.get("pushed_at")),
        "description": _preserve_nonempty(gh_repo.get("description"), entry.get("description")),
        "homepage": _resolve_homepage(gh_repo, entry.get("homepage")),
        "topics": topics,
        "license": _resolve_license(gh_repo, entry.get("license")),
        "archived": bool(gh_repo.get("archived", entry.get("archived", False))),
    }


def _set_top_level_timestamps(
    data: dict[str, Any],
    *,
    checked_at: str | None = None,
    last_success_at: str | None = None,
    updated_at: str | None = None,
) -> dict[str, Any]:
    """Set checked_at, last_success_at, and optional updated_at deterministically near top."""
    rebuilt: dict[str, Any] = {}
    managed_keys = {"updated_at", "checked_at", "last_success_at"}
    inserted = False

    def _emit_timestamps() -> None:
        if updated_at is not None:
            rebuilt["updated_at"] = updated_at
        elif "updated_at" in data:
            rebuilt["updated_at"] = data["updated_at"]
        if checked_at is not None:
            rebuilt["checked_at"] = checked_at
        elif "checked_at" in data:
            rebuilt["checked_at"] = data["checked_at"]
        if last_success_at is not None:
            rebuilt["last_success_at"] = last_success_at
        elif "last_success_at" in data:
            rebuilt["last_success_at"] = data["last_success_at"]

    for key, value in data.items():
        if key in managed_keys:
            continue
        rebuilt[key] = value
        if key == "generated_at":
            _emit_timestamps()
            inserted = True

    if not inserted:
        _emit_timestamps()

    return rebuilt


def _validate_index(data: dict[str, Any]) -> None:
    """Validate structural invariants and uniqueness before atomic write."""
    if not data.get("schema_version"):
        raise ValueError("public-index.json missing schema_version")
    guide = data.get("ai_agents_guide", {})
    if (guide.get("pdf_url"), guide.get("pdf_pages"), guide.get("pdf_size_mib")) != (
        TEACHING_PDF_URL, TEACHING_PDF_PAGES, TEACHING_PDF_MIB
    ):
        raise ValueError(f"Expected teaching edition PDF metadata for {TEACHING_PDF_LABEL}")
    seen_repos: set[str] = set()
    for section in ("active_repositories", "archived_repositories"):
        entries = data.get(section)
        if not isinstance(entries, list):
            raise ValueError(f"public-index.json section {section!r} must be a list")
        for entry in entries:
            name = entry.get("name")
            if not isinstance(name, str) or not name:
                raise ValueError(f"Empty repository name in {section!r}")
            low = name.lower()
            if low in seen_repos:
                raise ValueError(f"Duplicate repository entry: {name}")
            seen_repos.add(low)


def _atomic_write_json(path: Path, data: dict[str, Any]) -> None:
    """Validate and atomically write JSON via a sibling temp file + os.replace."""
    _validate_index(data)
    rendered = json.dumps(data, indent=2, ensure_ascii=False) + "\n"
    fd, tmp_name = tempfile.mkstemp(prefix=".public-index.", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(rendered)
        os.replace(tmp_name, path)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def refresh_metadata(index_path: Path, dry_run: bool = False) -> int:
    """Refresh repository metadata in public-index.json from the GitHub API."""
    if not index_path.is_file():
        print(f"Error: index file not found: {index_path}", file=sys.stderr)
        return 1

    original_text = index_path.read_text(encoding="utf-8")
    data = json.loads(original_text)
    updated = copy.deepcopy(data)
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or None
    try:
        repos = fetch_public_repos(token=token)
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, OSError, RuntimeError) as exc:
        reason = "GitHub API rate limit" if isinstance(exc, urllib.error.HTTPError) and _is_rate_limited(exc) else str(exc)
        print(f"\nWarning: transient metadata fetch failure ({reason}). Preserving last-known-good metadata.", file=sys.stderr)
        if not dry_run:
            preserved = _set_top_level_timestamps(updated, checked_at=now_iso)
            _atomic_write_json(index_path, preserved)
            print(f"Preserved last-known-good entries in {index_path} (checked_at={now_iso}, last_success_at unchanged).")
        return 1

    repos_lower = {name.lower(): repo for name, repo in repos.items()}

    changes: list[tuple[str, str, str, Any, Any]] = []
    missing_from_api: list[str] = []

    for section in ("active_repositories", "archived_repositories"):
        entries = updated.get(section)
        if not isinstance(entries, list):
            continue

        for entry in entries:
            if not isinstance(entry, dict):
                continue
            name = entry.get("name")
            if not isinstance(name, str) or not name:
                continue

            gh_repo = repos.get(name) or repos_lower.get(name.lower())
            if gh_repo is None:
                missing_from_api.append(name)
                continue

            new_fields = _compute_repo_updates(gh_repo, entry)
            for field in MANAGED_METADATA_FIELDS:
                old_val = entry.get(field)
                new_val = new_fields[field]
                if field not in entry or old_val != new_val:
                    changes.append((section, name, field, old_val, new_val))
                    entry[field] = new_val

    print("\nGitHub Repository Metadata Refresh")
    print(f"Fetched {len(repos)} public repositories for @{GITHUB_USER}.")
    if missing_from_api:
        print(f"Warning: {len(missing_from_api)} index entries not returned by API (preserved last-known-good): {', '.join(missing_from_api)}")

    if not changes:
        print("No substantive repository metadata changes; public-index.json is up to date.")
        return 0

    updated = _set_top_level_timestamps(
        updated,
        checked_at=now_iso,
        last_success_at=now_iso,
        updated_at=now_iso,
    )

    print(f"Detected {len(changes)} metadata field change(s):")
    for section, name, field, old_val, new_val in changes:
        print(f"  - [{section}] {name}.{field}: {old_val!r} -> {new_val!r}")

    if dry_run:
        print(f"Dry run enabled: {index_path} was NOT modified (would set checked_at/last_success_at/updated_at={now_iso}).")
        return 0

    _atomic_write_json(index_path, updated)
    print(f"Updated {index_path} atomically (updated_at={now_iso}).")
    return 0


def build_parser() -> argparse.ArgumentParser:
    """Build the CLI argument parser."""
    default_index = Path(__file__).resolve().parent.parent / "public-index.json"
    parser = argparse.ArgumentParser(
        description="Check live ecosystem URLs (status + content markers) and refresh public-index.json metadata."
    )
    parser.add_argument(
        "--check-urls",
        action="store_true",
        help="Verify HTTP 200 and expected content markers on core live ecosystem URLs.",
    )
    parser.add_argument(
        "--strict-new-urls",
        action="store_true",
        help="Also verify post-push hub/lab/diagnostic/feed URLs when checking URLs.",
    )
    parser.add_argument(
        "--refresh-metadata",
        action="store_true",
        help="Refresh GitHub repo metadata fields in public-index.json.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print metadata diff summary without writing public-index.json.",
    )
    parser.add_argument(
        "--index-path",
        type=Path,
        default=default_index,
        help=f"Path to public-index.json (default: {default_index}).",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    """CLI entry point."""
    parser = build_parser()
    args = parser.parse_args(argv)

    if not args.check_urls and not args.refresh_metadata:
        parser.print_help()
        return 2

    exit_code = 0

    if args.check_urls:
        url_rc = check_urls(include_strict=args.strict_new_urls)
        if url_rc != 0:
            exit_code = url_rc

    if args.refresh_metadata:
        meta_rc = refresh_metadata(index_path=args.index_path, dry_run=args.dry_run)
        if meta_rc != 0:
            exit_code = meta_rc

    return exit_code


if __name__ == "__main__":
    sys.exit(main())
