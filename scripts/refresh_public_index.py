#!/usr/bin/env python3
"""Verify live ecosystem URLs and deterministically refresh public-index.json metadata.

Uses only the Python 3 standard library.
"""

from __future__ import annotations

import argparse
import copy
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

GITHUB_USER = "lennertvhoy"
GITHUB_API_URL = f"https://api.github.com/users/{GITHUB_USER}/repos?type=public&per_page=100"
USER_AGENT = "lennertvhoy-ecosystem-health/1.0"

CORE_URLS: tuple[str, ...] = (
    "https://lennertvhoy.github.io/",
    "https://lennertvhoy.github.io/Lenny_Guides/",
    "https://lennertvhoy.github.io/Lenny_Guides/book/",
    "https://lennertvhoy.github.io/Lenny_Guides/interactive/timeline/",
    "https://lennertvhoy.github.io/Lenny_Guides/interactive/delegation-router/",
    "https://lennertvhoy.github.io/wayland-raw-accel/",
    "https://lennertvhoy.github.io/StatePort-Site/",
    "https://lennertvhoy.github.io/field-notes/",
    "https://lennertvhoy.github.io/field-notes/tor-routed-agent/",
)

STRICT_NEW_URLS: tuple[str, ...] = (
    "https://lennertvhoy.github.io/Lenny_Guides/interactive/context-burn-simulator/",
    "https://lennertvhoy.github.io/Lenny_Guides/interactive/fsrs-readiness-visualizer/",
    "https://lennertvhoy.github.io/feed.xml",
    "https://lennertvhoy.github.io/llms.txt",
    "https://lennertvhoy.github.io/public-index.json",
    "https://lennertvhoy.github.io/assets/og-hub.png",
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


def check_urls(include_strict: bool = False, timeout: float = 15.0) -> int:
    """Check HTTP 200 health on live ecosystem URLs and print a status table."""
    urls = list(CORE_URLS)
    if include_strict:
        urls.extend(STRICT_NEW_URLS)

    results: list[tuple[str, str, int, str]] = []
    failures = 0

    for url in urls:
        req = urllib.request.Request(
            url,
            method="GET",
            headers={"User-Agent": USER_AGENT},
        )
        start = time.monotonic()
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                code = getattr(resp, "status", resp.getcode())
                elapsed_ms = int((time.monotonic() - start) * 1000)
                ok = code == 200
                status_label = "OK" if ok else "FAIL"
                if not ok:
                    failures += 1
                results.append((status_label, str(code), elapsed_ms, url))
        except urllib.error.HTTPError as exc:
            elapsed_ms = int((time.monotonic() - start) * 1000)
            failures += 1
            results.append(("FAIL", str(exc.code), elapsed_ms, url))
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            elapsed_ms = int((time.monotonic() - start) * 1000)
            failures += 1
            results.append(("ERR", type(exc).__name__, elapsed_ms, url))

    print("\nEcosystem URL Health Check")
    print(f"{'STATUS':<6}  {'CODE':<10}  {'TIME':>7}  URL")
    print(f"{'-' * 6}  {'-' * 10}  {'-' * 7}  {'-' * 48}")
    for status_label, code_str, elapsed_ms, url in results:
        print(f"{status_label:<6}  {code_str:<10}  {elapsed_ms:>5}ms  {url}")

    passed = len(results) - failures
    print(f"\nURL check summary: {passed}/{len(results)} returned HTTP 200.")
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
    """Fetch public repositories for GITHUB_USER via the GitHub REST API."""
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
        req = urllib.request.Request(next_url, method="GET", headers=headers)
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            link_header = resp.headers.get("Link")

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
    """Resolve homepage URL from GitHub metadata, falling back to existing manual URL."""
    gh_homepage = gh_repo.get("homepage")
    if isinstance(gh_homepage, str) and gh_homepage.strip():
        return gh_homepage.strip()
    if isinstance(existing_homepage, str) and existing_homepage.strip():
        return existing_homepage.strip()
    return None


def _compute_repo_updates(gh_repo: dict[str, Any], entry: dict[str, Any]) -> dict[str, Any]:
    """Compute deterministic GitHub metadata values for a repository entry."""
    raw_topics = gh_repo.get("topics") or []
    topics = sorted({str(topic) for topic in raw_topics if str(topic)})

    return {
        "stars": int(gh_repo.get("stargazers_count") or 0),
        "language": gh_repo.get("language"),
        "pushed_at": gh_repo.get("pushed_at"),
        "description": gh_repo.get("description"),
        "homepage": _resolve_homepage(gh_repo, entry.get("homepage")),
        "topics": topics,
        "license": _resolve_license(gh_repo, entry.get("license")),
        "archived": bool(gh_repo.get("archived", False)),
    }


def _insert_updated_at(data: dict[str, Any], timestamp: str) -> dict[str, Any]:
    """Set top-level updated_at deterministically right after generated_at."""
    if "updated_at" in data:
        data["updated_at"] = timestamp
        return data

    rebuilt: dict[str, Any] = {}
    inserted = False
    for key, value in data.items():
        rebuilt[key] = value
        if key == "generated_at":
            rebuilt["updated_at"] = timestamp
            inserted = True
    if not inserted:
        rebuilt["updated_at"] = timestamp
    return rebuilt


def refresh_metadata(index_path: Path, dry_run: bool = False) -> int:
    """Refresh repository metadata in public-index.json from the GitHub API."""
    if not index_path.is_file():
        print(f"Error: index file not found: {index_path}", file=sys.stderr)
        return 1

    original_text = index_path.read_text(encoding="utf-8")
    data = json.loads(original_text)
    updated = copy.deepcopy(data)

    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or None
    repos = fetch_public_repos(token=token)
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
        print(f"Warning: {len(missing_from_api)} index entries not returned by API: {', '.join(missing_from_api)}")

    if not changes:
        print("No substantive repository metadata changes; public-index.json is up to date.")
        return 0

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    updated = _insert_updated_at(updated, now_iso)

    print(f"Detected {len(changes)} metadata field change(s):")
    for section, name, field, old_val, new_val in changes:
        print(f"  - [{section}] {name}.{field}: {old_val!r} -> {new_val!r}")

    if dry_run:
        print(f"Dry run enabled: {index_path} was NOT modified (would set updated_at={now_iso}).")
        return 0

    rendered = json.dumps(updated, indent=2, ensure_ascii=False) + "\n"
    index_path.write_text(rendered, encoding="utf-8")
    print(f"Updated {index_path} (updated_at={now_iso}).")
    return 0


def build_parser() -> argparse.ArgumentParser:
    """Build the CLI argument parser."""
    default_index = Path(__file__).resolve().parent.parent / "public-index.json"
    parser = argparse.ArgumentParser(
        description="Check live ecosystem URLs and refresh public-index.json metadata from GitHub."
    )
    parser.add_argument(
        "--check-urls",
        action="store_true",
        help="Verify HTTP 200 on core live ecosystem URLs.",
    )
    parser.add_argument(
        "--strict-new-urls",
        action="store_true",
        help="Also verify post-push hub/lab/feed URLs when checking URLs.",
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
