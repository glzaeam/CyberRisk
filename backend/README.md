# CyberRisk Backend (FastAPI + SQLite)

## Run it (Windows)

```
cd backend
py -3.12 -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn main:app --reload
```

- API: http://localhost:8000  |  Try every route at http://localhost:8000/docs
- First start creates `cyberrisk.db` and two demo accounts:
  `admin / Admin@123` and `analyst / Analyst@123` (change these before any real use).
- Put a long random value in `.env` as SECRET_KEY (see the file).
- Run the self-test any time: `python test_api.py` (prints ALL TESTS PASSED).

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
