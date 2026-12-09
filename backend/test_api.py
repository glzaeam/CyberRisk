import os
import sys
import tempfile

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
REPOSITORY_DIR = os.path.dirname(BACKEND_DIR)
sys.path.insert(0, BACKEND_DIR)
sys.path.insert(0, REPOSITORY_DIR)
from dotenv import load_dotenv  # noqa: E402

load_dotenv()
os.environ["SECRET_KEY"] = "test-secret-key-test-secret-key-1234"
ENGINE = os.getenv("DB_ENGINE", "mysql").lower()
if ENGINE in ("postgresql", "supabase"):
    ENGINE = "postgres"
TEST_DB = "cyberrisk_test"


def pg_test_schema(create):
    """PostgreSQL / Supabase: tests run in their own schema, your real tables are never touched."""
    import psycopg
    url = os.getenv("DATABASE_URL", "")
    kw = dict(autocommit=True, prepare_threshold=None, connect_timeout=10)
    c = psycopg.connect(url, **kw) if url else psycopg.connect(
        host=os.getenv("PG_HOST", "localhost"), port=int(os.getenv("PG_PORT", "5432")),
        user=os.getenv("PG_USER", "postgres"), password=os.getenv("PG_PASSWORD", ""),
        dbname=os.getenv("PG_DATABASE", "postgres"), sslmode=os.getenv("PG_SSLMODE", "prefer"), **kw)
    c.execute(f'DROP SCHEMA IF EXISTS "{TEST_DB}" CASCADE')
    if create:
        c.execute(f'CREATE SCHEMA "{TEST_DB}"')
    c.close()


def drop_test_db():
    import pymysql
    c = pymysql.connect(host=os.getenv("MYSQL_HOST", "localhost"), port=int(os.getenv("MYSQL_PORT", "3306")),
                        user=os.getenv("MYSQL_USER", "root"), password=os.getenv("MYSQL_PASSWORD", ""))
    with c.cursor() as cur:
        cur.execute(f"DROP DATABASE IF EXISTS `{TEST_DB}`")
    c.close()


# Never touch the real data: tests use a throwaway database / file.
if ENGINE == "mysql":
    os.environ["MYSQL_DATABASE"] = TEST_DB
    drop_test_db()
elif ENGINE == "postgres":
    pg_test_schema(create=True)
    os.environ["PG_SCHEMA"] = TEST_DB
else:
    os.environ["DB_PATH"] = os.path.join(tempfile.mkdtemp(), "t.db")
os.environ["SEED_DEMO"] = "true"

from fastapi.testclient import TestClient  # noqa: E402
from backend import main  # noqa: E402

