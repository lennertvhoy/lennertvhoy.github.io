#!/usr/bin/env python3
"""Recheck the three example downloads with the Python standard library.

Run from any directory. The checks read the public examples next to this
repository's essay, never a StatePort installation or a working database.
"""

import csv
from contextlib import closing
import json
from decimal import Decimal
from pathlib import Path
import re
import sqlite3
import statistics
from tempfile import TemporaryDirectory
from zipfile import ZipFile

FOLDER = Path(__file__).resolve().parents[1] / "stateport-recovery"
FILES = ["lesson.md", "progress.json", "history.sqlite"]
TERMS = ["€80", "15%", "€68", "€12", "€60", "10%", "€6", "€54", "permission to share", "outcome is unknown"]
EXPECTED = {
    "schema_version": 1,
    "attempts": [{"id": "a1", "question_id": "discount-1",
                  "answer_cents": 6800, "correct_cents": 1200}],
    "next_review": {"question_id": "discount-2", "after_attempt": "a1",
                    "answer_cents": 600},
    "permissions": {"share": "revoked"},
    "requests": [{"id": "r1", "status": "unknown"}],
}
ROWS = {
    "attempts": EXPECTED["attempts"][0],
    "next_review": EXPECTED["next_review"],
    "permissions": {"action": "share", "status": EXPECTED["permissions"]["share"]},
    "requests": EXPECTED["requests"][0],
}


def unique_object(pairs):
    obj = dict(pairs)
    if len(obj) != len(pairs):
        raise ValueError("progress.json: duplicate key")
    return obj


def check_db(db):
    if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
        raise ValueError("history.sqlite: integrity_check")
    if db.execute("PRAGMA user_version").fetchone() != (EXPECTED["schema_version"],):
        raise ValueError("history.sqlite: user_version")
    if db.execute("PRAGMA foreign_key_check").fetchall():
        raise ValueError("history.sqlite: broken reference")
    tables = db.execute("SELECT name FROM sqlite_master WHERE type='table' "
                        "AND name NOT GLOB 'sqlite_*'")
    if {name for name, in tables} != set(ROWS):
        raise ValueError("history.sqlite: tables")
    for table, expected in ROWS.items():
        cursor = db.execute(f'SELECT * FROM "{table}" LIMIT 2')
        columns = [column[0] for column in cursor.description]
        if set(columns) != set(expected):
            raise ValueError(f"{table}: columns")
        rows = cursor.fetchall()
        if len(rows) != 1:
            raise ValueError(f"{table}: row count")
        for key, value in zip(columns, rows[0]):
            if type(value) is not type(expected[key]) or value != expected[key]:
                raise ValueError(f"{table}.{key}: value")


def check_example(path):
    with ZipFile(path) as archive:
        if sorted(archive.namelist()) != sorted(FILES):
            raise ValueError("ZIP: file list")
        lesson = archive.read("lesson.md").decode("utf-8")
        for term in TERMS:
            if not re.search(r"(?<!\d)" + re.escape(term) + r"(?!\d)", lesson):
                raise ValueError(f"lesson.md: missing {term}")
        progress = json.loads(archive.read("progress.json").decode("utf-8"),
                              object_pairs_hook=unique_object)
        # Compare JSON types too. Python considers True and 1.0 equal to 1.
        if json.dumps(progress, sort_keys=True) != json.dumps(EXPECTED, sort_keys=True):
            raise ValueError("progress.json: content")
        check_round_trip(progress)
        with TemporaryDirectory() as temp:
            copy = Path(temp).resolve() / "history.sqlite"
            copy.write_bytes(archive.read("history.sqlite"))
            with closing(sqlite3.connect(copy.as_uri() + "?mode=ro&immutable=1", uri=True)) as db:
                check_db(db)


def check_round_trip(original):
    """Change the money fields on a copy, serialize and read it back."""
    version_two = json.loads(json.dumps(original))
    version_two["schema_version"] = 2
    for row in [*version_two["attempts"], version_two["next_review"]]:
        for name in list(row):
            if name.endswith("_cents"):
                amount = Decimal(row.pop(name)) / 100
                row[name[:-6]] = {"currency": "EUR", "amount": f"{amount:.2f}"}

    # Simulate reading the new file without access to the first in-memory object.
    restored = json.loads(json.dumps(version_two))
    restored["schema_version"] = 1
    for row in [*restored["attempts"], restored["next_review"]]:
        for name in ("answer", "correct"):
            if name not in row:
                continue
            money = row.pop(name)
            if set(money) != {"currency", "amount"} or money["currency"] != "EUR":
                raise ValueError("unrepresentable money field")
            cents = Decimal(money["amount"]) * 100
            if not cents.is_finite() or cents != int(cents):
                raise ValueError("fraction of a cent")
            row[name + "_cents"] = int(cents)
    if restored != original:
        raise ValueError("money conversion changed the history")


def check_attempts(path):
    with path.open(encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream))
    actual = [[r["chain"], r["build"], r["attempt"], r["result"]] for r in rows]
    expected = [[str(i), str(j), "1", "Passed"] for i in range(1, 21) for j in range(1, 5)]
    expected[-1] = ["20", "4", "1", "Failed"]
    expected.append(["20", "4", "2", "Passed"])
    if actual != expected:
        raise ValueError("attempts.csv: unexpected attempt history")

    # Reproduce the old rule and compare it with the no-retry rule for this example.
    for order, reported in [(rows, 20), (rows[:-2] + rows[-2:][::-1], 19)]:
        last, first = {}, {}
        for row in order:
            key = int(row["chain"]), int(row["build"])
            last[key] = row["result"]
            if row["attempt"] == "1":
                first[key] = row["result"]

        def score(results):
            return sum(all(results[i, j] == "Passed" for j in range(1, 5))
                       for i in range(1, 21))

        if score(last) != reported or score(first) != 19:
            raise ValueError("attempts.csv: scores differ from the worked example")


def check_memory(path):
    with path.open(encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream))
    elapsed = [int(row["elapsed_seconds"]) for row in rows]
    memory = [float(row["linux_environment_mib"]) for row in rows]
    available = [int(row["windows_available_mib"]) for row in rows]
    if (len(rows) != 152 or elapsed != sorted(set(elapsed))
            or elapsed[0] != 0 or elapsed[-1] != 956):
        raise ValueError("windows-memory.csv: sample count or time range")
    measured = (
        round(statistics.median(memory)),
        round(statistics.quantiles(memory, n=100, method="inclusive")[94]),
        round(max(memory)), min(available),
    )
    if measured != (1262, 2922, 3084, 759):
        raise ValueError("windows-memory.csv: summary differs from the article")


if __name__ == "__main__":
    check_example(FOLDER / "lesson.zip")
    # Include cents that would be lost if a reader rounded to whole euros.
    fractional = json.loads(json.dumps(EXPECTED))
    fractional["attempts"][0]["answer_cents"] = 6801
    check_round_trip(fractional)
    check_attempts(FOLDER / "attempts.csv")
    check_memory(FOLDER / "windows-memory.csv")
    print("The example lesson, scores and memory readings match the test notes.")
