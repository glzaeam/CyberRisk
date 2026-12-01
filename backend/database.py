"""Database layer: MySQL (default) or SQLite, chosen with DB_ENGINE in .env.

All queries in main.py are written once with `?` placeholders; the wrapper
below converts them for MySQL. Every request gets its own connection.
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
    assigned_to TEXT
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
        CONSTRAINT ck_mit_s CHECK (status IN ('planned','in_progress','done')),
        CONSTRAINT ck_mit_e CHECK (effort BETWEEN 1 AND 5),
        CONSTRAINT ck_mit_r CHECK (risk_reduction BETWEEN 0 AND 100),
        CONSTRAINT ck_mit_g CHECK (controls_gain BETWEEN 1 AND 5),
        CONSTRAINT fk_mit_risk FOREIGN KEY (risk_id) REFERENCES risks(id) ON DELETE CASCADE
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


def init_db() -> None:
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
        conn.close()
        return
    conn = sqlite3.connect(DB_PATH)
    conn.executescript(SQLITE_SCHEMA)
    conn.commit()
    conn.close()


def set_setting(conn, key: str, value: str) -> None:
    """Insert or update one row of the settings table (works on both engines)."""
    cur = conn.execute("UPDATE settings SET setting_value=? WHERE setting_key=?", (value, key))
    if cur.rowcount == 0:
        conn.execute("INSERT INTO settings(setting_key,setting_value) VALUES (?,?)", (key, value))
