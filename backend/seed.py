"""Optional demo data (same 11 risks / 7 mitigations as the front-end mock).
Loaded once on first start when SEED_DEMO is not 'false'."""
from datetime import datetime, timedelta, timezone

from database import set_setting  # noqa: E402

UTC = timezone.utc


def _ago(days):
    return (datetime.now(UTC) - timedelta(days=days)).isoformat(timespec="seconds")


def _future(days):
    return (datetime.now(UTC) + timedelta(days=days)).date().isoformat()


# id, name, description, asset, category, L, I, assetValue, control, status, owner, daysAgo, accepted, reason
RISKS = [
    ("R-001", "SQL Injection on Customer Portal", "User input passed directly to SQL queries in the customer login and search endpoints.", "Customer Portal", "Injection", 5, 5, 5, 1, "open", 1, 30, 0, None),
    ("R-002", "Default Credentials on Network Device", "Core network switch accessible with vendor default admin/admin credentials over public IP.", "Core Network Switch", "Authentication Weakness", 5, 4, 5, 1, "open", 1, 25, 0, None),
    ("R-003", "XSS in Support Ticket System", "Stored XSS in support ticket description field affecting all support staff.", "Support System", "XSS", 4, 4, 4, 2, "in_progress", 2, 20, 0, None),
    ("R-004", "Outdated TLS on API Gateway", "API gateway accepts TLS 1.0 connections exposing cryptographic weakness.", "API Gateway", "Cryptographic Weakness", 3, 4, 4, 2, "in_progress", 2, 18, 0, None),
    ("R-005", "Open Admin Port on Application Server", "Management port 8443 exposed to internet without access controls.", "Application Server", "Network Exposure", 4, 4, 3, 2, "open", 2, 15, 0, None),
    ("R-006", "IDOR in File Download Service", "Sequential file IDs allow unauthorized cross-account file access.", "File Download Service", "Broken Access Control", 3, 4, 4, 2, "open", 2, 12, 0, None),
    ("R-007", "Missing Security Headers on Web App", "Critical HTTP security headers absent from all application responses.", "Web Application", "Misconfiguration", 3, 3, 3, 3, "open", 2, 10, 0, None),
    ("R-008", "Weak Password Policy on Staff Portal", "Staff portal accepts 4-character passwords with no lockout mechanism.", "Staff Portal", "Authentication Weakness", 4, 3, 3, 2, "open", 2, 8, 0, None),
    ("R-009", "Verbose Error Pages in Production", "Full stack traces and database schema exposed in HTTP 500 responses.", "Production Web Server", "Information Disclosure", 3, 2, 3, 3, "open", 2, 6, 0, None),
    ("R-010", "Directory Listing on Static Server", "Static asset server exposes directory listings for non-index directories.", "Static Asset Server", "Information Disclosure", 2, 2, 2, 4, "closed", 2, 45, 1, "Low impact: static assets only, no sensitive data exposed."),
    ("R-011", "CSRF on Legacy Registration Page", "Legacy registration page lacks CSRF token; page scheduled for decommission.", "Legacy Registration Page", "Cross-Site Request Forgery", 2, 2, 2, 3, "closed", 2, 40, 1, "Page being decommissioned next sprint. Accepted until removal."),
]

# id, risk, title, description, status, due(days), effort, riskReduction, gain, assignedTo
# approval: planned fixes are "suggested" (or "pending" = already sent to the Admin); running/finished ones are "approved"
APPROVAL = {"M-001": "approved", "M-002": "pending", "M-003": "approved", "M-004": "pending",
            "M-005": "approved", "M-006": "suggested", "M-007": "suggested"}
