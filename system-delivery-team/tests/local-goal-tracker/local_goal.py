#!/usr/bin/env python3
"""Local goal tracker CLI, SQLite schema v1, and domain service."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sqlite3
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable


STATES = (
    "INTAKE",
    "DISCOVERY",
    "FEASIBILITY",
    "PRODUCT_DECISION",
    "ARCHITECTURE",
    "IMPLEMENTATION",
    "QUALITY",
    "COMPLETE",
)

ALLOWED_TRANSITIONS = {
    "INTAKE": {"DISCOVERY"},
    "DISCOVERY": {"FEASIBILITY"},
    "FEASIBILITY": {"PRODUCT_DECISION", "DISCOVERY"},
    "PRODUCT_DECISION": {"ARCHITECTURE"},
    "ARCHITECTURE": {"IMPLEMENTATION", "PRODUCT_DECISION"},
    "IMPLEMENTATION": {"QUALITY", "ARCHITECTURE"},
    "QUALITY": {"COMPLETE", "IMPLEMENTATION", "ARCHITECTURE", "PRODUCT_DECISION"},
    "COMPLETE": set(),
}

EXIT_CODES = {
    "ERR_USAGE": 2,
    "ERR_NOT_FOUND": 3,
    "ERR_INVALID_TRANSITION": 4,
    "ERR_IDEMPOTENCY_CONFLICT": 5,
    "ERR_BUSY": 6,
    "ERR_STORAGE": 7,
    "ERR_SCHEMA_UNSUPPORTED": 8,
    "ERR_RECOVERY_REQUIRED": 9,
}

SCHEMA_VERSION = 1
DB_NAME = "data.sqlite3"
TITLE_LIMIT_BYTES = 4096


class GoalError(Exception):
    """Expected domain, storage, or CLI error with a stable machine code."""

    def __init__(
        self,
        error_code: str,
        message: str,
        *,
        goal_id: str | None = None,
        operation_key: str | None = None,
        current_state: str | None = None,
        reason: str | None = None,
        extra: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.error_code = error_code
        self.message = message
        self.goal_id = goal_id
        self.operation_key = operation_key
        self.current_state = current_state
        self.reason = reason
        self.extra = extra or {}


class UsageError(GoalError):
    def __init__(self, message: str) -> None:
        super().__init__("ERR_USAGE", message)


class StorageError(GoalError):
    def __init__(self, message: str) -> None:
        super().__init__("ERR_STORAGE", message)


class UnsupportedSchemaError(GoalError):
    def __init__(self, message: str) -> None:
        super().__init__("ERR_SCHEMA_UNSUPPORTED", message)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def request_digest(*parts: str) -> str:
    payload = json.dumps(parts, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def safe_json(value: str | None) -> dict[str, Any]:
    if not value:
        return {}
    try:
        parsed = json.loads(value)
    except json.JSONDecodeError:
        return {}
    return parsed if isinstance(parsed, dict) else {}


def stored_json_object(value: str | None, label: str) -> dict[str, Any]:
    if value is None:
        return {}
    try:
        parsed = json.loads(value)
    except (TypeError, json.JSONDecodeError) as exc:
        raise StorageError(f"stored {label} is invalid") from exc
    if not isinstance(parsed, dict):
        raise StorageError(f"stored {label} is invalid")
    return parsed


def crash_if_requested(point: str) -> None:
    if os.environ.get("LOCAL_GOAL_TEST_CRASH_POINT") == point:
        os._exit(91 if point == "before_commit" else 92)


def default_data_dir() -> Path:
    local_app_data = os.environ.get("LOCALAPPDATA")
    if not local_app_data:
        raise StorageError("LOCALAPPDATA is not set; pass --data-dir explicitly")
    return Path(local_app_data) / "local-goal-tracker"


class Store:
    def __init__(self, data_dir: Path) -> None:
        self.data_dir = Path(data_dir)
        self.db_path = self.data_dir / DB_NAME
        self._conn: sqlite3.Connection | None = None

    def __enter__(self) -> "Store":
        self.open()
        return self

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        self.close()

    @property
    def conn(self) -> sqlite3.Connection:
        if self._conn is None:
            raise StorageError("database is not open")
        return self._conn

    def open(self) -> None:
        try:
            if self.data_dir.exists() and not self.data_dir.is_dir():
                raise StorageError("data directory is a file")
            self.data_dir.mkdir(parents=True, exist_ok=True)
            existed = self.db_path.exists()
            if existed and self.db_path.stat().st_size == 0:
                raise StorageError("existing database file is empty or incomplete")
            self._conn = sqlite3.connect(
                self.db_path,
                timeout=0.2,
                isolation_level=None,
            )
            self._conn.row_factory = sqlite3.Row
            self._conn.execute("PRAGMA foreign_keys=ON")
            self._conn.execute("PRAGMA busy_timeout=200")
            self._conn.execute("PRAGMA synchronous=FULL")
            self._conn.execute("PRAGMA journal_mode=DELETE")
            self._check_or_initialize_schema(existed)
        except GoalError:
            self.close()
            raise
        except PermissionError as exc:
            self.close()
            raise StorageError("database path is not accessible") from exc
        except sqlite3.OperationalError as exc:
            self.close()
            if "locked" in str(exc).lower() or "busy" in str(exc).lower():
                raise GoalError("ERR_BUSY", "database is busy; retry later") from exc
            raise StorageError("database could not be opened") from exc
        except sqlite3.DatabaseError as exc:
            self.close()
            raise StorageError("database is corrupt or unreadable") from exc
        except OSError as exc:
            self.close()
            raise StorageError("database path is not accessible") from exc

    def close(self) -> None:
        if self._conn is not None:
            self._conn.close()
            self._conn = None

    def _check_or_initialize_schema(self, existed: bool) -> None:
        assert self._conn is not None
        try:
            has_meta = self._conn.execute(
                "SELECT 1 FROM sqlite_master WHERE type='table' AND name='schema_meta'"
            ).fetchone()
            if not has_meta:
                if existed:
                    raise StorageError("database schema is missing")
                self._conn.execute("BEGIN IMMEDIATE")
                try:
                    self._conn.executescript(
                        f"""
                        CREATE TABLE schema_meta (
                            version INTEGER NOT NULL,
                            applied_at TEXT NOT NULL
                        );
                        INSERT INTO schema_meta(version, applied_at) VALUES (1, '{utc_now()}');
                        CREATE TABLE goals (
                            goal_id TEXT PRIMARY KEY,
                            create_intent_key TEXT NOT NULL UNIQUE,
                            title TEXT NOT NULL,
                            state TEXT NOT NULL CHECK (state IN ('INTAKE','DISCOVERY','FEASIBILITY','PRODUCT_DECISION','ARCHITECTURE','IMPLEMENTATION','QUALITY','COMPLETE')),
                            created_at TEXT NOT NULL,
                            updated_at TEXT NOT NULL
                        );
                        CREATE TABLE operations (
                            operation_key TEXT PRIMARY KEY,
                            goal_id TEXT,
                            kind TEXT NOT NULL,
                            request_digest TEXT NOT NULL,
                            result TEXT NOT NULL,
                            error_code TEXT,
                            result_json TEXT NOT NULL,
                            created_at TEXT NOT NULL,
                            FOREIGN KEY(goal_id) REFERENCES goals(goal_id)
                        );
                        CREATE TABLE audit_events (
                            event_id INTEGER PRIMARY KEY AUTOINCREMENT,
                            operation_key TEXT NOT NULL,
                            goal_id TEXT,
                            action TEXT NOT NULL,
                            from_state TEXT,
                            to_state TEXT,
                            result TEXT NOT NULL,
                            reason TEXT,
                            occurred_at TEXT NOT NULL,
                            details_json TEXT,
                            FOREIGN KEY(goal_id) REFERENCES goals(goal_id)
                        );
                        CREATE INDEX idx_audit_goal_event ON audit_events(goal_id, event_id);
                        """
                    )
                    self._conn.commit()
                except Exception:
                    self._conn.rollback()
                    raise
            version_row = self._conn.execute("SELECT version FROM schema_meta LIMIT 1").fetchone()
            if version_row is None:
                raise StorageError("schema version is missing")
            try:
                version = int(version_row[0])
            except (TypeError, ValueError) as exc:
                raise StorageError("schema version is malformed") from exc
            if version != SCHEMA_VERSION:
                raise UnsupportedSchemaError(f"unsupported schema version: {version}")
            integrity_row = self._conn.execute("PRAGMA quick_check(1)").fetchone()
            if integrity_row is None or integrity_row[0] != "ok":
                raise StorageError("database integrity check failed")
            required = {"goals", "operations", "audit_events", "schema_meta"}
            actual = {
                row[0]
                for row in self._conn.execute(
                    "SELECT name FROM sqlite_master WHERE type='table'"
                ).fetchall()
            }
            if not required.issubset(actual):
                raise StorageError("database schema is incomplete")
        except sqlite3.OperationalError as exc:
            if "locked" in str(exc).lower() or "busy" in str(exc).lower():
                raise GoalError("ERR_BUSY", "database is busy; retry later") from exc
            raise StorageError("database schema could not be checked") from exc
        except sqlite3.DatabaseError as exc:
            raise StorageError("database is corrupt or unreadable") from exc

    def transaction(self) -> None:
        try:
            self.conn.execute("BEGIN IMMEDIATE")
        except sqlite3.OperationalError as exc:
            if "locked" in str(exc).lower() or "busy" in str(exc).lower():
                raise GoalError("ERR_BUSY", "database is busy; retry later") from exc
            raise StorageError("could not begin database transaction") from exc

    def commit(self) -> None:
        crash_if_requested("before_commit")
        try:
            self.conn.commit()
        except sqlite3.OperationalError as exc:
            self.conn.rollback()
            if "locked" in str(exc).lower() or "busy" in str(exc).lower():
                raise GoalError("ERR_BUSY", "database is busy; retry later") from exc
            raise StorageError("database commit failed") from exc
        crash_if_requested("after_commit")

    def rollback(self) -> None:
        try:
            self.conn.rollback()
        except sqlite3.DatabaseError:
            pass

    def row(self, query: str, args: Iterable[Any] = ()) -> sqlite3.Row | None:
        try:
            return self.conn.execute(query, tuple(args)).fetchone()
        except sqlite3.DatabaseError as exc:
            raise StorageError("database read failed") from exc

    def rows(self, query: str, args: Iterable[Any] = ()) -> list[sqlite3.Row]:
        try:
            return self.conn.execute(query, tuple(args)).fetchall()
        except sqlite3.DatabaseError as exc:
            raise StorageError("database read failed") from exc


def goal_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "goal_id": row["goal_id"],
        "intent_key": row["create_intent_key"],
        "title": row["title"],
        "state": row["state"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def operation_result(row: sqlite3.Row) -> dict[str, Any]:
    result = safe_json(row["result_json"])
    if (
        not result
        or result.get("operation_key") != row["operation_key"]
        or (row["goal_id"] is not None and result.get("goal_id") != row["goal_id"])
        or (row["error_code"] is not None and row["error_code"] not in EXIT_CODES)
    ):
        raise GoalError(
            "ERR_RECOVERY_REQUIRED",
            "stored operation result is incomplete or inconsistent",
            goal_id=row["goal_id"],
            operation_key=row["operation_key"],
            reason="ERR_RECOVERY_REQUIRED",
        )
    return result


class GoalService:
    def __init__(self, store: Store) -> None:
        self.store = store

    def create(self, intent_key: str, title: str) -> dict[str, Any]:
        validate_text(intent_key, "intent key", 512)
        validate_title(title)
        digest = request_digest("create", intent_key, title)
        now = utc_now()
        self.store.transaction()
        try:
            existing = self.store.row(
                "SELECT * FROM operations WHERE operation_key=?", (intent_key,)
            )
            if existing is not None:
                if existing["request_digest"] == digest:
                    result = operation_result(existing)
                    self._audit(
                        intent_key,
                        result.get("goal_id"),
                        "create",
                        None,
                        result.get("state"),
                        "replayed",
                        "IDEMPOTENT_REPLAY",
                        {"outcome": "replayed"},
                    )
                    self.store.commit()
                    result["outcome"] = "replayed"
                    return result
                self._audit(
                    intent_key,
                    existing["goal_id"],
                    "create",
                    None,
                    None,
                    "conflict",
                    "ERR_IDEMPOTENCY_CONFLICT",
                    {"outcome": "conflict"},
                )
                self.store.commit()
                raise GoalError(
                    "ERR_IDEMPOTENCY_CONFLICT",
                    "create intent key was already used with a different request",
                    operation_key=intent_key,
                    reason="ERR_IDEMPOTENCY_CONFLICT",
                )
            goal_id = str(uuid.uuid4())
            result = {
                "ok": True,
                "command": "create",
                "outcome": "created",
                "goal_id": goal_id,
                "state": "INTAKE",
                "operation_key": intent_key,
            }
            self.store.conn.execute(
                "INSERT INTO goals(goal_id, create_intent_key, title, state, created_at, updated_at) VALUES (?,?,?,?,?,?)",
                (goal_id, intent_key, title, "INTAKE", now, now),
            )
            self.store.conn.execute(
                "INSERT INTO operations(operation_key, goal_id, kind, request_digest, result, error_code, result_json, created_at) VALUES (?,?,?,?,?,?,?,?)",
                (intent_key, goal_id, "create", digest, "created", None, json.dumps(result, ensure_ascii=False), now),
            )
            self._audit(intent_key, goal_id, "create", None, "INTAKE", "applied", None, {"outcome": "created"})
            self.store.commit()
            return result
        except GoalError:
            if self.store.conn.in_transaction:
                self.store.rollback()
            raise
        except sqlite3.IntegrityError as exc:
            self.store.rollback()
            raise StorageError("database constraint failed during create") from exc
        except sqlite3.DatabaseError as exc:
            self.store.rollback()
            raise StorageError("database write failed during create") from exc

    def show(self, goal_id: str) -> dict[str, Any]:
        row = self.store.row("SELECT * FROM goals WHERE goal_id=?", (goal_id,))
        if row is None:
            raise GoalError("ERR_NOT_FOUND", "goal was not found", goal_id=goal_id)
        return {"ok": True, "command": "show", "goal": goal_dict(row)}

    def list_goals(self) -> dict[str, Any]:
        rows = self.store.rows("SELECT * FROM goals ORDER BY created_at ASC, goal_id ASC")
        return {"ok": True, "command": "list", "goals": [goal_dict(row) for row in rows]}

    def advance(self, goal_id: str, to_state: str, operation_key: str) -> dict[str, Any]:
        validate_text(goal_id, "goal id", 128)
        validate_text(operation_key, "operation key", 512)
        if to_state not in STATES:
            raise UsageError(f"unknown state: {to_state}")
        digest = request_digest("advance", goal_id, to_state)
        now = utc_now()
        self.store.transaction()
        try:
            existing = self.store.row(
                "SELECT * FROM operations WHERE operation_key=?", (operation_key,)
            )
            if existing is not None:
                if existing["request_digest"] == digest:
                    original = operation_result(existing)
                    self._audit(
                        operation_key,
                        existing["goal_id"],
                        "advance",
                        original.get("from_state"),
                        original.get("to_state"),
                        "replayed",
                        "IDEMPOTENT_REPLAY",
                        {"outcome": "replayed"},
                    )
                    self.store.commit()
                    if existing["error_code"] is not None:
                        raise GoalError(
                            existing["error_code"],
                            "replayed operation previously failed",
                            goal_id=original.get("goal_id"),
                            operation_key=operation_key,
                            current_state=original.get("current_state"),
                            reason=existing["error_code"],
                            extra={"outcome": "replayed"},
                        )
                    original["outcome"] = "replayed"
                    return original
                self._audit(
                    operation_key,
                    existing["goal_id"],
                    "advance",
                    None,
                    None,
                    "conflict",
                    "ERR_IDEMPOTENCY_CONFLICT",
                    {"outcome": "conflict"},
                )
                self.store.commit()
                raise GoalError(
                    "ERR_IDEMPOTENCY_CONFLICT",
                    "operation key was already used with a different request",
                    operation_key=operation_key,
                    reason="ERR_IDEMPOTENCY_CONFLICT",
                )
            goal = self.store.row("SELECT * FROM goals WHERE goal_id=?", (goal_id,))
            if goal is None:
                result = {
                    "ok": False,
                    "command": "advance",
                    "outcome": "rejected",
                    "error_code": "ERR_NOT_FOUND",
                    "goal_id": goal_id,
                    "operation_key": operation_key,
                }
                self.store.conn.execute(
                    "INSERT INTO operations(operation_key, goal_id, kind, request_digest, result, error_code, result_json, created_at) VALUES (?,?,?,?,?,?,?,?)",
                    (operation_key, None, "advance", digest, "rejected", "ERR_NOT_FOUND", json.dumps(result), now),
                )
                self._audit(operation_key, None, "advance", None, None, "rejected", "ERR_NOT_FOUND", {})
                self.store.commit()
                raise GoalError(
                    "ERR_NOT_FOUND",
                    "goal was not found",
                    goal_id=goal_id,
                    operation_key=operation_key,
                    reason="ERR_NOT_FOUND",
                )
            current = goal["state"]
            if to_state not in ALLOWED_TRANSITIONS.get(current, set()):
                result = {
                    "ok": False,
                    "command": "advance",
                    "outcome": "rejected",
                    "error_code": "ERR_INVALID_TRANSITION",
                    "goal_id": goal_id,
                    "current_state": current,
                    "requested_state": to_state,
                    "operation_key": operation_key,
                }
                self.store.conn.execute(
                    "INSERT INTO operations(operation_key, goal_id, kind, request_digest, result, error_code, result_json, created_at) VALUES (?,?,?,?,?,?,?,?)",
                    (operation_key, goal_id, "advance", digest, "rejected", "ERR_INVALID_TRANSITION", json.dumps(result), now),
                )
                self._audit(operation_key, goal_id, "advance", current, to_state, "rejected", "ERR_INVALID_TRANSITION", {})
                self.store.commit()
                raise GoalError(
                    "ERR_INVALID_TRANSITION",
                    f"transition {current} -> {to_state} is not allowed",
                    goal_id=goal_id,
                    operation_key=operation_key,
                    current_state=current,
                    reason="ERR_INVALID_TRANSITION",
                )
            result = {
                "ok": True,
                "command": "advance",
                "outcome": "applied",
                "from_state": current,
                "to_state": to_state,
                "goal_id": goal_id,
                "operation_key": operation_key,
            }
            self.store.conn.execute(
                "UPDATE goals SET state=?, updated_at=? WHERE goal_id=?",
                (to_state, now, goal_id),
            )
            self.store.conn.execute(
                "INSERT INTO operations(operation_key, goal_id, kind, request_digest, result, error_code, result_json, created_at) VALUES (?,?,?,?,?,?,?,?)",
                (operation_key, goal_id, "advance", digest, "applied", None, json.dumps(result), now),
            )
            self._audit(operation_key, goal_id, "advance", current, to_state, "applied", None, {})
            self.store.commit()
            return result
        except GoalError:
            if self.store.conn.in_transaction:
                self.store.rollback()
            raise
        except sqlite3.IntegrityError as exc:
            self.store.rollback()
            raise StorageError("database constraint failed during advance") from exc
        except sqlite3.DatabaseError as exc:
            self.store.rollback()
            raise StorageError("database write failed during advance") from exc

    def history(self, goal_id: str) -> dict[str, Any]:
        if self.store.row("SELECT goal_id FROM goals WHERE goal_id=?", (goal_id,)) is None:
            raise GoalError("ERR_NOT_FOUND", "goal was not found", goal_id=goal_id)
        rows = self.store.rows(
            "SELECT * FROM audit_events WHERE goal_id=? ORDER BY event_id ASC", (goal_id,)
        )
        events = []
        for row in rows:
            event = {
                "event_id": row["event_id"],
                "operation_key": row["operation_key"],
                "goal_id": row["goal_id"],
                "action": row["action"],
                "from_state": row["from_state"],
                "to_state": row["to_state"],
                "result": row["result"],
                "reason": row["reason"],
                "occurred_at": row["occurred_at"],
            }
            if row["details_json"]:
                event["details"] = stored_json_object(row["details_json"], "audit event details")
            events.append(event)
        return {"ok": True, "command": "history", "goal_id": goal_id, "events": events}

    def _audit(
        self,
        operation_key: str,
        goal_id: str | None,
        action: str,
        from_state: str | None,
        to_state: str | None,
        result: str,
        reason: str | None,
        details: dict[str, Any],
    ) -> None:
        self.store.conn.execute(
            "INSERT INTO audit_events(operation_key, goal_id, action, from_state, to_state, result, reason, occurred_at, details_json) VALUES (?,?,?,?,?,?,?,?,?)",
            (
                operation_key,
                goal_id,
                action,
                from_state,
                to_state,
                result,
                reason,
                utc_now(),
                json.dumps(details, ensure_ascii=False, separators=(",", ":")),
            ),
        )


def validate_text(value: str, label: str, max_bytes: int) -> None:
    if not value or not value.strip():
        raise UsageError(f"{label} must not be empty")
    if len(value.encode("utf-8")) > max_bytes:
        raise UsageError(f"{label} exceeds {max_bytes} UTF-8 bytes")


def validate_title(title: str) -> None:
    validate_text(title, "title", TITLE_LIMIT_BYTES)


class CLIParser(argparse.ArgumentParser):
    def error(self, message: str) -> None:
        raise UsageError(message)


def build_parser() -> argparse.ArgumentParser:
    parser = CLIParser(prog="local-goal", description="Local goal tracker")
    parser.add_argument("--data-dir", type=Path, help="isolated data directory")
    sub = parser.add_subparsers(dest="command", required=True)

    create = sub.add_parser("create")
    create.add_argument("--intent-key", required=True)
    create.add_argument("--title", required=True)

    show = sub.add_parser("show")
    show.add_argument("--goal-id", required=True)

    sub.add_parser("list")

    advance = sub.add_parser("advance")
    advance.add_argument("--goal-id", required=True)
    advance.add_argument("--to", dest="to_state", required=True)
    advance.add_argument("--operation-key", required=True)

    history = sub.add_parser("history")
    history.add_argument("--goal-id", required=True)
    return parser


def error_payload(error: GoalError, command: str | None) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "ok": False,
        "error_code": error.error_code,
        "message": error.message,
        "command": command,
    }
    for key, value in (
        ("goal_id", error.goal_id),
        ("operation_key", error.operation_key),
        ("current_state", error.current_state),
        ("reason", error.reason),
    ):
        if value is not None:
            payload[key] = value
    payload.update(error.extra)
    return payload


def dispatch(args: argparse.Namespace) -> dict[str, Any]:
    data_dir = args.data_dir if args.data_dir is not None else default_data_dir()
    with Store(data_dir) as store:
        service = GoalService(store)
        if args.command == "create":
            return service.create(args.intent_key, args.title)
        if args.command == "show":
            return service.show(args.goal_id)
        if args.command == "list":
            return service.list_goals()
        if args.command == "advance":
            return service.advance(args.goal_id, args.to_state, args.operation_key)
        if args.command == "history":
            return service.history(args.goal_id)
    raise UsageError("unknown command")


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8")
    parser = build_parser()
    command: str | None = None
    try:
        args = parser.parse_args(argv)
        command = args.command
        result = dispatch(args)
        print(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
        return 0
    except GoalError as exc:
        print(json.dumps(error_payload(exc, command), ensure_ascii=False, separators=(",", ":")), file=sys.stderr)
        return EXIT_CODES.get(exc.error_code, 7)
    except (OSError, sqlite3.DatabaseError) as exc:
        error = StorageError("unexpected storage failure")
        print(json.dumps(error_payload(error, command), ensure_ascii=False, separators=(",", ":")), file=sys.stderr)
        return EXIT_CODES["ERR_STORAGE"]


if __name__ == "__main__":
    raise SystemExit(main())
