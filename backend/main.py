import os
import re
import sqlite3
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from dotenv import load_dotenv

load_dotenv()

from fastapi import Depends, FastAPI, Header, HTTPException  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402

import scanner  # noqa: E402
import security  # noqa: E402
from database import db, init_db  # noqa: E402

app = FastAPI(title="CyberRisk API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def strip_api_prefix(request, call_next):
    path = request.scope["path"]
    if path == "/api" or path.startswith("/api/"):
        request.scope["path"] = path[4:] or "/"
    return await call_next(request)

MAX_FAILS, LOCK_MIN = 5, 15
DUE_DAYS = {"critical": 7, "high": 14, "medium": 30, "low": 60}
LL_IMP = {"critical": (5, 5), "high": (4, 4), "medium": (3, 3), "low": (2, 2)}


# ---------- helpers ----------
def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def severity_for(score: int) -> str:
    return "low" if score <= 4 else "medium" if score <= 9 else "high" if score <= 16 else "critical"


def scores(likelihood, impact, base_control, gain):
    inherent = likelihood * impact
    control = min(5, base_control + gain)
    residual = max(1, round(inherent * (1 - (control - 1) / 8)))
    return inherent, residual


def next_id(conn, table, prefix) -> str:
    rows = conn.execute(f"SELECT id FROM {table}").fetchall()
    nums = [int(r["id"].split("-")[1]) for r in rows if re.match(rf"^{prefix}-\d+$", r["id"])]
    return f"{prefix}-{(max(nums) + 1) if nums else 1:03d}"


def log(conn, user, action, target):
    conn.execute(
        "INSERT INTO audit(action,target,user_id,username,timestamp) VALUES (?,?,?,?,?)",
        (action, target, user["id"] if user else None, user["username"] if user else "system", now()),
    )


def user_out(r):
    return {
        "id": str(r["id"]), "username": r["username"], "password": "", "name": r["name"], "email": r["email"] or "",
        "role": r["role"], "active": bool(r["active"]), "createdAt": r["created_at"],
    }


def mit_out(m):
    return {
        "id": m["id"], "riskId": m["risk_id"], "title": m["title"], "description": m["description"],
        "status": m["status"], "dueDate": m["due_date"] or "", "effort": m["effort"],
        "riskReduction": m["risk_reduction"], "controlsGain": m["controls_gain"],
        "assignedTo": m["assigned_to"],
    }


def risk_out(conn, r):
    mits = conn.execute("SELECT * FROM mitigations WHERE risk_id=?", (r["id"],)).fetchall()
    # each Done fix raises control strength by ceil(controlsGain / 2)
    gain = sum(-(-m["controls_gain"] // 2) for m in mits if m["status"] == "done")
    inh, res = scores(r["likelihood"], r["impact"], r["control_strength"], gain)
    return {
        "id": r["id"], "name": r["name"], "description": r["description"], "asset": r["asset"],
        "category": r["category"],
        "likelihood": r["likelihood"], "impact": r["impact"], "assetValue": r["asset_value"],
        "controlStrength": min(5, r["control_strength"] + gain),
        "inherentScore": inh, "residualScore": res,
        "inherentSeverity": severity_for(inh), "residualSeverity": severity_for(res),
        "status": r["status"], "ownerId": str(r["owner_id"]), "createdAt": r["created_at"],
        "accepted": bool(r["accepted"]), "acceptanceReason": r["acceptance_reason"],
        "acceptedBy": r["accepted_by"], "acceptedAt": r["accepted_at"],
        "mitigationIds": [m["id"] for m in mits],
    }


def get_risk(conn, risk_id):
    r = conn.execute("SELECT * FROM risks WHERE id=?", (risk_id,)).fetchone()
    if not r:
        raise HTTPException(404, "Risk not found")
    return r


def refresh_status(conn, risk_id):
    r = get_risk(conn, risk_id)
    if r["accepted"]:
        conn.execute("UPDATE risks SET status='closed' WHERE id=?", (risk_id,))
        return
    plan = conn.execute("SELECT status FROM mitigations WHERE risk_id=?", (risk_id,)).fetchall()
    started = any(m["status"] in ("in_progress", "done") for m in plan)
    conn.execute("UPDATE risks SET status=? WHERE id=?", ("in_progress" if started else "open", risk_id))


def appetite(conn):
    rows = {r["key"]: r["value"] for r in conn.execute("SELECT * FROM settings").fetchall()}
    score = int(rows.get("max_score", 12))
    return {
        "maxAcceptableScore": score, "maxAcceptableSeverity": rows.get("max_severity") or severity_for(score),
        "updatedBy": rows.get("updated_by", "system"), "updatedAt": rows.get("updated_at", now()),
    }


# ---------- auth ----------
def current_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Not authenticated")
    try:
        data = security.decode_token(authorization[7:])
    except Exception:
        raise HTTPException(401, "Session expired. Please log in again.")
    return data  # token validated BEFORE any DB access


def load_user(data=Depends(current_user), conn=Depends(db)):
    u = conn.execute("SELECT * FROM users WHERE id=?", (int(data["sub"]),)).fetchone()
    if not u or not u["active"]:
        raise HTTPException(401, "Account not available")
    return u


def require_admin(u=Depends(load_user)):
    if u["role"] != "admin":
        raise HTTPException(403, "Only an Admin can do this")
    return u


class LoginIn(BaseModel):
    username: str
    password: str


class SignupIn(BaseModel):
    name: str = Field(min_length=1)
    email: str
    password: str


@app.post("/auth/login")
def login(body: LoginIn, conn=Depends(db)):
    ident = body.username.strip().lower()
    u = conn.execute("SELECT * FROM users WHERE lower(username)=? OR lower(email)=?", (ident, ident)).fetchone()
    if not u:
        raise HTTPException(401, "Invalid username or password")
    if u["locked_until"] and datetime.fromisoformat(u["locked_until"]) > datetime.now(timezone.utc):
        raise HTTPException(423, "Account locked after too many failed attempts. Try again in 15 minutes.")
    if not security.verify_password(body.password, u["password_hash"]):
        fails = u["failed_logins"] + 1
        locked = (datetime.now(timezone.utc) + timedelta(minutes=LOCK_MIN)).isoformat() if fails >= MAX_FAILS else None
        conn.execute("UPDATE users SET failed_logins=?, locked_until=? WHERE id=?", (0 if locked else fails, locked, u["id"]))
        conn.commit()
        raise HTTPException(423 if locked else 401, "Account locked for 15 minutes." if locked else "Invalid username or password")
    if not u["active"]:
        raise HTTPException(403, "This account has been deactivated")
    conn.execute("UPDATE users SET failed_logins=0, locked_until=NULL WHERE id=?", (u["id"],))
    log(conn, u, "USER_LOGIN", u["username"])
    return {"token": security.create_token(u["id"], u["role"]), "user": user_out(u)}


@app.post("/auth/signup", status_code=201)
def signup(body: SignupIn, conn=Depends(db)):
    email = body.email.strip().lower()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        raise HTTPException(400, "Enter a valid email address")
    err = security.password_error(body.password)
    if err:
        raise HTTPException(400, err)
    if conn.execute("SELECT 1 FROM users WHERE lower(username)=? OR lower(email)=?", (email, email)).fetchone():
        raise HTTPException(409, "An account with this email already exists")
    cur = conn.execute(
        "INSERT INTO users(username,name,email,password_hash,role,created_at) VALUES (?,?,?,?, 'analyst', ?)",
        (email, body.name.strip(), email, security.hash_password(body.password), now()),
    )
    u = conn.execute("SELECT * FROM users WHERE id=?", (cur.lastrowid,)).fetchone()
    log(conn, u, "USER_ADDED", f"{u['id']} — {u['name']}")
    return user_out(u)


@app.get("/auth/me")
def me(u=Depends(load_user)):
    return user_out(u)


# ---------- risks ----------
class RiskIn(BaseModel):
    name: str = Field(min_length=1)
    description: str = ""
    asset: str = ""
    category: str = "Other"
    likelihood: int = Field(ge=1, le=5)
    impact: int = Field(ge=1, le=5)
    assetValue: int = Field(default=3, ge=1, le=5)
    controlStrength: int = Field(default=1, ge=1, le=5)
    ownerId: Optional[str] = None


class RiskPatch(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    asset: Optional[str] = None
    category: Optional[str] = None
    likelihood: Optional[int] = Field(default=None, ge=1, le=5)
    impact: Optional[int] = Field(default=None, ge=1, le=5)
    assetValue: Optional[int] = Field(default=None, ge=1, le=5)
    controlStrength: Optional[int] = Field(default=None, ge=1, le=5)


@app.get("/risks")
def list_risks(u=Depends(load_user), conn=Depends(db)):
    rows = conn.execute("SELECT * FROM risks").fetchall()
    return sorted((risk_out(conn, r) for r in rows), key=lambda r: -r["residualScore"])


@app.post("/risks", status_code=201)
def add_risk(body: RiskIn, u=Depends(load_user), conn=Depends(db)):
    rid = next_id(conn, "risks", "R")
    conn.execute(
        "INSERT INTO risks(id,name,description,asset,category,likelihood,impact,asset_value,control_strength,owner_id,created_at) "
        "VALUES (?,?,?,?,?,?,?,?,?,?,?)",
        (rid, body.name.strip(), body.description, body.asset, body.category, body.likelihood, body.impact,
         body.assetValue, body.controlStrength, u["id"], now()),
    )
    log(conn, u, "RISK_CREATED", f"{rid} — {body.name.strip()}")
    return risk_out(conn, get_risk(conn, rid))


@app.patch("/risks/{risk_id}")
def edit_risk(risk_id: str, body: RiskPatch, u=Depends(load_user), conn=Depends(db)):
    r = get_risk(conn, risk_id)
    cols = {"name": "name", "description": "description", "asset": "asset", "category": "category",
            "likelihood": "likelihood", "impact": "impact", "assetValue": "asset_value",
            "controlStrength": "control_strength"}
    for k, v in body.model_dump(exclude_none=True).items():
        conn.execute(f"UPDATE risks SET {cols[k]}=? WHERE id=?", (v, risk_id))
    log(conn, u, "RISK_UPDATED", f"{risk_id} — {r['name']}")
    return risk_out(conn, get_risk(conn, risk_id))


@app.delete("/risks/{risk_id}")
def delete_risk(risk_id: str, u=Depends(require_admin), conn=Depends(db)):
    r = get_risk(conn, risk_id)
    conn.execute("DELETE FROM risks WHERE id=?", (risk_id,))
    log(conn, u, "RISK_DELETED", f"{risk_id} — {r['name']}")
    return {"ok": True}


class AcceptIn(BaseModel):
    reason: str = Field(min_length=3)


@app.post("/risks/{risk_id}/accept")
def accept_risk(risk_id: str, body: AcceptIn, u=Depends(require_admin), conn=Depends(db)):
    raw = get_risk(conn, risk_id)
    r = risk_out(conn, raw)
    limit = appetite(conn)["maxAcceptableScore"]
    if r["residualScore"] > limit:
        raise HTTPException(400, f"Residual score {r['residualScore']} is above the risk appetite ({limit}). Add more fixes first.")
    conn.execute("UPDATE risks SET accepted=1, status='closed', acceptance_reason=?, accepted_by=?, accepted_at=? WHERE id=?",
                 (body.reason.strip(), u["username"], now(), risk_id))
    log(conn, u, "RISK_ACCEPTED", f"{risk_id} — {raw['name']}")
    return risk_out(conn, get_risk(conn, risk_id))


@app.post("/risks/{risk_id}/revoke")
def revoke_risk(risk_id: str, u=Depends(require_admin), conn=Depends(db)):
    raw = get_risk(conn, risk_id)
    conn.execute("UPDATE risks SET accepted=0, acceptance_reason=NULL, accepted_by=NULL, accepted_at=NULL WHERE id=?", (risk_id,))
    refresh_status(conn, risk_id)
    log(conn, u, "RISK_REVOKED", f"{risk_id} — {raw['name']}")
    return risk_out(conn, get_risk(conn, risk_id))


# ---------- risk appetite ----------
class AppetiteIn(BaseModel):
    maxAcceptableScore: int = Field(ge=1, le=25)
    maxAcceptableSeverity: Optional[str] = Field(default=None, pattern="^(low|medium|high|critical)$")


@app.get("/risk-appetite")
def get_appetite(u=Depends(load_user), conn=Depends(db)):
    return appetite(conn)


@app.put("/risk-appetite")
def set_appetite(body: AppetiteIn, u=Depends(require_admin), conn=Depends(db)):
    sev = body.maxAcceptableSeverity or severity_for(body.maxAcceptableScore)
    for k, v in (("max_score", str(body.maxAcceptableScore)), ("max_severity", sev),
                 ("updated_by", u["username"]), ("updated_at", now())):
        conn.execute("INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (k, v))
    log(conn, u, "RISK_APPETITE_UPDATED", f"maxScore={body.maxAcceptableScore}, maxSeverity={sev}")
    return appetite(conn)


# ---------- mitigations (every mitigation is part of the plan) ----------
class MitIn(BaseModel):
    riskId: str
    title: str = Field(min_length=1)
    description: str = ""
    status: str = Field(default="planned", pattern="^(planned|in_progress|done)$")
    dueDate: str = ""
    effort: int = Field(default=2, ge=1, le=5)
    riskReduction: int = Field(default=50, ge=0, le=100)
    controlsGain: int = Field(default=1, ge=1, le=5)
    assignedTo: Optional[str] = None


class MitPatch(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = Field(default=None, pattern="^(planned|in_progress|done)$")
    dueDate: Optional[str] = None
    effort: Optional[int] = Field(default=None, ge=1, le=5)
    riskReduction: Optional[int] = Field(default=None, ge=0, le=100)
    controlsGain: Optional[int] = Field(default=None, ge=1, le=5)
    assignedTo: Optional[str] = None


def get_mit(conn, mid):
    m = conn.execute("SELECT * FROM mitigations WHERE id=?", (mid,)).fetchone()
    if not m:
        raise HTTPException(404, "Mitigation not found")
    return m


@app.get("/mitigations")
def list_mitigations(u=Depends(load_user), conn=Depends(db)):
    return [mit_out(m) for m in conn.execute("SELECT * FROM mitigations ORDER BY due_date").fetchall()]


@app.post("/mitigations", status_code=201)
def add_mitigation(body: MitIn, u=Depends(load_user), conn=Depends(db)):
    get_risk(conn, body.riskId)
    mid = next_id(conn, "mitigations", "M")
    due = body.dueDate or (datetime.now(timezone.utc) + timedelta(days=30)).date().isoformat()
    conn.execute(
        "INSERT INTO mitigations(id,risk_id,title,description,status,due_date,effort,risk_reduction,controls_gain,assigned_to) "
        "VALUES (?,?,?,?,?,?,?,?,?,?)",
        (mid, body.riskId, body.title.strip(), body.description, body.status, due, body.effort,
         body.riskReduction, body.controlsGain, body.assignedTo),
    )
    refresh_status(conn, body.riskId)
    log(conn, u, "MITIGATION_ADDED", f"{mid} — {body.title.strip()}")
    return mit_out(get_mit(conn, mid))


@app.patch("/mitigations/{mid}")
def update_mitigation(mid: str, body: MitPatch, u=Depends(load_user), conn=Depends(db)):
    m = get_mit(conn, mid)
    cols = {"title": "title", "description": "description", "status": "status", "dueDate": "due_date",
            "effort": "effort", "riskReduction": "risk_reduction", "controlsGain": "controls_gain",
            "assignedTo": "assigned_to"}
    for k, v in body.model_dump(exclude_none=True).items():
        conn.execute(f"UPDATE mitigations SET {cols[k]}=? WHERE id=?", (v, mid))
    refresh_status(conn, m["risk_id"])
    log(conn, u, "MITIGATION_UPDATED", mid)
    return mit_out(get_mit(conn, mid))


# ---------- scanner ----------
class ScanIn(BaseModel):
    url: str
    importance: int = Field(default=3, ge=1, le=5)
    permission: bool = False


class AddFindingsIn(BaseModel):
    findings: List[dict]


@app.post("/scan")
def scan(body: ScanIn, u=Depends(load_user), conn=Depends(db)):
    if not body.permission:
        raise HTTPException(400, "You must confirm you own this system or have permission to test it")
    try:
        result = scanner.run_scan(body.url, body.importance)
    except scanner.ScanError as e:
        raise HTTPException(400, str(e))
    log(conn, u, "SCAN_RUN", result["url"])
    for f in result["findings"]:
        f["templateId"] = ""
    return result["findings"]


@app.post("/scan/add")
def add_findings(body: AddFindingsIn, u=Depends(load_user), conn=Depends(db)):
    added = []
    for f in body.findings:
        sev = f.get("severity")
        name = str(f.get("riskName", "")).strip()
        if sev not in LL_IMP or not name:
            continue
        url = str(f.get("url", ""))
        try:
            from urllib.parse import urlparse
            host = urlparse(url if url.startswith("http") else "https://" + url).hostname or url
        except Exception:
            host = url
        if conn.execute("SELECT 1 FROM risks WHERE name=? AND asset=?", (name, host)).fetchone():
            continue  # already in the register
        lk, im = LL_IMP[sev]
        rid = next_id(conn, "risks", "R")
        conn.execute(
            "INSERT INTO risks(id,name,description,asset,category,source_url,likelihood,impact,asset_value,control_strength,status,owner_id,created_at) "
            "VALUES (?,?,?,?,?,?,?,?,?,2,'open',?,?)",
            (rid, name, str(f.get("evidence", "")), host, str(f.get("attackType", "Other")), url, lk, im, 3, u["id"], now()),
        )
        log(conn, u, "RISK_CREATED", f"{rid} — {name}")
        due = (datetime.now(timezone.utc) + timedelta(days=DUE_DAYS[sev])).date().isoformat()
        fixes = f.get("fixes") or ([f["suggestedFix"]] if f.get("suggestedFix") else [])
        for fx in fixes[:3]:
            mid = next_id(conn, "mitigations", "M")
            conn.execute(
                "INSERT INTO mitigations(id,risk_id,title,description,status,due_date,effort,risk_reduction,controls_gain,assigned_to) "
                "VALUES (?,?,?,?,'planned',?,2,60,2,?)",
                (mid, rid, str(fx)[:120], str(fx), due, str(u["id"])),
            )
            log(conn, u, "MITIGATION_ADDED", f"{mid} — {str(fx)[:60]}")
        added.append(risk_out(conn, get_risk(conn, rid)))
    return added


# ---------- users (admin) ----------
class UserIn(BaseModel):
    name: str = Field(min_length=1)
    email: str
    role: str = Field(pattern="^(admin|analyst)$")
    password: str
    username: Optional[str] = None


class RoleIn(BaseModel):
    role: str = Field(pattern="^(admin|analyst)$")


def active_admins(conn):
    return conn.execute("SELECT COUNT(*) c FROM users WHERE role='admin' AND active=1").fetchone()["c"]


def get_user(conn, uid):
    r = conn.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
    if not r:
        raise HTTPException(404, "User not found")
    return r


@app.get("/users")
def list_users(u=Depends(require_admin), conn=Depends(db)):
    return [user_out(r) for r in conn.execute("SELECT * FROM users ORDER BY id").fetchall()]


@app.post("/users", status_code=201)
def add_user(body: UserIn, u=Depends(require_admin), conn=Depends(db)):
    email = body.email.strip().lower()
    username = (body.username or email).strip().lower()
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        raise HTTPException(400, "Enter a valid email address")
    err = security.password_error(body.password)
    if err:
        raise HTTPException(400, err)
    if conn.execute("SELECT 1 FROM users WHERE lower(username)=? OR lower(email)=?", (username, email)).fetchone():
        raise HTTPException(409, "A user with this email or username already exists")
    cur = conn.execute("INSERT INTO users(username,name,email,password_hash,role,created_at) VALUES (?,?,?,?,?,?)",
                       (username, body.name.strip(), email, security.hash_password(body.password), body.role, now()))
    log(conn, u, "USER_ADDED", f"{cur.lastrowid} — {body.name.strip()}")
    return user_out(get_user(conn, cur.lastrowid))


@app.patch("/users/{uid}/role")
def change_role(uid: int, body: RoleIn, u=Depends(require_admin), conn=Depends(db)):
    t = get_user(conn, uid)
    if t["role"] == "admin" and body.role != "admin" and t["active"] and active_admins(conn) <= 1:
        raise HTTPException(400, "There must be at least one active Admin")
    conn.execute("UPDATE users SET role=? WHERE id=?", (body.role, uid))
    log(conn, u, "USER_ROLE_UPDATED", f"{uid} → {body.role}")
    return user_out(get_user(conn, uid))


@app.post("/users/{uid}/deactivate")
def deactivate(uid: int, u=Depends(require_admin), conn=Depends(db)):
    t = get_user(conn, uid)
    if t["id"] == u["id"]:
        raise HTTPException(400, "You cannot deactivate your own account")
    if t["role"] == "admin" and active_admins(conn) <= 1:
        raise HTTPException(400, "There must be at least one active Admin")
    conn.execute("UPDATE users SET active=0 WHERE id=?", (uid,))
    log(conn, u, "USER_DEACTIVATED", f"{uid} — {t['name']}")
    return user_out(get_user(conn, uid))


# ---------- audit ----------
@app.get("/audit")
def audit(limit: int = 50, u=Depends(load_user), conn=Depends(db)):
    rows = conn.execute("SELECT * FROM audit ORDER BY id DESC LIMIT ?", (max(1, min(limit, 500)),)).fetchall()
    return [{"id": str(r["id"]), "action": r["action"], "target": r["target"], "userId": str(r["user_id"] or ""),
             "username": r["username"], "timestamp": r["timestamp"]} for r in rows]


@app.get("/health")
def health():
    return {"status": "ok"}


# ---------- startup seed ----------
@app.on_event("startup")
def startup():
    init_db()
    from database import connect
    from seed import seed_demo
    conn = connect()
    if not conn.execute("SELECT 1 FROM users").fetchone():
        for username, name, pw, role in (("admin", "Admin User", "Admin@123", "admin"),
                                         ("analyst", "Analyst User", "Analyst@123", "analyst")):
            conn.execute("INSERT INTO users(username,name,email,password_hash,role,created_at) VALUES (?,?,?,?,?,?)",
                         (username, name, f"{username}@cyberrisk.app", security.hash_password(pw), role, now()))
        if os.getenv("SEED_DEMO", "true").lower() != "false":
            seed_demo(conn)
        conn.commit()
    conn.close()
