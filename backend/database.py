"""Database layer: MySQL (default), PostgreSQL (Supabase) or SQLite, chosen with DB_ENGINE in .env.

All queries in main.py are written once with `?` placeholders; the wrappers
below convert them for MySQL / PostgreSQL. Every request gets its own connection.
"""
import os
import sqlite3

ENGINE = os.getenv("DB_ENGINE", "mysql").lower()

# SQLite settings
DB_PATH = os.getenv("DB_PATH", "cyberrisk.db")

# MySQL settings
MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "cyberrisk")

# PostgreSQL settings (Supabase). Either one DATABASE_URL, or the separate PG_* values.
DATABASE_URL = os.getenv("DATABASE_URL", "")
PG_HOST = os.getenv("PG_HOST", "localhost")
PG_PORT = int(os.getenv("PG_PORT", "5432"))
PG_USER = os.getenv("PG_USER", "postgres")
PG_PASSWORD = os.getenv("PG_PASSWORD", "")
PG_DATABASE = os.getenv("PG_DATABASE", "postgres")
PG_SSLMODE = os.getenv("PG_SSLMODE", "prefer")
PG_SCHEMA = os.getenv("PG_SCHEMA", "")  # only used by test_api.py

# ---------------------------------------------------------------- schemas
SQLITE_SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'analyst' CHECK (role IN ('admin','analyst')),
    active INTEGER NOT NULL DEFAULT 1,
    failed_logins INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS risks (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    asset TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Other',
    source_url TEXT,
    likelihood INTEGER NOT NULL CHECK (likelihood BETWEEN 1 AND 5),
    impact INTEGER NOT NULL CHECK (impact BETWEEN 1 AND 5),
    asset_value INTEGER NOT NULL CHECK (asset_value BETWEEN 1 AND 5),
    control_strength INTEGER NOT NULL CHECK (control_strength BETWEEN 1 AND 5),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','closed')),
    owner_id INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT NOT NULL,
    accepted INTEGER NOT NULL DEFAULT 0,
    acceptance_reason TEXT,
    accepted_by TEXT,
    accepted_at TEXT
);
CREATE TABLE IF NOT EXISTS mitigations (
    id TEXT PRIMARY KEY,
    risk_id TEXT NOT NULL REFERENCES risks(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','in_progress','done')),
    due_date TEXT,
    effort INTEGER NOT NULL DEFAULT 2 CHECK (effort BETWEEN 1 AND 5),
    risk_reduction INTEGER NOT NULL DEFAULT 50 CHECK (risk_reduction BETWEEN 0 AND 100),
    controls_gain INTEGER NOT NULL DEFAULT 1 CHECK (controls_gain BETWEEN 1 AND 5),
    assigned_to TEXT,
    approval TEXT NOT NULL DEFAULT 'suggested' CHECK (approval IN ('suggested','pending','approved','rejected')),
    submitted_by TEXT,
    submitted_at TEXT,
    reviewed_by TEXT,
    reviewed_at TEXT,
    review_note TEXT
);
CREATE TABLE IF NOT EXISTS scans (
    id TEXT PRIMARY KEY,
    url TEXT NOT NULL,
    host TEXT NOT NULL,
    importance INTEGER NOT NULL DEFAULT 3,
    user_id INTEGER,
    username TEXT,
    created_at TEXT NOT NULL,
    duration_ms INTEGER,
    passed TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS scan_findings (
    id TEXT PRIMARY KEY,
    scan_id TEXT NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
    priority INTEGER NOT NULL DEFAULT 1,
    name TEXT NOT NULL,
    attack_type TEXT NOT NULL DEFAULT 'Other',
    severity TEXT NOT NULL CHECK (severity IN ('low','medium','high','critical')),
    evidence TEXT NOT NULL DEFAULT '',
    fixes TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','pending','approved','rejected')),
    submitted_by TEXT,
    submitted_at TEXT,
    reviewed_by TEXT,
    reviewed_at TEXT,
    review_note TEXT,
    risk_id TEXT
);
CREATE TABLE IF NOT EXISTS audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    target TEXT NOT NULL,
    user_id INTEGER,
    username TEXT,
    timestamp TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
    setting_key TEXT PRIMARY KEY,
    setting_value TEXT NOT NULL
);
"""

MYSQL_TABLES = [
    """CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(190) NOT NULL UNIQUE,
        name VARCHAR(150) NOT NULL,
        email VARCHAR(190) UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(10) NOT NULL DEFAULT 'analyst',
        active TINYINT NOT NULL DEFAULT 1,
        failed_logins INT NOT NULL DEFAULT 0,
        locked_until VARCHAR(40) NULL,
        created_at VARCHAR(40) NOT NULL,
        CONSTRAINT ck_users_role CHECK (role IN ('admin','analyst'))
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
    """CREATE TABLE IF NOT EXISTS risks (
        id VARCHAR(20) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        asset VARCHAR(255) NOT NULL DEFAULT '',
        category VARCHAR(100) NOT NULL DEFAULT 'Other',
        source_url TEXT NULL,
        likelihood INT NOT NULL,
        impact INT NOT NULL,
        asset_value INT NOT NULL,
        control_strength INT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'open',
        owner_id INT NOT NULL,
        created_at VARCHAR(40) NOT NULL,
        accepted TINYINT NOT NULL DEFAULT 0,
        acceptance_reason TEXT NULL,
        accepted_by VARCHAR(100) NULL,
        accepted_at VARCHAR(40) NULL,
        CONSTRAINT ck_risk_l CHECK (likelihood BETWEEN 1 AND 5),
        CONSTRAINT ck_risk_i CHECK (impact BETWEEN 1 AND 5),
        CONSTRAINT ck_risk_a CHECK (asset_value BETWEEN 1 AND 5),
        CONSTRAINT ck_risk_c CHECK (control_strength BETWEEN 1 AND 5),
        CONSTRAINT ck_risk_s CHECK (status IN ('open','in_progress','closed')),
        CONSTRAINT fk_risk_owner FOREIGN KEY (owner_id) REFERENCES users(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
    """CREATE TABLE IF NOT EXISTS mitigations (
        id VARCHAR(20) PRIMARY KEY,
        risk_id VARCHAR(20) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'planned',
        due_date VARCHAR(20) NULL,
        effort INT NOT NULL DEFAULT 2,
        risk_reduction INT NOT NULL DEFAULT 50,
        controls_gain INT NOT NULL DEFAULT 1,
        assigned_to VARCHAR(50) NULL,
        approval VARCHAR(12) NOT NULL DEFAULT 'suggested',
        submitted_by VARCHAR(100) NULL,
        submitted_at VARCHAR(40) NULL,
        reviewed_by VARCHAR(100) NULL,
        reviewed_at VARCHAR(40) NULL,
        review_note TEXT NULL,
        CONSTRAINT ck_mit_ap CHECK (approval IN ('suggested','pending','approved','rejected')),
        CONSTRAINT ck_mit_s CHECK (status IN ('planned','in_progress','done')),
        CONSTRAINT ck_mit_e CHECK (effort BETWEEN 1 AND 5),
        CONSTRAINT ck_mit_r CHECK (risk_reduction BETWEEN 0 AND 100),
        CONSTRAINT ck_mit_g CHECK (controls_gain BETWEEN 1 AND 5),
        CONSTRAINT fk_mit_risk FOREIGN KEY (risk_id) REFERENCES risks(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
    """CREATE TABLE IF NOT EXISTS scans (
        id VARCHAR(20) PRIMARY KEY,
        url TEXT NOT NULL,
        host VARCHAR(255) NOT NULL,
        importance INT NOT NULL DEFAULT 3,
        user_id INT NULL,
        username VARCHAR(100) NULL,
        created_at VARCHAR(40) NOT NULL,
        duration_ms INT NULL,
        passed TEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
    """CREATE TABLE IF NOT EXISTS scan_findings (
        id VARCHAR(20) PRIMARY KEY,
        scan_id VARCHAR(20) NOT NULL,
        priority INT NOT NULL DEFAULT 1,
        name VARCHAR(255) NOT NULL,
        attack_type VARCHAR(100) NOT NULL DEFAULT 'Other',
        severity VARCHAR(10) NOT NULL,
        evidence TEXT NOT NULL,
        fixes TEXT NOT NULL,
        status VARCHAR(12) NOT NULL DEFAULT 'new',
        submitted_by VARCHAR(100) NULL,
        submitted_at VARCHAR(40) NULL,
        reviewed_by VARCHAR(100) NULL,
        reviewed_at VARCHAR(40) NULL,
        review_note TEXT NULL,
        risk_id VARCHAR(20) NULL,
        CONSTRAINT ck_sf_sev CHECK (severity IN ('low','medium','high','critical')),
        CONSTRAINT ck_sf_st CHECK (status IN ('new','pending','approved','rejected')),
        CONSTRAINT fk_sf_scan FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
    """CREATE TABLE IF NOT EXISTS audit (
        id INT AUTO_INCREMENT PRIMARY KEY,
        action VARCHAR(60) NOT NULL,
        target VARCHAR(500) NOT NULL,
        user_id INT NULL,
        username VARCHAR(100) NULL,
        `timestamp` VARCHAR(40) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
    """CREATE TABLE IF NOT EXISTS settings (
        setting_key VARCHAR(50) PRIMARY KEY,
        setting_value VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4""",
]



PG_TABLES = [
    """CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(190) NOT NULL UNIQUE,
        name VARCHAR(150) NOT NULL,
        email VARCHAR(190) UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(10) NOT NULL DEFAULT 'analyst',
        active SMALLINT NOT NULL DEFAULT 1,
        failed_logins INT NOT NULL DEFAULT 0,
        locked_until VARCHAR(40) NULL,
        created_at VARCHAR(40) NOT NULL,
        CONSTRAINT ck_users_role CHECK (role IN ('admin','analyst'))
    )""",
    """CREATE TABLE IF NOT EXISTS risks (
        id VARCHAR(20) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        asset VARCHAR(255) NOT NULL DEFAULT '',
        category VARCHAR(100) NOT NULL DEFAULT 'Other',
        source_url TEXT NULL,
        likelihood INT NOT NULL,
        impact INT NOT NULL,
        asset_value INT NOT NULL,
        control_strength INT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'open',
        owner_id INT NOT NULL,
        created_at VARCHAR(40) NOT NULL,
        accepted SMALLINT NOT NULL DEFAULT 0,
        acceptance_reason TEXT NULL,
        accepted_by VARCHAR(100) NULL,
        accepted_at VARCHAR(40) NULL,
        CONSTRAINT ck_risk_l CHECK (likelihood BETWEEN 1 AND 5),
        CONSTRAINT ck_risk_i CHECK (impact BETWEEN 1 AND 5),
        CONSTRAINT ck_risk_a CHECK (asset_value BETWEEN 1 AND 5),
        CONSTRAINT ck_risk_c CHECK (control_strength BETWEEN 1 AND 5),
        CONSTRAINT ck_risk_s CHECK (status IN ('open','in_progress','closed')),
        CONSTRAINT fk_risk_owner FOREIGN KEY (owner_id) REFERENCES users(id)
    )""",
    """CREATE TABLE IF NOT EXISTS mitigations (
        id VARCHAR(20) PRIMARY KEY,
        risk_id VARCHAR(20) NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'planned',
        due_date VARCHAR(20) NULL,
        effort INT NOT NULL DEFAULT 2,
        risk_reduction INT NOT NULL DEFAULT 50,
        controls_gain INT NOT NULL DEFAULT 1,
        assigned_to VARCHAR(50) NULL,
        approval VARCHAR(12) NOT NULL DEFAULT 'suggested',
        submitted_by VARCHAR(100) NULL,
        submitted_at VARCHAR(40) NULL,
        reviewed_by VARCHAR(100) NULL,
        reviewed_at VARCHAR(40) NULL,
        review_note TEXT NULL,
        CONSTRAINT ck_mit_ap CHECK (approval IN ('suggested','pending','approved','rejected')),
        CONSTRAINT ck_mit_s CHECK (status IN ('planned','in_progress','done')),
        CONSTRAINT ck_mit_e CHECK (effort BETWEEN 1 AND 5),
        CONSTRAINT ck_mit_r CHECK (risk_reduction BETWEEN 0 AND 100),
        CONSTRAINT ck_mit_g CHECK (controls_gain BETWEEN 1 AND 5),
        CONSTRAINT fk_mit_risk FOREIGN KEY (risk_id) REFERENCES risks(id) ON DELETE CASCADE
    )""",
    """CREATE TABLE IF NOT EXISTS scans (
        id VARCHAR(20) PRIMARY KEY,
        url TEXT NOT NULL,
        host VARCHAR(255) NOT NULL,
        importance INT NOT NULL DEFAULT 3,
        user_id INT NULL,
        username VARCHAR(100) NULL,
        created_at VARCHAR(40) NOT NULL,
        duration_ms INT NULL,
        passed TEXT NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS scan_findings (
        id VARCHAR(20) PRIMARY KEY,
        scan_id VARCHAR(20) NOT NULL,
        priority INT NOT NULL DEFAULT 1,
        name VARCHAR(255) NOT NULL,
        attack_type VARCHAR(100) NOT NULL DEFAULT 'Other',
        severity VARCHAR(10) NOT NULL,
        evidence TEXT NOT NULL,
        fixes TEXT NOT NULL,
        status VARCHAR(12) NOT NULL DEFAULT 'new',
        submitted_by VARCHAR(100) NULL,
        submitted_at VARCHAR(40) NULL,
        reviewed_by VARCHAR(100) NULL,
        reviewed_at VARCHAR(40) NULL,
        review_note TEXT NULL,
        risk_id VARCHAR(20) NULL,
        CONSTRAINT ck_sf_sev CHECK (severity IN ('low','medium','high','critical')),
        CONSTRAINT ck_sf_st CHECK (status IN ('new','pending','approved','rejected')),
        CONSTRAINT fk_sf_scan FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE CASCADE
    )""",
    """CREATE TABLE IF NOT EXISTS audit (
        id SERIAL PRIMARY KEY,
        action VARCHAR(60) NOT NULL,
        target VARCHAR(500) NOT NULL,
        user_id INT NULL,
        username VARCHAR(100) NULL,
        "timestamp" VARCHAR(40) NOT NULL
    )""",
    """CREATE TABLE IF NOT EXISTS settings (
        setting_key VARCHAR(50) PRIMARY KEY,
        setting_value VARCHAR(255) NOT NULL
    )""",
]


# ---------------------------------------------------------------- PostgreSQL wrapper
class _PgResult:
    """Cursor result with a lastrowid, like sqlite3 / pymysql give."""

    def __init__(self, cur, lastrowid=None):
        self._cur = cur
        self.lastrowid = lastrowid
        self.rowcount = cur.rowcount

    def fetchone(self):
        return self._cur.fetchone()

    def fetchall(self):
        return self._cur.fetchall()


class _PgConn:
    def __init__(self, raw):
        self._raw = raw

    def execute(self, sql, params=()):
        params = tuple(int(p) if isinstance(p, bool) else p for p in params)
        text = sql.replace("%", "%%").replace("?", "%s")
        wants_id = text.lstrip().upper().startswith("INSERT INTO USERS")
        if wants_id:
            text += " RETURNING id"
        cur = self._raw.cursor()
        cur.execute(text, params)
        if wants_id:
            return _PgResult(cur, cur.fetchone()["id"])
        return cur

    def commit(self):
        self._raw.commit()

    def rollback(self):
        self._raw.rollback()

    def close(self):
        self._raw.close()


def _pg_raw():
    import psycopg
    from psycopg.rows import dict_row

    # prepare_threshold=None keeps it working through Supabase's transaction pooler
    common = dict(row_factory=dict_row, prepare_threshold=None, connect_timeout=10)
    if DATABASE_URL:
        raw = psycopg.connect(DATABASE_URL, **common)
    else:
        raw = psycopg.connect(host=PG_HOST, port=PG_PORT, user=PG_USER, password=PG_PASSWORD,
                              dbname=PG_DATABASE, sslmode=PG_SSLMODE, **common)
    if PG_SCHEMA:
        raw.execute(f'SET search_path TO "{PG_SCHEMA}"')
    return raw


# ---------------------------------------------------------------- MySQL wrapper
class _MySQLConn:
    """Gives a pymysql connection the same small API we use with sqlite3."""

    def __init__(self, raw):
        self._raw = raw

    def execute(self, sql, params=()):
        cur = self._raw.cursor()
        cur.execute(sql.replace("?", "%s"), tuple(params))
        return cur

    def commit(self):
        self._raw.commit()

    def rollback(self):
        self._raw.rollback()

    def close(self):
        self._raw.close()


def _mysql_raw(with_database=True):
    import pymysql
    from pymysql.constants import CLIENT

    kwargs = dict(
        host=MYSQL_HOST, port=MYSQL_PORT, user=MYSQL_USER, password=MYSQL_PASSWORD,
        charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor,
        client_flag=CLIENT.FOUND_ROWS,  # rowcount = rows matched, not rows changed
        connect_timeout=10,
    )
    if with_database:
        kwargs["database"] = MYSQL_DATABASE
    return pymysql.connect(**kwargs)


def connect():
    if ENGINE == "mysql":
        return _MySQLConn(_mysql_raw())
    if ENGINE in ("postgres", "postgresql", "supabase"):
        return _PgConn(_pg_raw())
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)  # one connection per request
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def db():
    """FastAPI dependency: one connection per request."""
    conn = connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


# Columns added by the approval workflow. Older databases get them automatically at start-up.
MIT_NEW_COLUMNS = [
    ("approval", "VARCHAR(12) NOT NULL DEFAULT 'suggested'"),
    ("submitted_by", "VARCHAR(100)"),
    ("submitted_at", "VARCHAR(40)"),
    ("reviewed_by", "VARCHAR(100)"),
    ("reviewed_at", "VARCHAR(40)"),
    ("review_note", "TEXT"),
]


def _column_names(conn, table: str):
    if ENGINE == "mysql":
        return {r["Field"] for r in conn.execute(f"SHOW COLUMNS FROM {table}").fetchall()}
    if ENGINE in ("postgres", "postgresql", "supabase"):
        rows = conn.execute(
            "SELECT column_name FROM information_schema.columns WHERE table_name=? AND table_schema=current_schema()",
            (table,),
        ).fetchall()
        return {r["column_name"] for r in rows}
    return {r["name"] for r in conn.execute(f"PRAGMA table_info({table})").fetchall()}


def upgrade_schema(conn) -> None:
    have = _column_names(conn, "mitigations")
    for col, ddl in MIT_NEW_COLUMNS:
        if col not in have:
            conn.execute(f"ALTER TABLE mitigations ADD COLUMN {col} {ddl}")
            if col == "approval":
                # fixes that were already running or finished before this feature count as approved
                conn.execute("UPDATE mitigations SET approval='approved' WHERE status IN ('in_progress','done')")
    conn.commit()


def init_db() -> None:
    if ENGINE in ("postgres", "postgresql", "supabase"):
        try:
            conn = connect()
        except Exception as e:
            raise RuntimeError(
                "Cannot connect to PostgreSQL. Check DATABASE_URL (or PG_HOST / PG_USER / PG_PASSWORD) "
                f"in .env, and that your Supabase project is running. ({e})"
            ) from e
        for stmt in PG_TABLES:
            conn.execute(stmt)
        conn.commit()
        upgrade_schema(conn)
        conn.close()
        return
    if ENGINE == "mysql":
        try:
            raw = _mysql_raw(with_database=False)
        except Exception as e:  # clear message instead of a long traceback
            raise RuntimeError(
                f"Cannot connect to MySQL at {MYSQL_HOST}:{MYSQL_PORT} as '{MYSQL_USER}'. "
                f"Is MySQL running, and are MYSQL_USER / MYSQL_PASSWORD in .env correct? ({e})"
            ) from e
        with raw.cursor() as cur:
            cur.execute(
                f"CREATE DATABASE IF NOT EXISTS `{MYSQL_DATABASE}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
        raw.close()
        conn = connect()
        for stmt in MYSQL_TABLES:
            conn.execute(stmt)
        conn.commit()
        upgrade_schema(conn)
        conn.close()
        return
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.executescript(SQLITE_SCHEMA)
    conn.commit()
    upgrade_schema(conn)
    conn.close()


def set_setting(conn, key: str, value: str) -> None:
    """Insert or update one row of the settings table (works on both engines)."""
    cur = conn.execute("UPDATE settings SET setting_value=? WHERE setting_key=?", (value, key))
    if cur.rowcount == 0:
        conn.execute("INSERT INTO settings(setting_key,setting_value) VALUES (?,?)", (key, value))
