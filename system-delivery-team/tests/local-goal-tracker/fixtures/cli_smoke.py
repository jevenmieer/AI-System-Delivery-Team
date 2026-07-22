"""Run the approved create/show/list/advance/history CLI path in isolation."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CLI = ROOT / "local_goal.py"


def call(data_dir: Path, *args: str) -> dict:
    result = subprocess.run(
        [sys.executable, str(CLI), "--data-dir", str(data_dir), *args],
        text=True,
        encoding="utf-8",
        capture_output=True,
        check=False,
    )
    stream = result.stdout if result.returncode == 0 else result.stderr
    return {"exit": result.returncode, "payload": json.loads(stream)}


def main() -> int:
    with tempfile.TemporaryDirectory(prefix="local-goal-smoke-") as name:
        data_dir = Path(name)
        created = call(data_dir, "create", "--intent-key", "smoke-1", "--title", "命令行冒烟目标")
        goal_id = created["payload"]["goal_id"]
        steps = {
            "create": created,
            "show": call(data_dir, "show", "--goal-id", goal_id),
            "list": call(data_dir, "list"),
            "advance": call(data_dir, "advance", "--goal-id", goal_id, "--to", "DISCOVERY", "--operation-key", "smoke-op-1"),
            "invalid_advance": call(data_dir, "advance", "--goal-id", goal_id, "--to", "COMPLETE", "--operation-key", "smoke-bad"),
            "history": call(data_dir, "history", "--goal-id", goal_id),
        }
        print(json.dumps(steps, ensure_ascii=False, separators=(",", ":")))
        return 0 if steps["invalid_advance"]["exit"] == 4 and steps["history"]["exit"] == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
