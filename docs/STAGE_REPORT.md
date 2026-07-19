# Stage report

**Date:** 2026-07-19  
**Stage:** Admin `/admin/sources` — manage `job_sources` (no collectors / delete / import).  
**Status:** Implemented; automated checks pass; UI E2E as owner left for you.

## What was done

1. Domain types: `src/features/sources/types.ts` from `Database`.
2. Zod: `createSourceSchema`, `updateSourceSchema`, `sourceFiltersSchema`, `sourceIdSchema` (type-specific url/handle rules).
3. Server: `listSources`, `getSourceById`, `createSource`, `updateSource`, `toggleSourceActive` — `requireAdmin` + explicit owner/admin for writes; no Service Role.
4. Actions: create (redirect to detail), update, toggle — only async exports from `"use server"`.
5. UI: list with filters/pagination, new, detail (edit for owner/admin, read-only for editor), form + active toggle.
6. Docs: `SAFE_SOURCES.md`, `PROJECT_STRUCTURE.md`, this report.

## Files

- `src/features/sources/{types,schema,source-form,source-active-toggle}.*`
- `src/server/sources/index.ts`
- `src/app/admin/sources/{page,loading,actions,action-state,new/page,[id]/page}.*`
- `src/app/admin/layout.tsx` (nav link)
- `docs/{SAFE_SOURCES,PROJECT_STRUCTURE,STAGE_REPORT}.md`

## Checks

| Check | Result |
|-------|--------|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm run build` | Pass |
| Service Role in sources | Not used |
| Collectors / delete in sources module | Absent |
| Editor write blocked in server | `assertCanManageSources` + RLS |
| Zod: manual / rss / telegram / website rules | Pass (unit) |

## Manual checks

| Check | Result |
|-------|--------|
| Create manual source (UI) | Not run in this session (need logged-in browser) |
| RSS without URL rejected | Pass (Zod unit) |
| Telegram without url/handle rejected | Pass (Zod unit) |
| Edit saves (UI) | Not run in this session |
| Toggle only `is_active` | Pass (code: update `{ is_active }` only) |
| Editor cannot write | Pass (server assert); live editor user N/A |
| Filters / pagination (UI) | Not run in this session |

## Risks

| Risk | Note |
|------|------|
| No collectors | `is_active` is allowlist only |
| Editor account | Live editor denial needs a second user |
| Delete still possible via SQL/RLS | Not exposed in UI/actions |

## Next stage (suggested)

Manual import + keyword detector (still no full collectors / Telegram / RSS fetch unless requested).
