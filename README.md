# EarningsEdge

## Local development

```
python3 -m uvicorn backend.main:app --port 8000
```

```
cd frontend && npm run dev   # node v20
```

Set the following in a `.env` file at the repo root:

- `ANTHROPIC_API_KEY` — AI earnings preview generation
- `NEWS_API_KEY` — [newsapi.org](https://newsapi.org), news feed (falls back to an empty list if unset)
- `FINNHUB_API_KEY` — [finnhub.io](https://finnhub.io), company profile/quote/fundamentals/earnings/recommendations
- `TIINGO_API_KEY` — [tiingo.com](https://www.tiingo.com), daily price history (Finnhub's free tier doesn't include historical price candles)

## Deploying

**Backend** (FastAPI, containerized via the root `Dockerfile`):

- Deploy to [Render](https://render.com) using `render.yaml` (New → Blueprint, point at this repo), or any host that runs a Docker image (Fly.io, Railway, etc).
- Set env vars on the host: `ANTHROPIC_API_KEY`, `NEWS_API_KEY`, `FINNHUB_API_KEY`, `TIINGO_API_KEY`, plus:
  - `ALLOWED_ORIGINS` — comma-separated list of frontend origins allowed to call the API, e.g. `https://earningsedge.vercel.app`
  - `DATABASE_URL` (optional) — defaults to a local SQLite file. On platforms with ephemeral disks, either attach a persistent volume and point `DATABASE_URL` at a file on it (e.g. `sqlite:////data/earningsedge.db`), or point it at a hosted Postgres instance.

**Frontend** (Vite/React static build):

- Deploy `frontend/` to [Vercel](https://vercel.com) or [Netlify](https://netlify.com) (root directory: `frontend`, build command: `npm run build`, output: `dist`).
- Set the build-time env var `VITE_API_URL` to your deployed backend's API base, e.g. `https://earningsedge-api.onrender.com/api`.
