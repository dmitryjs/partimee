# Architecture

## Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| UI kit | shadcn/ui |
| Backend / DB | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Deploy | Docker on Beget, Next.js `standalone` output |

## Architectural invariants

1. **Server Components by default.** Use Client Components only for state, events, or browser APIs.
2. **Client Components only when needed** — no `"use client"` for data fetching alone.
3. **Public and admin are separated** via route groups / route trees (`(public)` vs `admin`).
4. **Database access lives in a server-only layer** (`src/server/**`, `src/lib/supabase/**` used from server).
5. **Service Role never runs on the client.**
6. **RLS stays on.** Never disable Row Level Security.
7. **Jobs are never published automatically.**
8. **Collectors may only create `radar_posts`.**
9. **Creating a job from a radar post always yields `draft`.**
10. **UI follows Figma** — no freestyle redesign.
11. **Reuse existing components first.**
12. **No duplicate components.**
13. **Mobile is the primary viewport.**
14. **Deploy via Docker + Next.js standalone.**
15. **Secrets only in environment variables.**

## High-level flow

```
Allowed sources
      │
      ▼
 Collectors (server)
      │  insert only
      ▼
 radar_posts
      │
      ▼
 Admin review (/admin/radar)
      │  create draft job
      ▼
 jobs (status = draft)
      │
      ▼
 Admin edit + manual publish
      │
      ▼
 jobs (status = published)
      │
      ▼
 Public pages (/ , /jobs/[slug])
```

## Route map

### Public

| Path | Purpose |
|------|---------|
| `/` | Job listing (published only) |
| `/jobs/[slug]` | Job detail |
| `/login` | Auth entry |

### Admin

| Path | Purpose |
|------|---------|
| `/admin` | Dashboard / overview |
| `/admin/jobs` | Jobs list |
| `/admin/jobs/new` | Create job |
| `/admin/jobs/[id]` | Edit job |
| `/admin/radar` | Review radar posts |
| `/admin/sources` | Manage allowlisted sources |
| `/admin/settings` | App / account settings |

Admin is utilitarian: clear tables, forms, actions. No pixel-perfect marketing design required.

## Application layers

```
src/app/          → routes, layouts, thin page composition
src/components/   → UI (shadcn, shared, jobs, admin)
src/features/     → feature-facing helpers / UI composition
src/server/       → mutations, queries, collectors (server-only)
src/lib/          → supabase clients, validation, utils
src/types/        → shared TypeScript types
```

### Rules of dependency

- `app` may call `server`, `features`, `components`, `lib`, `types`.
- `features` may call `components`, `lib`, `types` — not raw DB with Service Role.
- `server` owns DB writes/reads and collector logic.
- `components` must not import Service Role clients or collector code.
- Prefer Server Components → `server/*` → Supabase.

## Data access

| Client | Where | Use |
|--------|-------|-----|
| Anon / user (SSR) | Server Components, Route Handlers with user session | Public reads; authenticated admin under RLS |
| Browser client | Client Components (auth UI only when needed) | Session; never Service Role |
| Service Role | Server only (collectors, privileged jobs) | Bypass RLS only when intentionally required and documented |

## Auth boundary

- `/admin/**` requires an authenticated admin user (role checked via DB / claims — see `AUTH_AND_RLS.md`).
- Public routes read only published jobs under RLS.

## Collectors

- Run on the server (cron / scheduled job / admin-triggered API).
- Write **only** to `radar_posts` (and related source metadata if needed).
- Must not insert or update `jobs` to `published`.
- Must respect allowlisted sources (`SAFE_SOURCES.md`).

## Deployment shape

- Next.js `output: 'standalone'`.
- Docker image runs the standalone server.
- Env vars injected at runtime on Beget.
- No secrets in the repo or image layers.

## Non-goals of this architecture stage

- No app scaffolding beyond docs/rules.
- No database migrations applied yet.
- No page implementations.
- No dependency installation in this stage.
