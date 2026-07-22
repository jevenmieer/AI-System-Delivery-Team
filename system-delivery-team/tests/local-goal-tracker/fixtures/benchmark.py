"""Measure a small local baseline at the v1 capacity budget."""

from __future__ import annotations

import statistics
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from local_goal import GoalService, Store


def p95(values: list[float]) -> float:
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, int(len(ordered) * 0.95))]


def main() -> int:
    create_times: list[float] = []
    advance_times: list[float] = []
    show_times: list[float] = []
    with tempfile.TemporaryDirectory(prefix="local-goal-benchmark-") as name:
        store = Store(Path(name))
        store.open()
        service = GoalService(store)
        goal_ids: list[str] = []
        for index in range(1000):
            start = time.perf_counter()
            goal_ids.append(service.create(f"bench-{index}", f"benchmark goal {index}")["goal_id"])
            create_times.append((time.perf_counter() - start) * 1000)
        for index, goal_id in enumerate(goal_ids):
            for state in ("DISCOVERY", "FEASIBILITY", "PRODUCT_DECISION", "ARCHITECTURE", "IMPLEMENTATION", "QUALITY", "COMPLETE"):
                start = time.perf_counter()
                service.advance(goal_id, state, f"bench-op-{index}-{state}")
                advance_times.append((time.perf_counter() - start) * 1000)
        for goal_id in goal_ids[::50]:
            start = time.perf_counter()
            service.show(goal_id)
            show_times.append((time.perf_counter() - start) * 1000)
        print(
            "create_ms_p95={:.2f} advance_ms_p95={:.2f} show_ms_p95={:.2f} "
            "create_ms_mean={:.2f} advance_ms_mean={:.2f} events={}".format(
                p95(create_times),
                p95(advance_times),
                p95(show_times),
                statistics.mean(create_times),
                statistics.mean(advance_times),
                1000 + 7000,
            )
        )
        store.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
