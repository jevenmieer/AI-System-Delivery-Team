"""Compare SQLite integrity checks on the approved capacity fixture."""

from __future__ import annotations

import argparse
import json
import sqlite3
import tempfile
import time
from pathlib import Path

from full_scale_performance import load_capacity_fixture


def measure(conn: sqlite3.Connection, sql: str, count: int = 7) -> dict[str, object]:
    values: list[float] = []
    result: list[tuple[object, ...]] = []
    for _ in range(count):
        started = time.perf_counter()
        result = conn.execute(sql).fetchall()
        values.append((time.perf_counter() - started) * 1000)
    return {
        "samples_ms": [round(value, 3) for value in values],
        "min_ms": round(min(values), 3),
        "mean_ms": round(sum(values) / len(values), 3),
        "max_ms": round(max(values), 3),
        "result": result[:1],
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="local-goal-integrity-profile-") as name:
        data_dir = Path(name)
        counts = load_capacity_fixture(data_dir)
        conn = sqlite3.connect(data_dir / "data.sqlite3")
        try:
            result = {
                "suite": "implementation-integrity-profile-v0.2",
                "fixture": counts,
                "schema_query": measure(conn, "SELECT version FROM schema_meta LIMIT 1"),
                "quick_check_1": measure(conn, "PRAGMA quick_check(1)"),
                "integrity_check": measure(conn, "PRAGMA integrity_check"),
            }
        finally:
            conn.close()
    encoded = json.dumps(result, ensure_ascii=False, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(encoded + "\n", encoding="utf-8")
    print(encoded)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
