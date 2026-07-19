# Testing

## Goals

Protect the invariants that define Partimee: manual publish, radar-only collectors, RLS, and admin auth.

## Levels

| Level | What |
|-------|------|
| Unit | Validation schemas, slug helpers, status transitions |
| Integration | Server modules + Supabase (local or test project) |
| E2E (later) | Public browse; admin login → radar → draft → publish |

## Must-cover behaviors

1. Creating a job from `radar_posts` yields `status = draft`.
2. Collectors cannot create `published` jobs.
3. Public listing returns only `published` jobs.
4. Unauthenticated users cannot access `/admin`.
5. Non-admin authenticated users cannot access `/admin`.
6. Service Role client is not importable from client components (lint / architecture test if feasible).
7. Duplicate `(source_id, external_id)` does not create a second radar row.

## Suggested tooling (when app exists)

- Vitest or Jest for unit tests
- Playwright for E2E (after UI exists)
- Supabase local or a dedicated test project for DB tests

## Test data

- Prefer factories for `sources`, `radar_posts`, `jobs`.
- Never use production Service Role in CI against production data.

## Manual QA checklist (MVP)

- [ ] Radar ingest from an enabled source
- [ ] Reject a post
- [ ] Convert to draft
- [ ] Edit draft fields
- [ ] Publish → appears on `/` and `/jobs/[slug]`
- [ ] Archive → disappears from public
- [ ] Disable source → collector skips it

## CI (future)

- Typecheck + unit tests on PR
- E2E on main or nightly when stable
