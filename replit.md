# RPA Onboarding Dashboard

Système RPA autonome d'automatisation du provisionnement et de la fermeture de comptes utilisateurs sur des plateformes SaaS hétérogènes (email, stockage, messagerie).

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, exposed at /api)
- `pnpm --filter @workspace/rpa-dashboard run dev` — run the frontend dashboard (port 23164, exposed at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, TailwindCSS v4, TanStack Query, Wouter
- API: Express 5, Drizzle ORM, Zod validation
- DB: PostgreSQL + Drizzle ORM
- RPA Engine: Node.js fetch-based automation (no browser install required)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/` — DB tables: users, platforms, tasks, logs
- `artifacts/api-server/src/routes/` — REST handlers (users, platforms, tasks, logs, dashboard, mock)
- `artifacts/api-server/src/lib/rpa-engine.ts` — RPA automation engine
- `artifacts/api-server/src/routes/mock.ts` — Mock SaaS platforms (MailAdmin, CloudStorage, TeamChat)
- `artifacts/rpa-dashboard/src/pages/` — Frontend pages (home, users, users-new, tasks, task-detail, platforms)

## Architecture decisions

- RPA engine uses HTTP requests to mock platform endpoints instead of a headless browser — works reliably in serverless/Replit environments without browser download.
- Mock platforms are real HTML admin pages served at `/api/mock/{type}/admin` — visually accessible in browser for jury demonstration.
- Tasks run asynchronously via `setImmediate` — API responds immediately, robot runs in background.
- Frontend polls task/log endpoints every 2 seconds while a task is `running` or `queued` — simulates real-time log streaming without SSE complexity.
- All 3 platforms (email, storage, messaging) are seeded in the DB at startup; the RPA engine iterates over all active platforms automatically.

## Product

- **Dashboard**: Stats (total users, active workflows, completed/failed tasks) + live telemetry terminal feed
- **Users**: Create/offboard users with one click — triggers the RPA automation robot
- **Tasks**: Live progress tracking of onboarding/offboarding workflows per platform
- **Task Detail**: Full step-by-step log viewer showing every action the robot took
- **Platforms**: MailAdmin Pro, CloudStorage Admin, TeamChat Admin — each with a real admin HTML page

## Mock Platforms (for jury demo)

- `GET /api/mock/email/admin` — MailAdmin Pro admin page
- `GET /api/mock/storage/admin` — CloudStorage Admin page
- `GET /api/mock/messaging/admin` — TeamChat Admin page
- `POST /api/mock/{type}/create` — Robot creates account (called by RPA engine)
- `POST /api/mock/{type}/delete` — Robot deletes account (called by RPA engine)

## Gotchas

- `INTERNAL_BASE_URL` env var controls how the RPA engine calls mock platforms. Defaults to `http://localhost:80` (the shared proxy).
- Platforms seed is idempotent (ON CONFLICT DO NOTHING) — safe to re-run.
- Always run codegen after OpenAPI spec changes: `pnpm --filter @workspace/api-spec run codegen`

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
