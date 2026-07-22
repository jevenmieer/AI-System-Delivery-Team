"""Create explicit schema/corruption fixtures for independent quality probes."""

from __future__ import annotations

import argparse
import sqlite3
from pathlib import Path


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("database", type=Path)
    parser.add_argument("mode", choices=("unsupported-schema", "corrupt"))
    args = parser.parse_args()
    if args.mode == "corrupt":
        args.database.write_bytes(b"not-a-sqlite-database")
        return 0
    conn = sqlite3.connect(args.database)
    try:
        conn.execute("UPDATE schema_meta SET version=99")
        conn.commit()
    finally:
        conn.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
