"""Full-scale CLI regression for QB-001 through QB-003."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import sqlite3
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
CLI = ROOT / "local_goal.py"
SAMPLE_COUNT = 20
RECOVERY_SAMPLE_COUNT = 10


def percentile_95(values: list[float]) -> float:
    ordered = sorted(values)
    return ordered[max(0, math.ceil(0.95 * len(ordered)) - 1)]


def run_cli(data_dir: Path, *args: str, env: dict[str, str] | None = None) -> tuple[subprocess.CompletedProcess[str], float]:
    merged = os.environ.copy()
    merged["PYTHONDONTWRITEBYTECODE"] = "1"
    if env:
        merged.update(env)
    started = time.perf_counter()
    result = subprocess.run(
        [sys.executable, str(CLI), "--data-dir", str(data_dir), *args],
        text=True,
        encoding="utf-8",
        capture_output=True,
        env=merged,
        check=False,
    )
    return result, (time.perf_counter() - started) * 1000


def parse_success(result: subprocess.CompletedProcess[str]) -> dict[str, Any]:
    if result.returncode != 0:
        raise RuntimeError(f"CLI failed with {result.returncode}: {result.stderr}")
    return json.loads(result.stdout)


def load_capacity_fixture(data_dir: Path) -> dict[str, int]:
    initialized, _ = run_cli(data_dir, "list")
    parse_success(initialized)
    timestamp = "2026-07-21T00:00:00.000Z"
    goals: list[tuple[Any, ...]] = []
    operations: list[tuple[Any, ...]] = []
    events: list[tuple[Any, ...]] = []
    goal_ids = [f"perf-goal-{index:04d}" for index in range(1000)]
    event_id = 1
    forward = (
        ("INTAKE", "DISCOVERY"),
        ("DISCOVERY", "FEASIBILITY"),
        ("FEASIBILITY", "PRODUCT_DECISION"),
        ("PRODUCT_DECISION", "ARCHITECTURE"),
        ("ARCHITECTURE", "IMPLEMENTATION"),
        ("IMPLEMENTATION", "QUALITY"),
        ("QUALITY", "COMPLETE"),
    )
    for index, goal_id in enumerate(goal_ids):
        intent = f"perf-create-{index}"
        goals.append((goal_id, intent, f"performance goal {index}", "COMPLETE", timestamp, timestamp))
        result = {"ok": True, "command": "create", "outcome": "created", "goal_id": goal_id, "state": "INTAKE", "operation_key": intent}
        operations.append((intent, goal_id, "create", hashlib.sha256(intent.encode()).hexdigest(), "created", None, json.dumps(result), timestamp))
        events.append((event_id, intent, goal_id, "create", None, "INTAKE", "applied", None, timestamp, '{"outcome":"created"}'))
        event_id += 1
        for step, (from_state, to_state) in enumerate(forward):
            key = f"perf-advance-{index}-{step}"
            result = {"ok": True, "command": "advance", "outcome": "applied", "from_state": from_state, "to_state": to_state, "goal_id": goal_id, "operation_key": key}
            operations.append((key, goal_id, "advance", hashlib.sha256(key.encode()).hexdigest(), "applied", None, json.dumps(result), timestamp))
            events.append((event_id, key, goal_id, "advance", from_state, to_state, "applied", None, timestamp, "{}"))
            event_id += 1
    for index in range(12000):
        goal_id = goal_ids[index % len(goal_ids)]
        key = f"perf-reject-{index}"
        result = {"ok": False, "command": "advance", "outcome": "rejected", "error_code": "ERR_INVALID_TRANSITION", "goal_id": goal_id, "current_state": "COMPLETE", "requested_state": "INTAKE", "operation_key": key}
        operations.append((key, goal_id, "advance", hashlib.sha256(key.encode()).hexdigest(), "rejected", "ERR_INVALID_TRANSITION", json.dumps(result), timestamp))
        events.append((event_id, key, goal_id, "advance", "COMPLETE", "INTAKE", "rejected", "ERR_INVALID_TRANSITION", timestamp, "{}"))
        event_id += 1
    conn = sqlite3.connect(data_dir / "data.sqlite3")
    try:
        conn.execute("PRAGMA foreign_keys=ON")
        conn.execute("BEGIN IMMEDIATE")
        conn.executemany("INSERT INTO goals(goal_id, create_intent_key, title, state, created_at, updated_at) VALUES (?,?,?,?,?,?)", goals)
        conn.executemany("INSERT INTO operations(operation_key, goal_id, kind, request_digest, result, error_code, result_json, created_at) VALUES (?,?,?,?,?,?,?,?)", operations)
        conn.executemany("INSERT INTO audit_events(event_id, operation_key, goal_id, action, from_state, to_state, result, reason, occurred_at, details_json) VALUES (?,?,?,?,?,?,?,?,?,?)", events)
        conn.commit()
        return {
            "goals": conn.execute("SELECT COUNT(*) FROM goals").fetchone()[0],
            "operations": conn.execute("SELECT COUNT(*) FROM operations").fetchone()[0],
            "events": conn.execute("SELECT COUNT(*) FROM audit_events").fetchone()[0],
        }
    finally:
        conn.close()


def measure(data_dir: Path) -> dict[str, Any]:
    samples: dict[str, list[float]] = {
        "startup_and_list_ms": [],
        "query_show_ms": [],
        "create_ms": [],
        "advance_ms": [],
        "reject_ms": [],
        "recovery_ms": [],
    }
    for _ in range(SAMPLE_COUNT):
        result, elapsed = run_cli(data_dir, "list")
        parse_success(result)
        samples["startup_and_list_ms"].append(elapsed)
    for index in range(SAMPLE_COUNT):
        result, elapsed = run_cli(data_dir, "show", "--goal-id", f"perf-goal-{index:04d}")
        parse_success(result)
        samples["query_show_ms"].append(elapsed)
    for index in range(SAMPLE_COUNT):
        result, elapsed = run_cli(data_dir, "create", "--intent-key", f"measure-create-{index}", "--title", f"measured create {index}")
        body = parse_success(result)
        samples["create_ms"].append(elapsed)
        result, elapsed = run_cli(data_dir, "advance", "--goal-id", body["goal_id"], "--to", "DISCOVERY", "--operation-key", f"measure-advance-{index}")
        parse_success(result)
        samples["advance_ms"].append(elapsed)
    for index in range(SAMPLE_COUNT):
        result, elapsed = run_cli(data_dir, "advance", "--goal-id", f"perf-goal-{index:04d}", "--to", "INTAKE", "--operation-key", f"measure-reject-{index}")
        if result.returncode != 4 or json.loads(result.stderr).get("error_code") != "ERR_INVALID_TRANSITION":
            raise RuntimeError(f"rejection probe failed: {result.returncode} {result.stderr}")
        samples["reject_ms"].append(elapsed)
    for index in range(RECOVERY_SAMPLE_COUNT):
        intent = f"measure-recovery-{index}"
        crashed, _ = run_cli(data_dir, "create", "--intent-key", intent, "--title", f"recovery {index}", env={"LOCAL_GOAL_TEST_CRASH_POINT": "after_commit"})
        if crashed.returncode != 92:
            raise RuntimeError(f"recovery crash probe returned {crashed.returncode}")
        result, elapsed = run_cli(data_dir, "create", "--intent-key", intent, "--title", f"recovery {index}")
        if parse_success(result).get("outcome") != "replayed":
            raise RuntimeError("recovery retry was not replayed")
        samples["recovery_ms"].append(elapsed)
    metrics = {
        name: {
            "count": len(values),
            "min_ms": round(min(values), 3),
            "mean_ms": round(sum(values) / len(values), 3),
            "p95_ms": round(percentile_95(values), 3),
            "max_ms": round(max(values), 3),
        }
        for name, values in samples.items()
    }
    budgets = {
        "QB-001_create": metrics["create_ms"]["p95_ms"] <= 500,
        "QB-001_advance": metrics["advance_ms"]["p95_ms"] <= 500,
        "QB-001_reject": metrics["reject_ms"]["p95_ms"] <= 500,
        "QB-001_query": metrics["query_show_ms"]["p95_ms"] <= 500,
        "QB-002_startup": metrics["startup_and_list_ms"]["p95_ms"] <= 1000,
        "QB-003_recovery": metrics["recovery_ms"]["p95_ms"] <= 2000,
    }
    return {"metrics": metrics, "budgets": budgets, "all_budgets_met": all(budgets.values())}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="local-goal-full-scale-") as name:
        data_dir = Path(name)
        counts = load_capacity_fixture(data_dir)
        if counts != {"goals": 1000, "operations": 20000, "events": 20000}:
            raise RuntimeError(f"fixture counts are wrong: {counts}")
        result = {
            "suite": "implementation-full-scale-performance-v0.2",
            "fixture": counts,
            "method": "real CLI subprocess samples on a 1000-goal/20000-operation/20000-event SQLite v1 fixture",
            **measure(data_dir),
        }
    encoded = json.dumps(result, ensure_ascii=False, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(encoded + "\n", encoding="utf-8")
    print(encoded)
    return 0 if result["all_budgets_met"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
