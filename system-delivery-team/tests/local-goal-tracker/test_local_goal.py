from __future__ import annotations

import json
import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest
import hashlib
from pathlib import Path

from local_goal import ALLOWED_TRANSITIONS, EXIT_CODES, Store, GoalError, GoalService


ROOT = Path(__file__).resolve().parent
CLI = ROOT / "local_goal.py"


class GoalTrackerTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory(prefix="local-goal-tracker-")
        self.data_dir = Path(self.tmp.name)
        self.store = Store(self.data_dir)
        self.store.open()
        self.service = GoalService(self.store)

    def tearDown(self) -> None:
        self.store.close()
        self.tmp.cleanup()

    def create_goal(self, key: str = "goal-1", title: str = "端到端交付测试") -> dict:
        return self.service.create(key, title)

    def test_create_replay_conflict_and_queries(self) -> None:
        created = self.create_goal()
        replayed = self.service.create("goal-1", "端到端交付测试")
        self.assertEqual(replayed["outcome"], "replayed")
        self.assertEqual(replayed["goal_id"], created["goal_id"])
        with self.assertRaises(GoalError) as caught:
            self.service.create("goal-1", "另一个标题")
        self.assertEqual(caught.exception.error_code, "ERR_IDEMPOTENCY_CONFLICT")
        listed = self.service.list_goals()
        self.assertEqual(len(listed["goals"]), 1)
        shown = self.service.show(created["goal_id"])
        self.assertEqual(shown["goal"]["title"], "端到端交付测试")
        events = self.service.history(created["goal_id"])["events"]
        self.assertEqual([event["result"] for event in events], ["applied", "replayed", "conflict"])

    def test_transition_matrix_and_rejection_preserve_state(self) -> None:
        goal_id = self.create_goal()["goal_id"]
        for index, target in enumerate(
            [
                "DISCOVERY",
                "FEASIBILITY",
                "PRODUCT_DECISION",
                "ARCHITECTURE",
                "IMPLEMENTATION",
                "QUALITY",
                "COMPLETE",
            ]
        ):
            result = self.service.advance(goal_id, target, f"op-{index}")
            self.assertEqual(result["to_state"], target)
        with self.assertRaises(GoalError) as caught:
            self.service.advance(goal_id, "INTAKE", "illegal-terminal")
        self.assertEqual(caught.exception.error_code, "ERR_INVALID_TRANSITION")
        self.assertEqual(self.service.show(goal_id)["goal"]["state"], "COMPLETE")
        self.assertEqual(len(ALLOWED_TRANSITIONS["COMPLETE"]), 0)

    def test_all_allowed_edges_are_executable(self) -> None:
        for current, targets in ALLOWED_TRANSITIONS.items():
            for target in targets:
                with self.subTest(current=current, target=target):
                    goal_id = self.create_goal(f"{current}-{target}")["goal_id"]
                    path = ["DISCOVERY", "FEASIBILITY", "PRODUCT_DECISION", "ARCHITECTURE", "IMPLEMENTATION", "QUALITY", "COMPLETE"]
                    current_state = "INTAKE"
                    for next_state in path:
                        if current_state == current:
                            break
                        self.service.advance(goal_id, next_state, f"setup-{current}-{target}-{next_state}")
                        current_state = next_state
                    if current_state != current:
                        self.fail(f"test setup did not reach {current}; got {current_state}")
                    self.service.advance(goal_id, target, f"edge-{current}-{target}")
                    self.assertEqual(self.service.show(goal_id)["goal"]["state"], target)

    def test_operation_replay_and_conflict(self) -> None:
        goal_id = self.create_goal()["goal_id"]
        applied = self.service.advance(goal_id, "DISCOVERY", "same-op")
        replayed = self.service.advance(goal_id, "DISCOVERY", "same-op")
        self.assertEqual(replayed["outcome"], "replayed")
        self.assertEqual(replayed["to_state"], applied["to_state"])
        with self.assertRaises(GoalError) as caught:
            self.service.advance(goal_id, "FEASIBILITY", "same-op")
        self.assertEqual(caught.exception.error_code, "ERR_IDEMPOTENCY_CONFLICT")
        self.assertEqual(self.service.show(goal_id)["goal"]["state"], "DISCOVERY")

    def test_rejected_operation_replays_original_error(self) -> None:
        goal_id = self.create_goal()["goal_id"]
        for attempt in range(2):
            with self.subTest(attempt=attempt), self.assertRaises(GoalError) as caught:
                self.service.advance(goal_id, "COMPLETE", "rejected-op")
            self.assertEqual(caught.exception.error_code, "ERR_INVALID_TRANSITION")
        events = self.service.history(goal_id)["events"]
        self.assertEqual([event["result"] for event in events[-2:]], ["rejected", "replayed"])

    def test_inconsistent_operation_result_requires_recovery(self) -> None:
        self.create_goal()
        self.store.conn.execute("UPDATE operations SET result_json='not-json' WHERE operation_key='goal-1'")
        with self.assertRaises(GoalError) as caught:
            self.service.create("goal-1", "端到端交付测试")
        self.assertEqual(caught.exception.error_code, "ERR_RECOVERY_REQUIRED")

    def test_missing_goal_and_usage_bounds(self) -> None:
        for attempt in range(2):
            with self.subTest(attempt=attempt), self.assertRaises(GoalError) as caught:
                self.service.advance("missing", "DISCOVERY", "missing-op")
            self.assertEqual(caught.exception.error_code, "ERR_NOT_FOUND")
        audit = self.store.rows("SELECT goal_id, result FROM audit_events WHERE operation_key='missing-op' ORDER BY event_id")
        self.assertEqual([(row["goal_id"], row["result"]) for row in audit], [(None, "rejected"), (None, "replayed")])
        with self.assertRaises(GoalError) as caught:
            self.create_goal("too-long", "x" * 4097)
        self.assertEqual(caught.exception.error_code, "ERR_USAGE")

    def test_missing_goal_cli_replays_not_found(self) -> None:
        first = self.run_cli("advance", "--goal-id", "missing-goal", "--to", "DISCOVERY", "--operation-key", "missing-cli-op")
        second = self.run_cli("advance", "--goal-id", "missing-goal", "--to", "DISCOVERY", "--operation-key", "missing-cli-op")
        self.assertEqual((first.returncode, second.returncode), (EXIT_CODES["ERR_NOT_FOUND"], EXIT_CODES["ERR_NOT_FOUND"]))
        self.assertEqual(json.loads(first.stderr)["error_code"], "ERR_NOT_FOUND")
        replay = json.loads(second.stderr)
        self.assertEqual(replay["error_code"], "ERR_NOT_FOUND")
        self.assertEqual(replay["outcome"], "replayed")

    def test_cli_contract_and_unicode(self) -> None:
        created = self.run_cli("create", "--intent-key", "cli-1", "--title", "本地目标")
        self.assertEqual(created.returncode, 0, created.stderr)
        payload = json.loads(created.stdout)
        self.assertEqual(payload["state"], "INTAKE")
        goal_id = payload["goal_id"]
        advanced = self.run_cli("advance", "--goal-id", goal_id, "--to", "DISCOVERY", "--operation-key", "cli-op")
        self.assertEqual(advanced.returncode, 0, advanced.stderr)
        rejected = self.run_cli("advance", "--goal-id", goal_id, "--to", "COMPLETE", "--operation-key", "bad-op")
        self.assertEqual(rejected.returncode, EXIT_CODES["ERR_INVALID_TRANSITION"])
        self.assertEqual(json.loads(rejected.stderr)["error_code"], "ERR_INVALID_TRANSITION")
        replayed_rejection = self.run_cli("advance", "--goal-id", goal_id, "--to", "COMPLETE", "--operation-key", "bad-op")
        self.assertEqual(replayed_rejection.returncode, EXIT_CODES["ERR_INVALID_TRANSITION"])
        self.assertEqual(json.loads(replayed_rejection.stderr)["outcome"], "replayed")
        listed = self.run_cli("list")
        self.assertEqual(len(json.loads(listed.stdout)["goals"]), 1)

    def test_crash_after_commit_replays_without_duplicate(self) -> None:
        first = self.run_cli(
            "create",
            "--intent-key",
            "crash-create",
            "--title",
            "提交后进程终止",
            env={"LOCAL_GOAL_TEST_CRASH_POINT": "after_commit"},
        )
        self.assertEqual(first.returncode, 92)
        retry = self.run_cli("create", "--intent-key", "crash-create", "--title", "提交后进程终止")
        self.assertEqual(retry.returncode, 0, retry.stderr)
        self.assertEqual(json.loads(retry.stdout)["outcome"], "replayed")
        listed = self.run_cli("list")
        self.assertEqual(len(json.loads(listed.stdout)["goals"]), 1)

    def test_crash_before_commit_rolls_back(self) -> None:
        first = self.run_cli(
            "create",
            "--intent-key",
            "crash-before",
            "--title",
            "提交前进程终止",
            env={"LOCAL_GOAL_TEST_CRASH_POINT": "before_commit"},
        )
        self.assertEqual(first.returncode, 91)
        retry = self.run_cli("create", "--intent-key", "crash-before", "--title", "提交前进程终止")
        self.assertEqual(retry.returncode, 0, retry.stderr)
        self.assertEqual(json.loads(retry.stdout)["outcome"], "created")

    def test_corruption_and_unknown_schema_are_explicit(self) -> None:
        self.create_goal()
        self.store.close()
        db_path = self.data_dir / "data.sqlite3"
        conn = sqlite3.connect(db_path)
        try:
            conn.execute("UPDATE schema_meta SET version=99")
            conn.commit()
        finally:
            conn.close()
        unsupported = self.run_cli("list")
        self.assertEqual(unsupported.returncode, EXIT_CODES["ERR_SCHEMA_UNSUPPORTED"])
        self.assertEqual(json.loads(unsupported.stderr)["error_code"], "ERR_SCHEMA_UNSUPPORTED")
        db_path.write_bytes(b"not-a-sqlite-database")
        corrupt = self.run_cli("list")
        self.assertEqual(corrupt.returncode, EXIT_CODES["ERR_STORAGE"])
        self.assertEqual(json.loads(corrupt.stderr)["error_code"], "ERR_STORAGE")

    def test_malformed_schema_version_is_controlled_json(self) -> None:
        self.create_goal()
        self.store.close()
        db_path = self.data_dir / "data.sqlite3"
        before = hashlib.sha256(db_path.read_bytes()).hexdigest()
        conn = sqlite3.connect(db_path)
        try:
            conn.execute("UPDATE schema_meta SET version='not-an-integer'")
            conn.commit()
        finally:
            conn.close()
        altered = hashlib.sha256(db_path.read_bytes()).hexdigest()
        result = self.run_cli("list")
        self.assertEqual(result.returncode, EXIT_CODES["ERR_STORAGE"])
        self.assertEqual(len(result.stderr.strip().splitlines()), 1)
        self.assertEqual(json.loads(result.stderr)["error_code"], "ERR_STORAGE")
        self.assertNotIn("Traceback", result.stderr)
        self.assertNotIn(str(ROOT), result.stderr)
        self.assertNotEqual(before, altered)
        self.assertEqual(hashlib.sha256(db_path.read_bytes()).hexdigest(), altered)

    def test_truncated_data_page_is_explicit_and_preserved(self) -> None:
        for index in range(80):
            self.create_goal(f"truncate-{index}", "x" * 256)
        self.store.close()
        db_path = self.data_dir / "data.sqlite3"
        content = db_path.read_bytes()
        self.assertGreater(len(content), 4096)
        db_path.write_bytes(content[:-100])
        damaged_hash = hashlib.sha256(db_path.read_bytes()).hexdigest()
        result = self.run_cli("list")
        self.assertEqual(result.returncode, EXIT_CODES["ERR_STORAGE"])
        self.assertEqual(json.loads(result.stderr)["error_code"], "ERR_STORAGE")
        self.assertEqual(hashlib.sha256(db_path.read_bytes()).hexdigest(), damaged_hash)

    def test_corrupt_audit_details_is_explicit_storage_error(self) -> None:
        goal_id = self.create_goal()["goal_id"]
        self.store.conn.execute("UPDATE audit_events SET details_json='{' WHERE goal_id=?", (goal_id,))
        result = self.run_cli("history", "--goal-id", goal_id)
        self.assertEqual(result.returncode, EXIT_CODES["ERR_STORAGE"])
        self.assertEqual(len(result.stderr.strip().splitlines()), 1)
        self.assertEqual(json.loads(result.stderr)["error_code"], "ERR_STORAGE")
        self.assertNotIn("Traceback", result.stderr)
        self.assertNotIn(str(ROOT), result.stderr)

    def test_lock_returns_bounded_busy_error(self) -> None:
        goal_id = self.create_goal()["goal_id"]
        self.store.conn.execute("BEGIN IMMEDIATE")
        try:
            result = self.run_cli("advance", "--goal-id", goal_id, "--to", "DISCOVERY", "--operation-key", "busy-op")
        finally:
            self.store.rollback()
        self.assertEqual(result.returncode, EXIT_CODES["ERR_BUSY"])
        self.assertEqual(json.loads(result.stderr)["error_code"], "ERR_BUSY")

    def run_cli(self, *args: str, env: dict[str, str] | None = None) -> subprocess.CompletedProcess[str]:
        command = [sys.executable, str(CLI), "--data-dir", str(self.data_dir), *args]
        merged = os.environ.copy()
        if env:
            merged.update(env)
        return subprocess.run(command, text=True, encoding="utf-8", capture_output=True, env=merged, check=False)


if __name__ == "__main__":
    unittest.main()
