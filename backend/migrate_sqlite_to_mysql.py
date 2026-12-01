"""Copy the data from the old SQLite file (cyberrisk.db) into MySQL.

Run once, with the backend stopped and MySQL running:
    python migrate_sqlite_to_mysql.py            (uses cyberrisk.db)
    python migrate_sqlite_to_mysql.py path\\to\\other.db
Existing MySQL rows are left alone, so it is safe to run again.
"""
import os
import sqlite3
import sys

from dotenv import load_dotenv

load_dotenv()
os.environ["DB_ENGINE"] = "mysql"

import database  # noqa: E402

src_path = sys.argv[1] if len(sys.argv) > 1 else os.getenv("DB_PATH", "cyberrisk.db")
if not os.path.exists(src_path):
    sys.exit(f"SQLite file not found: {src_path}")

src = sqlite3.connect(src_path)
src.row_factory = sqlite3.Row
database.init_db()
dst = database.connect()


def cols(table):
    return [r[1] for r in src.execute(f"PRAGMA table_info({table})")]


def copy(table, key, rename=None):
    rename = rename or {}
    names = cols(table)
    if not names:
        print(f"{table}: not in the SQLite file, skipped")
        return
    out_names = [rename.get(n, n) for n in names]
    out_key = rename.get(key, key)
    added = 0
    for row in src.execute(f"SELECT * FROM {table}"):
        exists = dst.execute(f"SELECT 1 FROM {table} WHERE {out_key}=?", (row[key],)).fetchone()
        if exists:
            continue
        q = ",".join(f"`{n}`" for n in out_names)
        dst.execute(f"INSERT INTO {table}({q}) VALUES ({','.join('?' * len(names))})", tuple(row))
        added += 1
    dst.commit()
    print(f"{table}: {added} row(s) copied")


copy("users", "id")
copy("risks", "id")
copy("mitigations", "id")
copy("audit", "id")
# older files called these columns key / value
if "key" in cols("settings"):
    copy("settings", "key", {"key": "setting_key", "value": "setting_value"})
else:
    copy("settings", "setting_key")
dst.close()
print("Done. Start the backend and log in as before.")
