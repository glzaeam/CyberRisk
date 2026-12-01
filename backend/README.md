# CyberRisk Backend (FastAPI + MySQL)

Database: **MySQL** (default). SQLite still works if you set `DB_ENGINE=sqlite` in `.env`.

## 1. Install MySQL (once)
Easiest on Windows: **XAMPP** (apachefriends.org). Open the XAMPP Control Panel and click
**Start** next to **MySQL**. The default login is user `root` with an **empty password**.
(MySQL Community Server also works: put your root password in `MYSQL_PASSWORD`.)
You do NOT create the database or tables by hand: the backend creates the database
`cyberrisk` and all tables on its first start.

## 2. Run the backend
```
cd backend
py -3.14 -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
notepad .env          (set SECRET_KEY, and MYSQL_PASSWORD if your MySQL has one)
python test_api.py    (prints ALL TESTS PASSED (mysql); uses a throwaway database cyberrisk_test)
uvicorn main:app --reload
```
- API: http://localhost:8000  |  all routes: http://localhost:8000/docs
- First start creates the tables and two accounts: `admin / Admin@123` and `analyst / Analyst@123`.
- `SEED_DEMO=true` also loads 11 sample risks. Use `false` for an empty register.

## 3. Look at the data (SQL)
Open phpMyAdmin (XAMPP: click **Admin** next to MySQL, or http://localhost/phpmyadmin) and open
the `cyberrisk` database: tables `users`, `risks`, `mitigations`, `audit`, `settings`.
MySQL Workbench works too.

## 4. Move old SQLite data into MySQL (only if you already have a cyberrisk.db)
Stop the backend, make sure MySQL is running, then:
```
python migrate_sqlite_to_mysql.py
```
It copies users, risks, mitigations, audit log and settings. Safe to run twice.

## Troubleshooting
- "Cannot connect to MySQL ...": MySQL is not started in XAMPP, or the user/password in `.env` is wrong.
- Port 3306 busy: change `MYSQL_PORT` in `.env` to the port XAMPP shows.

## Roles (enforced on the server)

| Action | Admin | Analyst |
|---|---|---|
| Scan, add/edit risks, plan fixes, update status | yes | yes |
| Delete risk | yes | 403 |
| Set risk appetite, accept / revoke risk | yes | 403 |
| Users (list, add, change role, deactivate) | yes | 403 |

Sign-up always creates an Analyst. The data is shared by all users.

## Endpoints

| Method + path | Who |
|---|---|
| POST /auth/login, POST /auth/signup, GET /auth/me | all |
| GET/POST /risks, PATCH /risks/{id} | login |
| DELETE /risks/{id}, POST /risks/{id}/accept, POST /risks/{id}/revoke | Admin |
| GET /risk-appetite | login; PUT /risk-appetite: Admin |
| GET/POST /mitigations, PATCH /mitigations/{id} | login |
| POST /scan (returns Finding[]), POST /scan/add (returns Risk[]) | login |
| GET/POST /users, PATCH /users/{id}/role, POST /users/{id}/deactivate | Admin |
| GET /audit?limit=50 | login |

Login returns `{ token, user }`; send `Authorization: Bearer <token>` on every other call.
Tokens last 8 hours. 5 wrong passwords lock the account for 15 minutes.
Fields match your `lib/types.ts` exactly (category, controlStrength, controlsGain, ...).

Notes
- Every mitigation is part of the plan (same as your mock). A fix marked Done raises the
  risk's control strength by ceil(controlsGain / 2), so the residual score drops.
- Accepting a risk sets status "closed"; revoking sets it back to open/in_progress.
- Accept is refused when the residual score is above the risk appetite.
- First start seeds the same 11 risks and 7 mitigations as your mock (set SEED_DEMO=false to skip).

## Connect the front-end

1. In `CyberRisk` create `.env.local` containing `NEXT_PUBLIC_API_URL=http://localhost:8000`
2. Replace `lib/api.ts` and `lib/auth.ts` with the two files in `frontend-lib/`.
   Function names and return types are unchanged, so the pages need no edits.
3. Run the backend (port 8000), then `npm run dev` (port 3000).
