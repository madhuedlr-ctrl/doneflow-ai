# DONEFLOW AI

An execution agent for people who keep postponing the start. Describe a task, and Sarvam 105B returns a short ordered list of steps with durations. Progress, focus sessions, and analytics stay in the browser.

Track 05 — Stop Procrastinating. Model: Sarvam 105B.

## Local development

The Sarvam API key lives only in `backend/.env`. The React app never receives it.

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Put SARVAM_API_KEY in backend/.env. Do not commit that file.
uvicorn app.main:app --reload --port 8000
```

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` and `/health` to http://127.0.0.1:8000, so leave `VITE_API_BASE_URL` empty locally.

## Production

### Backend on Render

- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables:
  - `SARVAM_API_KEY` — your Sarvam subscription key
  - `CORS_ORIGINS` — the Vercel origin, for example `https://your-app.vercel.app`

`render.yaml` documents the same service. Wildcard CORS origins are ignored.

### Frontend on Vercel

- Root directory: `frontend`
- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_BASE_URL` = the Render origin, with no trailing slash

`frontend/vercel.json` rewrites client routes to `index.html`.

## API

- `GET /health` — liveness
- `POST /api/breakdown` — body `{ "task": "..." }`, response `{ "task", "breakdown" }`

The breakdown route calls `SarvamAI.chat.completions_v2` with model `sarvam-105b`.