with TestClient(main.app) as c:
    def tok(u, p):
        r = c.post("/auth/login", json={"username": u, "password": p})
        assert r.status_code == 200, r.text
        return {"Authorization": "Bearer " + r.json()["token"]}, r.json()["user"]

    (A, au), (N, nu) = tok("admin", "Admin@123"), tok("analyst", "Analyst@123")
    assert au["role"] == "admin" and nu["role"] == "analyst"
    assert c.get("/risks").status_code == 401
    assert c.get("/notifications").status_code == 401
    assert c.post("/auth/login", json={"username": "admin", "password": "x"}).status_code == 401
    admin_notes = c.get("/notifications", headers=A).json()
    analyst_notes = c.get("/notifications", headers=N).json()
    assert admin_notes["role"] == "admin" and admin_notes["total"] == admin_notes["scanner"] + admin_notes["mitigations"]
    assert analyst_notes["role"] == "analyst" and analyst_notes["total"] == analyst_notes["scanner"] + analyst_notes["mitigations"]

    risks = c.get("/risks", headers=N).json()
    assert len(risks) == 11 and risks[0]["residualScore"] >= risks[-1]["residualScore"]
    assert {"category", "controlStrength", "inherentSeverity", "mitigationIds"} <= set(risks[0])
    assert len(c.get("/mitigations", headers=N).json()) == 7
    assert c.get("/risk-appetite", headers=N).json()["maxAcceptableScore"] == 12

    r = c.post("/auth/signup", json={"name": "Z", "email": "z@x.com", "password": "Abcdefg1"})
    assert r.status_code == 201 and r.json()["role"] == "analyst", r.text

    r = c.post("/risks", headers=N, json={"name": "Phishing", "category": "Phishing", "likelihood": 4, "impact": 4,
                                           "assetValue": 3, "controlStrength": 1, "description": "d", "asset": "a"})
    assert r.status_code == 201, r.text
    rid = r.json()["id"]
    assert r.json()["inherentScore"] == 16 and r.json()["residualScore"] == 16

    assert c.delete(f"/risks/{rid}", headers=N).status_code == 403
    assert c.post(f"/risks/{rid}/accept", headers=N, json={"reason": "okay"}).status_code == 403
    assert c.put("/risk-appetite", headers=N, json={"maxAcceptableScore": 20}).status_code == 403
    assert c.get("/users", headers=N).status_code == 403
    assert c.post(f"/risks/{rid}/accept", headers=A, json={"reason": "okay"}).status_code == 400

    mits0 = c.get("/mitigations", headers=N).json()
    assert sum(1 for x in mits0 if x["approval"] == "pending") == 2          # demo: two fixes already waiting for the Admin
    admin_mitigation_notes = c.get("/notifications", headers=A).json()["mitigations"]
    analyst_mitigation_notes = c.get("/notifications", headers=N).json()["mitigations"]
    m = c.post("/mitigations", headers=N, json={"riskId": rid, "title": "Fix", "description": "x", "status": "done",
                                                 "dueDate": "2026-12-31", "effort": 2, "riskReduction": 60, "controlsGain": 4}).json()
    assert m["status"] == "planned" and m["approval"] == "pending"           # a new fix always waits for the Admin
    assert c.get("/notifications", headers=A).json()["mitigations"] == admin_mitigation_notes + 1
    assert c.post("/mitigations", headers=A, json={"riskId": rid, "title": "Fix"}).status_code == 403
    assert c.patch(f"/mitigations/{m['id']}", headers=N, json={"status": "done"}).status_code == 400   # not approved yet
    assert c.patch(f"/mitigations/{m['id']}", headers=A, json={"status": "done"}).status_code == 403   # Admin only reviews
    assert c.post("/mitigations/review", headers=N, json={"ids": [m["id"]], "action": "approve"}).status_code == 403
    assert c.post("/mitigations/review", headers=A, json={"ids": [m["id"]], "action": "reject"}).status_code == 400
    r = c.post("/mitigations/review", headers=A, json={"ids": [m["id"]], "action": "reject", "note": "Needs more detail"})
    assert r.status_code == 200 and r.json()["updated"][0]["approval"] == "rejected" and r.json()["updated"][0]["reviewNote"]
    assert c.get("/notifications", headers=N).json()["mitigations"] == analyst_mitigation_notes + 1
    assert c.get("/notifications", headers=A).json()["mitigations"] == admin_mitigation_notes
    r = c.post("/mitigations/submit", headers=N, json={"ids": [m["id"]]})
    assert r.json()["updated"][0]["approval"] == "pending"
    assert c.get("/notifications", headers=N).json()["mitigations"] == analyst_mitigation_notes
    assert c.get("/notifications", headers=A).json()["mitigations"] == admin_mitigation_notes + 1
    r = c.post("/mitigations/review", headers=A, json={"ids": [m["id"]], "action": "approve"})
    u0 = r.json()["updated"][0]
    assert u0["status"] == "in_progress" and u0["approval"] == "approved" and u0["reviewedBy"] == "admin"
    assert c.get("/notifications", headers=A).json()["mitigations"] == admin_mitigation_notes
    assert c.post("/mitigations/review", headers=A, json={"ids": [m["id"]], "action": "approve"}).json()["skipped"] == [m["id"]]
    assert c.patch(f"/mitigations/{m['id']}", headers=N, json={"status": "planned"}).status_code == 400
    r = c.patch(f"/mitigations/{m['id']}", headers=N, json={"status": "done"})
    assert r.status_code == 200 and r.json()["status"] == "done"
    now_risk = next(x for x in c.get("/risks", headers=N).json() if x["id"] == rid)
    assert now_risk["residualScore"] < 16, now_risk
    assert c.put("/risk-appetite", headers=A, json={"maxAcceptableScore": 25, "maxAcceptableSeverity": "critical"}).status_code == 200
    r = c.post(f"/risks/{rid}/accept", headers=A, json={"reason": "approved"})
    assert r.status_code == 200 and r.json()["status"] == "closed" and r.json()["acceptedBy"] == "admin"
    r = c.post(f"/risks/{rid}/revoke", headers=A)
    assert r.json()["accepted"] is False and r.json()["status"] != "closed"

    assert c.post("/scan", headers=N, json={"url": "https://example.com", "importance": 3, "permission": False}).status_code == 400
    r = c.post("/scan", headers=N, json={"url": "http://127.0.0.1", "importance": 3, "permission": True})
    assert r.status_code == 400 and "private" in r.text.lower(), r.text
    assert c.post("/scan", headers=A, json={"url": "https://example.com", "importance": 3, "permission": True}).status_code == 403

    # fake scanner so the test needs no internet
    def fake_scan(_url, _importance):
        fx = [("HSTS header missing", "Misconfiguration", "medium"), (".env file is publicly readable", "Access Control", "critical")]
        return {"url": "https://shop.example.com/", "passed": ["Site uses HTTPS"],
                "findings": [{"id": f"F-{i}", "priority": i, "riskName": n, "attackType": a, "severity": s, "evidence": "evidence",
                              "suggestedFix": "Fix " + n, "fixes": ["Fix " + n, "Second fix"], "url": "https://shop.example.com/"}
                             for i, (n, a, s) in enumerate(fx, 1)]}
    main.scanner.run_scan = fake_scan
    admin_scanner_notes = c.get("/notifications", headers=A).json()["scanner"]
    analyst_scanner_notes = c.get("/notifications", headers=N).json()["scanner"]
    r = c.post("/scan", headers=N, json={"url": "shop.example.com", "importance": 4, "permission": True})
    assert r.status_code == 200, r.text
    scan_id, fs = r.json()["scan"]["id"], r.json()["findings"]
    ids = [f["id"] for f in fs]
    assert len(fs) == 2 and all(f["status"] == "new" for f in fs) and r.json()["scan"]["counts"]["new"] == 2
    n_risks = len(c.get("/risks", headers=N).json())
    assert c.post("/scan-findings/submit", headers=A, json={"ids": ids}).status_code == 403
    r = c.post("/scan-findings/submit", headers=N, json={"ids": ids})
    assert len(r.json()["updated"]) == 2 and all(f["status"] == "pending" for f in r.json()["updated"])
    assert c.get("/notifications", headers=A).json()["scanner"] == admin_scanner_notes + 2
    assert c.get("/notifications", headers=N).json()["scanner"] == analyst_scanner_notes
    assert c.post("/scan-findings/submit", headers=N, json={"ids": ids}).json()["skipped"] == ids
    assert len(c.get("/risks", headers=N).json()) == n_risks               # nothing in the register until the Admin approves
    assert {f["id"] for f in c.get("/scan-findings?status=pending", headers=A).json()} >= set(ids)
    assert c.post("/scan-findings/review", headers=N, json={"ids": ids, "action": "approve"}).status_code == 403
    assert c.post("/scan-findings/review", headers=A, json={"ids": [ids[1]], "action": "reject"}).status_code == 400
    r = c.post("/scan-findings/review", headers=A, json={"ids": [ids[1]], "action": "reject", "note": "Not relevant"})
    assert r.json()["updated"][0]["status"] == "rejected" and r.json()["updated"][0]["reviewNote"] == "Not relevant"
    assert c.get("/notifications", headers=A).json()["scanner"] == admin_scanner_notes + 1
    assert c.get("/notifications", headers=N).json()["scanner"] == analyst_scanner_notes + 1
    r = c.post("/scan-findings/review", headers=A, json={"ids": [ids[0]], "action": "approve"})
    nr = r.json()["risks"]
    assert len(nr) == 1 and nr[0]["asset"] == "shop.example.com" and nr[0]["assetValue"] == 4 and nr[0]["inherentScore"] == 9
    assert r.json()["updated"][0]["riskId"] == nr[0]["id"]
    assert len(c.get("/risks", headers=N).json()) == n_risks + 1
    assert c.get("/notifications", headers=A).json()["scanner"] == admin_scanner_notes
    assert c.get("/notifications", headers=N).json()["scanner"] == analyst_scanner_notes + 1
    fixes = [x for x in c.get("/mitigations", headers=N).json() if x["riskId"] == nr[0]["id"]]
    assert len(fixes) == 2 and all(x["approval"] == "suggested" and x["status"] == "planned" for x in fixes)
    r = c.post("/mitigations/submit", headers=N, json={"ids": [fixes[0]["id"]]})
    assert r.json()["updated"][0]["approval"] == "pending"
    assert c.post("/scan-findings/submit", headers=N, json={"ids": [ids[1]]}).json()["updated"][0]["status"] == "pending"
    assert c.get("/notifications", headers=A).json()["scanner"] == admin_scanner_notes + 1
    assert c.get("/notifications", headers=N).json()["scanner"] == analyst_scanner_notes
    sc = c.get("/scans", headers=A).json()
    assert sc[0]["id"] == scan_id and sc[0]["counts"]["total"] == 2 and sc[0]["passed"] == ["Site uses HTTPS"]
    assert len(c.get(f"/scans/{scan_id}", headers=A).json()["findings"]) == 2
    assert {"SCAN_RUN", "FINDING_SUBMITTED", "FINDING_APPROVED", "FINDING_REJECTED", "MITIGATION_APPROVED"} <= {a["action"] for a in c.get("/audit?limit=300", headers=A).json()}

    r = c.post("/users", headers=A, json={"name": "B", "email": "b@x.com", "role": "analyst", "password": "Abcdefg1", "username": "b@x.com"})
    assert r.status_code == 201
    assert c.post(f"/users/{au['id']}/deactivate", headers=A).status_code == 400
    assert c.patch(f"/users/{r.json()['id']}/role", headers=A, json={"role": "admin"}).json()["role"] == "admin"
    for _ in range(5):
        last = c.post("/auth/login", json={"username": "z@x.com", "password": "bad"})
    assert last.status_code == 423
    audit = c.get("/audit", headers=A).json()
    assert audit and {"RISK_CREATED", "USER_LOGIN", "RISK_ACCEPTED"} <= {a["action"] for a in audit}
if ENGINE == "mysql":
    drop_test_db()
elif ENGINE == "postgres":
    pg_test_schema(create=False)
print("ALL TESTS PASSED (" + ENGINE + ")")
