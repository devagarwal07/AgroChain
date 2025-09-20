# SkillSage (AgroChain)

A full‑stack, real‑time marketplace and logistics platform for agricultural produce.

- Frontend: React 18 + Vite + TypeScript, TailwindCSS, Radix UI, D3, TanStack Query
- Backend: Express + TypeScript, WebSockets (ws), Zod validation, Drizzle schema (in `shared/`), session + Clerk hybrid auth
- Tooling: tsx for dev, concurrently for multi‑proc dev, dotenv, ESLint v9 (flat), Prettier

---

## Quick start

Prereqs:
- Node.js 18+ (recommended 20+)
- npm (or pnpm/yarn)

Install deps:

```bash
npm install
```

Start both servers (API + Vite dev server):

```bash
npm run dev
```

- The web app will be available at a Vite port announced in the terminal (e.g., http://localhost:5176/).
- The API will log the port it’s serving on (example: `serving on port 3003`).

Run them separately (optional):

```bash
# API only
npm run dev:server

# Web only
npm run dev:client
```

Build (if applicable to your workflow):

```bash
npm run build
```

> Note: A small script writes a dynamic API port to `.api-port` before dev start. The API reads `API_PORT` from env; Vite proxies `/api/*` to that port during development.

---

## Environment variables

Create a `.env` file at the repo root. Common variables:

- `CLERK_SECRET_KEY` / `CLERK_PUBLISHABLE_KEY` – Clerk auth keys (if using Clerk in your env)
- `SESSION_SECRET` – Session signing secret (legacy session fallback)
- `API_PORT` – API port for dev (overrides default)
- `PORT` – Alternative port var (fallback if `API_PORT` not set)
- `SEPARATE_VITE=true` – Tells the server to not embed Vite (Vite runs separately in dev)

> The dev script ensures an API port by generating `.api-port` and exporting it to both API and Vite. You typically don’t need to set ports manually unless customizing.

---

## Project structure

```
client/
  src/
    App.tsx
    main.tsx
    index.css
    components/ ... (UI, charts, chat, QR, maps)
    hooks/ ... (auth, websocket, mobile, toast)
    lib/ ... (query client, protected route, utils)
    pages/ ... (auth, portals, not-found)
server/
  index.ts        (Express bootstrap)
  routes.ts       (REST + WebSocket wiring)
  auth.ts         (auth setup)
  storage.ts      (in-memory or adapter backing store)
shared/
  schema.ts       (Zod/Drizzle schema shared by FE/BE)
```

Attached assets and configs:
- `vite.config.ts`, `tsconfig.json`, `tailwind.config.ts`, postcss config
- `eslint.config.js` (flat), Prettier (if present)
- `scripts/ensure-port.mjs` – writes `.api-port` used by dev scripts

---

## Architecture overview

- Auth: Hybrid clerk + legacy session
  - Clerk middleware attaches `req.auth` (deprecated as a property; new versions expose `req.auth()` function). Code includes a helper to support both.
  - Legacy `express-session` + Passport‑style `req.isAuthenticated()` remains as a fallback for local/dev.
  - `ensureClerkUser()` maps a Clerk userId to an internal user record in `storage` when needed.

- REST API (see `server/routes.ts`):
  - Users (admin only): list, update role, delete
  - Produce lots: list/get/create
  - Bids: list for lot, create bid with validation & WebSocket broadcast
  - Deliveries: list/create/update location with role checks + WebSocket broadcast
  - Chat: sessions/messages per lot with access control
  - Analytics and QR traceability endpoints
  - Dev‑only GPS simulation endpoint (admin‑guarded)

- WebSockets (`/ws`):
  - Server verifies session from cookies, binds socket to a server‑verified userId
  - Subscriptions: `subscribe_lot_chat`, `subscribe_tracking`, `subscribe_bidding`
  - Server sends: `auth_success`, `subscription_success`, `new_message`, `location_update`, `bid_placed`

- Validation & Data
  - Request bodies validated with Zod using types from `shared/schema.ts`
  - Storage API encapsulated in `server/storage.ts` (in‑memory or replaceable back‑end)

---

## API summary (development)

- `GET /api/users` (admin)
- `PATCH /api/users/:id/role` (admin)
- `DELETE /api/users/:id` (admin)
- `GET /api/produce-lots`
- `GET /api/produce-lots/:id`
- `POST /api/produce-lots` (farmer)
- `GET /api/lots/:lotId/bids`
- `POST /api/lots/:lotId/bids` (buyer)
- `GET /api/deliveries`
- `POST /api/deliveries` (auth)
- `PATCH /api/deliveries/:id/location` (driver/admin)
- `GET /api/chat-sessions` (auth)
- `GET /api/lots/:lotId/messages` (auth, access‑controlled)
- `POST /api/lots/:lotId/messages` (auth, access‑controlled)
- `GET /api/analytics/:farmerId`
- `GET /api/trace/:qrCode`
- `POST /api/simulate-gps/:deliveryId` (admin; dev only)

> CSRF protection is enabled for state‑changing routes. Ensure a CSRF token is included by the client where required.

---

## Frontend notes

- TanStack Query is used for data fetching; defaults tuned to minimize noisy refetches in dev.
- Some charts (D3) are lazy‑loaded, and effects respect size dependencies to keep ESLint hooks clean.
- Accessibility providers/components are included (skip links, keyboard nav, etc.).

---

## Development tips & troubleshooting

- 401 spam for `/api/user`
  - In dev, if you’re not logged in, some components may mount/remount and trigger an auth check. You can safely ignore this, or gate the query on a client auth signal (e.g., Clerk’s `useUser`) or normalize the endpoint to return `200 { user: null }` when unauthenticated.

- Clerk `req.auth` deprecation
  - Newer Clerk middleware exposes `req.auth()`; a compatibility helper is included server‑side so both modes work.

- Port conflicts / proxy errors
  - Vite will try alternate ports when 5173+ are used. The API reads the port from `.api-port`. If Vite shows `ECONNREFUSED` on `/api/*`, ensure the API has started and check the printed API port.

- WebSocket auth
  - The server attempts to verify a session via the `connect.sid` cookie. Ensure you’re testing via the same origin so cookies are sent.

---

## Scripts (common)

- `npm run dev` – Start API and web dev servers together
- `npm run dev:server` – Start API only
- `npm run dev:client` – Start Vite only

These scripts rely on `scripts/ensure-port.mjs` to coordinate the API port between processes.

---

## Contributing

- Keep linting clean (ESLint v9 flat config). Stricter typing (`no-explicit-any`) may be re‑enabled incrementally.
- Prefer adding Zod schemas for new request/response types and reusing those types across FE/BE.
- For new public UI, follow accessible patterns already used (labels, keyboard nav, ARIA where necessary).

---

## Roadmap ideas

- Tighten types (replace `any` in WebSocket messages and storage API)
- Split `server/routes.ts` into feature routers
- Replace legacy session fallback as Clerk rollout completes
- Add e2e tests for bidding and delivery flows
