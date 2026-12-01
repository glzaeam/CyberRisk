import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dotenv import load_dotenv  # noqa: E402

load_dotenv()
os.environ["SECRET_KEY"] = "test-secret-key-test-secret-key-1234"
ENGINE = os.getenv("DB_ENGINE", "mysql").lower()
TEST_DB = "cyberrisk_test"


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
else:
    os.environ["DB_PATH"] = os.path.join(tempfile.mkdtemp(), "t.db")
os.environ["SEED_DEMO"] = "true"

from fastapi.testclient import TestClient  # noqa: E402
import main  # noqa: E402

with TestClient(main.app) as c:
    def tok(u, p):
        r = c.post("/auth/login", json={"username": u, "password": p})
        assert r.status_code == 200, r.text
        return {"Authorization": "Bearer " + r.json()["token"]}, r.json()["user"]

    (A, au), (N, nu) = tok("admin", "Admin@123"), tok("analyst", "Analyst@123")
    assert au["role"] == "admin" and nu["role"] == "analyst"
    assert c.get("/risks").status_code == 401
    assert c.post("/auth/login", json={"username": "admin", "password": "x"}).status_code == 401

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

    m = c.post("/mitigations", headers=N, json={"riskId": rid, "title": "Fix", "description": "x", "status": "planned",
                                                 "dueDate": "2026-12-31", "effort": 2, "riskReduction": 60, "controlsGain": 4}).json()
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

    f = {"id": "F-01", "templateId": "", "url": "https://e.com", "priority": 1, "riskName": ".env exposed",
         "attackType": "Access Control", "severity": "critical", "evidence": "x", "suggestedFix": "a", "fixes": ["a", "b"]}
    r = c.post("/scan/add", headers=N, json={"findings": [f]})
    assert r.status_code == 200 and len(r.json()) == 1 and r.json()[0]["asset"] == "e.com"
    assert len(c.post("/scan/add", headers=N, json={"findings": [f]}).json()) == 0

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
print("ALL TESTS PASSED (" + ENGINE + ")")