MITS = [
    ("M-001", "R-001", "Implement Parameterized Queries", "Refactor the database layer to use parameterized queries and prepared statements.", "in_progress", 7, 4, 90, 5, "2"),
    ("M-002", "R-002", "Change Default Device Credentials", "Rotate all default vendor credentials on network infrastructure.", "planned", 3, 1, 95, 5, "1"),
    ("M-003", "R-003", "Implement Output Encoding", "Apply context-aware HTML encoding to user content. Add a Content Security Policy.", "in_progress", 14, 3, 85, 4, "2"),
    ("M-004", "R-004", "Disable Legacy TLS Versions", "Reject TLS 1.0 and 1.1; allow only TLS 1.2 and 1.3.", "planned", 10, 2, 80, 4, "1"),
    ("M-005", "R-005", "Restrict Admin Port via Firewall", "Block external access to port 8443 and require VPN.", "done", -5, 2, 75, 4, "1"),
    ("M-006", "R-007", "Add Security Response Headers", "Return HSTS, X-Frame-Options, X-Content-Type-Options and CSP on all responses.", "planned", 21, 2, 60, 3, "2"),
    ("M-007", "R-008", "Enforce Strong Password Policy", "Require 12+ characters, lockout after 5 failures, MFA for privileged accounts.", "planned", 30, 3, 70, 4, "2"),
]


def seed_demo(conn):
    for r in RISKS:
        rid, name, desc, asset, cat, l, i, av, ctrl, status, owner, days, acc, reason = r
        conn.execute(
            "INSERT INTO risks(id,name,description,asset,category,likelihood,impact,asset_value,control_strength,status,owner_id,created_at,"
            "accepted,acceptance_reason,accepted_by,accepted_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (rid, name, desc, asset, cat, l, i, av, ctrl, status, owner, _ago(days), acc, reason,
             "admin" if acc else None, _ago(2) if acc else None),
        )
    for m in MITS:
        mid, rid, title, desc, status, due, eff, red, gain, who = m
        ap = APPROVAL.get(mid, "suggested")
        conn.execute(
            "INSERT INTO mitigations(id,risk_id,title,description,status,due_date,effort,risk_reduction,controls_gain,assigned_to,"
            "approval,submitted_by,submitted_at,reviewed_by,reviewed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (mid, rid, title, desc, status, _future(due), eff, red, gain, who, ap,
             "analyst" if ap in ("pending", "approved") else None, _ago(6) if ap in ("pending", "approved") else None,
             "admin" if ap == "approved" else None, _ago(4) if ap == "approved" else None),
        )
    seed_scans(conn)
    for k, v in (("max_score", "12"), ("max_severity", "high"), ("updated_by", "admin"), ("updated_at", _ago(14))):
        set_setting(conn, k, v)


# demo scan records so the Admin Scanner tables are not empty (id, name, attack, severity, evidence, fix, status, risk)
DEMO_FINDINGS = [
    ("SF-001", "HSTS header missing", "Misconfiguration", "medium", "No Strict-Transport-Security header.",
     ["Add Strict-Transport-Security: max-age=31536000; includeSubDomains"], "approved", "R-007", None),
    ("SF-002", "Content-Security-Policy missing", "Misconfiguration", "medium", "No Content-Security-Policy header.",
     ["Add a restrictive Content-Security-Policy header"], "pending", None, None),
    ("SF-003", "Cookie missing security flags", "Access Control", "medium", "Cookie session lacks HttpOnly, SameSite.",
     ["Set Secure, HttpOnly and SameSite on all session cookies"], "pending", None, None),
    ("SF-004", "Software version disclosed", "Unpatched Systems", "low", "server: Apache/2.4.41",
     ["Hide version banners in the web server config", "Keep the software patched"], "rejected", None,
     "Banner is already hidden behind our proxy."),
]


def seed_scans(conn):
    import json
    conn.execute(
        "INSERT INTO scans(id,url,host,importance,user_id,username,created_at,duration_ms,passed) VALUES (?,?,?,?,?,?,?,?,?)",
        ("S-001", "https://webapp.example.edu/", "webapp.example.edu", 3, 2, "analyst", _ago(5), 4200,
         json.dumps(["Site uses HTTPS", "TLS certificate is valid", "No exposed .env or .git files"])),
    )
    for i, (fid, name, atk, sev, ev, fixes, st, rid, note) in enumerate(DEMO_FINDINGS, 1):
        sent = st != "new"
        conn.execute(
            "INSERT INTO scan_findings(id,scan_id,priority,name,attack_type,severity,evidence,fixes,status,submitted_by,submitted_at,"
            "reviewed_by,reviewed_at,review_note,risk_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (fid, "S-001", i, name, atk, sev, ev, json.dumps(fixes), st,
             "analyst" if sent else None, _ago(4) if sent else None,
             "admin" if st in ("approved", "rejected") else None, _ago(3) if st in ("approved", "rejected") else None,
             note, rid),
        )
