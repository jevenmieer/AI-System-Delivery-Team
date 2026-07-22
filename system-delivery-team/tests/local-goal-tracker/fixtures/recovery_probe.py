"""Reproduce commit/response crash recovery using only the standard library."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CLI = ROOT / "local_goal.py"


def run(data_dir: Path, *args: str, env: dict[str, str] | None = None) -> subprocess.CompletedProcess[str]:
    merged = os.environ.copy()
    if env:
        merged.update(env)
    return subprocess.run(
        [sys.executable, str(CLI), "--data-dir", str(data_dir), *args],
        text=True,
        encoding="utf-8",
        capture_output=True,
        env=merged,
        check=False,
    )


def main() -> int:
    with tempfile.TemporaryDirectory(prefix="local-goal-recovery-") as name:
        data_dir = Path(name)
        crashed = run(
            data_dir,
            "create",
            "--intent-key",
            "recovery-intent",
            "--title",
            "提交后响应前终止",
            env={"LOCAL_GOAL_TEST_CRASH_POINT": "after_commit"},
        )
        replay = run(data_dir, "create", "--intent-key", "recovery-intent", "--title", "提交后响应前终止")
        listed = run(data_dir, "list")
        result = {
            "crash_exit": crashed.returncode,
            "retry_exit": replay.returncode,
            "retry": json.loads(replay.stdout or replay.stderr),
            "list": json.loads(listed.stdout or listed.stderr),
        }
        print(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
        return 0 if crashed.returncode == 92 and replay.returncode == 0 and len(result["list"]["goals"]) == 1 else 1


if __name__ == "__main__":
    raise SystemExit(main())
