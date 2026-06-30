# Deploying Booking-App (Vercel + Supabase)

Full-stack app: **React (CRA) client + Express API running as Vercel serverless
functions, backed by Supabase (Postgres)**. Cookie-based JWT auth. The client and
API share one Vercel origin, so the client's API base is `/api`.

## Architecture
- `client/` — CRA build, served as static files by Vercel.
- `api/` — the Express app exported as a single Vercel serverless function
  (`api/index.js`); every `/api/*` route is handled by it.
- **Supabase Postgres** — the data store (replaces MongoDB). The API uses the
  Supabase **service-role** key server-side and runs its own JWT auth.
- `vercel.json` defines routing: `/api/*` → function, everything else → the
  static client with SPA fallback to `index.html`.

> Realtime (socket.io) was removed — Vercel serverless functions cannot hold
> websocket connections. Live updates now appear on the next REST fetch/refresh.

## 1. Create the Supabase database
1. Create a project at https://supabase.com.
2. SQL editor → run `supabase/schema.sql` (creates users / hotels / rooms /
   bookings / comments).
3. Project Settings → API → copy the **Project URL** and the **service_role** key.

## 2. Local dev
```bash
# api/.env  — copy from .env.example, fill SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY + JWT
cd api && npm install
cd ../client && npm install
cd .. && npm run dev          # client on :3000, api on :8800
```
`client/.env.development` points the client at `http://localhost:8800/api`.

## 3. Deploy to Vercel
1. Import the GitHub repo at https://vercel.com/new. Vercel reads `vercel.json`
   (no framework preset needed — the build config is explicit).
2. Set **Environment Variables** (Settings → Environment Variables):

| Key | Value |
|-----|-------|
| `SUPABASE_URL` | your Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | your Supabase **service_role** key (secret) |
| `JWT` | a long random string |
| `CLIENT_URL` | the deployed URL, e.g. `https://your-app.vercel.app` |
| `FROM_EMAIL`, `FROM_NAME`, `SMTP_USER`, `SMTP_PASSWORD` | email (optional) |

3. Deploy. After the first deploy, set `CLIENT_URL` to the real URL and redeploy
   so CORS reflects the production origin.

The client's API base is baked at build time from `client/.env.production`
(`REACT_APP_API_URL=/api`) — correct for the same-origin Vercel setup. No client
env vars are needed on Vercel.

## Security notes (this is Prototype-tier — do before real users / PII)
- The **service_role key bypasses RLS** — keep it server-only (it already is). If
  you later talk to Supabase from the browser, add Row Level Security policies.
- **Rotate any key that has ever been shared in plaintext.**
- Add rate-limiting and review the email/secret handling before production.

## What changed from the Mongo/Render setup
- Controllers rewritten Mongoose → Supabase. `api/db/supabase.js` is the
  service-role client; `api/db/serialize.js` preserves the Mongo-shaped
  `_id` + camelCase API contract the React client depends on.
- `api/index.js` exports the Express app for Vercel (no `server.listen` there,
  no socket.io). `vercel.json` added; `render.yaml` removed.
- Client: `socket.io-client` and the live-update effects removed.
