# Deploying Booking-App

Full-stack app: **React (CRA) client + Node/Express + MongoDB API** with
Socket.IO and cookie-based JWT auth. This branch (`prod-prep`) is wired for a
**single Render web service**: the API builds the client and serves it
same-origin alongside the `/api` routes.

## Prerequisites
- A **MongoDB** database (e.g. a free MongoDB Atlas cluster) → connection string.
- A **Render** account, with this repo connected on GitHub.
- (Optional) SMTP credentials if you want account-activation emails to send.

## 1. Verify locally first
```bash
npm install                       # installs root + client + api deps
# Backend: create api/.env from .env.example and fill MONGO + JWT (min.)
npm run dev                       # client on :3000, api on :8800
# Production build smoke test:
npm run build                     # -> client/build (CRA, CI=false)
NODE_ENV=production MONGO=... JWT=... npm start   # api serves client/build on :8800
```
Open the printed URL — the served app should load and reach the API.

## 2. Deploy to Render
Render reads `render.yaml` (Blueprint). Either **New → Blueprint** against this
repo, or create a Web Service manually with:
- **Build:** `npm install && npm run build`
- **Start:** `npm start`  (runs `node api/index.js`, which serves `client/build`)
- **Health check path:** `/api/hotels`

### Environment variables (set in the Render dashboard — all `sync:false`)
| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` (already in render.yaml) |
| `MONGO` | your MongoDB connection string |
| `JWT` | a long random secret |
| `CLIENT_URL` | this service's public URL (for CORS), e.g. `https://bookingapp.onrender.com` |
| `FROM_EMAIL`,`FROM_NAME`,`SMTP_USER`,`SMTP_PASSWORD` | email (optional) |

The client's API base is baked at build time from `client/.env.production`
(`REACT_APP_API_URL=/api`) — correct for the single-service (same-origin) setup.
No client env vars are needed in Render.

## 3. After first deploy
- Set `CLIENT_URL` to the real Render URL, then redeploy (CORS allow-list).
- In MongoDB Atlas, allow Render's outbound IPs (or `0.0.0.0/0` for testing).

## What was changed to make this deployable
- `api/index.js`: `PORT` from env (Render injects it), CORS/socket origin from
  `CLIENT_URL`, **serves `client/build` when `NODE_ENV=production`**, error
  stack hidden in prod.
- Client: API base centralized to `REACT_APP_API_URL` (was `localhost:8800`
  hardcoded in 22 files); socket URL env-driven; `client/.env.{development,production}`.
- `render.yaml`: builds the client + runs the API (was: never built the client,
  ran the dev server); `CI=false` so CRA warnings don't fail the build.

## Known caveats (not blockers)
- **CRA build memory:** the build can OOM on Render's smallest free tier. If so,
  upgrade the instance for the build, or build locally and serve the artifact.
- **Split deploy:** to host client and API on *separate* origins, set
  `client/.env.production`'s `REACT_APP_API_URL`/`REACT_APP_SOCKET_URL` to the
  API's full URL and deploy `client/build` as a static site.
- **Socket.IO `setInterval` per connection** in `api/index.js` is an unbounded
  timer (pre-existing) — fine for a demo, worth fixing before real load.
- This is a **Prototype-tier** deploy. Before real users/bookings (PII), harden
  auth, rate-limit, and review the email/secret handling.
