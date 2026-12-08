"""Copy your data into PostgreSQL / Supabase.

By default it copies from your local MySQL (the XAMPP database 'cyberrisk', using the
MYSQL_* values in .env). To copy from the old SQLite file instead, give its path.

Run once, with the backend stopped:
    python migrate_to_postgres.py                    (from MySQL)
    python migrate_to_postgres.py cyberrisk.db       (from SQLite)

The target is set by DATABASE_URL (or PG_*) in .env. Rows that already exist in
PostgreSQL are left alone, so it is safe to run again.
"""
import os
import sqlite3
import sys

from dotenv import load_dotenv

load_dotenv()
os.environ["DB_ENGINE"] = "postgres"

import database  # noqa: E402

TABLES = [("users", "id"), ("risks", "id"), ("mitigations", "id"), ("scans", "id"), ("scan_findings", "id"), ("audit", "id"), ("settings", "setting_key")]
RENAME = {"key": "setting_key", "value": "setting_value"}  # very old SQLite files

if len(sys.argv) > 1:
    path = sys.argv[1]
    if not os.path.exists(path):
        sys.exit(f"SQLite file not found: {path}")
    _src = sqlite3.connect(path)
    print(f"Source: SQLite file {path}")

    def read(table):
        cur = _src.execute(f"SELECT * FROM {table}")
        return [d[0] for d in cur.description], cur.fetchall()
else:
    import pymysql
    try:
        _src = pymysql.connect(
            host=os.getenv("MYSQL_HOST", "localhost"), port=int(os.getenv("MYSQL_PORT", "3306")),
            user=os.getenv("MYSQL_USER", "root"), password=os.getenv("MYSQL_PASSWORD", ""),
            database=os.getenv("MYSQL_DATABASE", "cyberrisk"), charset="utf8mb4", connect_timeout=10)
    except Exception as e:
        sys.exit(f"Cannot read the MySQL source. Is XAMPP MySQL running? ({e})")
    print("Source: local MySQL database")

    def read(table):
        cur = _src.cursor()
        cur.execute(f"SELECT * FROM {table}")
        return [d[0] for d in cur.description], list(cur.fetchall())

database.init_db()
dst = database.connect()

for table, key in TABLES:
    try:
        names, rows = read(table)
    except Exception:
        print(f"{table}: not in the source, skipped")
        continue
    out = [RENAME.get(n, n) for n in names]
    out_key = RENAME.get(key, key)
    ki = out.index(out_key)
    cols = ",".join(f'"{n}"' for n in out)
    marks = ",".join("?" * len(out))
    added = 0
    for row in rows:
        if dst.execute(f"SELECT 1 FROM {table} WHERE {out_key}=?", (row[ki],)).fetchone():
            continue
        dst.execute(f"INSERT INTO {table}({cols}) VALUES ({marks})", tuple(row))
        added += 1
    dst.commit()
    print(f"{table}: {added} row(s) copied")

# We inserted explicit ids, so move the auto-number counters past them.
for table in ("users", "audit"):
    dst.execute(f"SELECT setval(pg_get_serial_sequence('{table}','id'), COALESCE((SELECT MAX(id) FROM {table}),0)+1, false)")
dst.commit()
dst.close()
print("Done. Set DB_ENGINE=postgres in .env, start the backend and log in as before.")
