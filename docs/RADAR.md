# Radar

## Purpose

Radar is the ingestion and review pipeline for potential opportunities before they become curated jobs.

## Pipeline

1. **Collect** from allowlisted sources (`SAFE_SOURCES.md`).
2. **Store** as `radar_posts` (never as published jobs).
3. **Review** in `/admin/radar`.
4. **Convert** to a job **draft** via atomic RPC (or skip / mark duplicate).
5. **Edit & publish** manually in `/admin/jobs/[id]`.

## Server layer

`src/server/radar/index.ts` (`import "server-only"`). All functions call `requireAdmin()`, use the ordinary authenticated Supabase server client (RLS), and never use Service Role.

| Function | Behavior |
|----------|----------|
| `listRadarPosts` | Filters: `status`, `query`, `source_id`, `limit`/`offset`. Sort `created_at desc`. Returns list items with text **preview** (not full `raw_text`) + source `{id,title,type}` and `count`. |
| `getRadarPostById` | Full post + source; `null` if missing. |
| `skipRadarPost` | Only `status = new` → `skipped`. Does not touch `raw_text` / detected fields. |
| `markRadarPostDuplicate` | Only `status = new` → `duplicate`. No job created. |
| `convertRadarPostToDraft` | Validates input; requires `new`; generates slug via `createSlug()` (up to 3 retries on conflict); calls RPC `convert_radar_post_to_job` only — no separate `jobs` insert or `converted_job_id` update. |

## Admin routes

| Route | Role |
|-------|------|
| `/admin/radar` | Queue: preview, source, detected fields, confidence, status, date, actions. URL filters: `status`, `query`, `page`. |
| `/admin/radar/[id]/convert` | Prefill form from detected data + `raw_text`; convert to draft. `notFound` if missing; form disabled if status ≠ `new`. |

## Server Actions

`src/app/admin/radar/actions.ts` (only async function exports):

| Action | Result |
|--------|--------|
| `skipRadarPostAction` | Skip + `revalidatePath('/admin/radar')` |
| `markRadarPostDuplicateAction` | Duplicate + revalidate |
| `convertRadarPostAction` | Convert via server layer → redirect `/admin/jobs/[jobId]` |

Shared UI state lives in `action-state.ts` (not exported from `"use server"`).

## Convert form

`src/features/radar/convert-radar-form.tsx` → `convertRadarPostAction`.

Prefill:

- `title` ← `detected_role`
- `company` ← `detected_company`
- `description` ← `raw_text`
- `employment_type` ← `detected_employment_type` if set (else user chooses)
- `source_url` / `source_name` ← post / source title
- `work_format` = `unknown`, `level` = `any`
- `skills` ← `detected_keywords`

Does not send `status`, `slug`, `published_at`, or `converted_job_id`. Button label: **«Создать черновик»**.

## Conversion (atomic RPC)

Function: `public.convert_radar_post_to_job(...)` → `uuid` (new job id).

In one database transaction (single RPC call):

1. Verify `auth.uid()` and staff role (`owner` / `admin` / `editor`) via `current_admin_role()`.
2. Lock the radar row with `SELECT … FOR UPDATE`.
3. Require `status = new` and `converted_job_id IS NULL`.
4. Insert into `jobs` with **`status = draft`** and **`published_at = null`** (forced; not accepted as parameters).
5. Update that radar row: `status = converted`, `converted_job_id = <new job id>`.
6. Return the job id.

| Rule | Behavior |
|------|----------|
| Parallel convert of the same post | Second caller fails (`Radar post already processed`); no double job |
| Slug already taken | Error; radar stays `new` (rollback); app retries with a new slug |
| Repeat convert | Forbidden once not `new` / already linked |
| Auto-publish | Never — publication remains a separate manual admin action |

Safe exception messages: `Access denied`, `Radar post not found`, `Radar post already processed`, `Slug already taken`.

## Status transitions

| From | Action | To |
|------|--------|-----|
| `new` | Skip | `skipped` |
| `new` | Duplicate | `duplicate` |
| `new` | Convert (RPC) | `converted` (+ `converted_job_id`) |

Processed posts cannot be converted again.

## Collector rules

- Run only on the server (`src/server/collectors`).
- May create/update **`radar_posts` only** (and read `job_sources`).
- Must not set `jobs.status` to `published`.
- Must not insert published jobs; conversion to draft goes through the RPC / admin path.
- Idempotent on `(source_id, external_id)` / content_hash rules in `DATABASE.md`.
- Respect `job_sources.is_active`.

## Radar post statuses

| Status | Meaning |
|--------|---------|
| `new` | Awaiting review / eligible for conversion |
| `skipped` | Not suitable |
| `converted` | Linked to a job via `converted_job_id` |
| `duplicate` | Same opportunity seen elsewhere in the queue |

## Admin list actions

| Status | UI |
|--------|-----|
| `new` | Skip (confirm), Duplicate (confirm), «Создать вакансию» → convert page |
| `converted` | Link to created job |
| other | No actions |

## Scheduling

- Prefer cron / scheduled server job or protected admin “Run collectors” action.
- Rate-limit requests to sources.
- Soft-fail per source; never recover by publishing jobs.
