# Database

PostgreSQL via Supabase. Initial migration: `supabase/migrations/20260718220000_initial_schema.sql`.

Migrations are **not** applied to a remote project in the scaffold/docs stages — apply locally or in a controlled environment when ready.

## Entities

| Table | Purpose |
|-------|---------|
| `jobs` | Curated vacancies (`draft` → `published` → `archived`) |
| `job_sources` | Allowlisted ingestion sources |
| `radar_posts` | Candidate posts awaiting review |
| `admin_users` | Maps `auth.users` → staff role (`owner` / `admin` / `editor`) |

## Enums

| Enum | Values |
|------|--------|
| `employment_type` | `part_time`, `project`, `freelance`, `contract`, `internship` |
| `work_format` | `remote`, `hybrid`, `office`, `unknown` |
| `job_level` | `intern`, `junior`, `middle`, `senior`, `lead`, `any` |
| `job_status` | `draft`, `published`, `archived` |
| `job_source_type` | `telegram`, `rss`, `website`, `email`, `manual` |
| `radar_post_status` | `new`, `skipped`, `converted`, `duplicate` |
| `admin_role` | `owner`, `admin`, `editor` |

## Tables

### `jobs`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | `gen_random_uuid()` |
| `title` | text | required, non-blank |
| `slug` | text | required, unique, non-blank |
| `company` | text | required, non-blank |
| `description` | text | required |
| `employment_type` | `employment_type` | required |
| `work_format` | `work_format` | default `unknown` |
| `location` | text | nullable |
| `budget_min` / `budget_max` | numeric | nullable, ≥ 0; max ≥ min when both set |
| `budget_currency` | text | nullable |
| `skills` | text[] | default `{}` |
| `level` | `job_level` | default `any` |
| `apply_url` / `source_url` / `source_name` | text | nullable; URL shape validated in app |
| `status` | `job_status` | default `draft` |
| `published_at` | timestamptz | required when `status = published` |
| `expires_at` | timestamptz | nullable |
| `created_at` / `updated_at` | timestamptz | `updated_at` via trigger |

### `job_sources`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `type` | `job_source_type` | |
| `title` | text | non-blank |
| `url` / `handle` | text | nullable |
| `is_active` | boolean | default true |
| `last_checked_at` / `last_error` | | collector telemetry |
| `created_at` / `updated_at` | timestamptz | |

Secrets for sources stay in **environment variables**, not in this table.

### `radar_posts`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `source_id` | uuid FK → `job_sources` | `ON DELETE SET NULL` |
| `external_id` | text | nullable source-native id |
| `source_url` | text | nullable |
| `raw_text` | text | non-blank |
| `content_hash` | text | non-blank; dedup key with source |
| `detected_*` | various | optional heuristics |
| `confidence` | numeric | nullable, 0–1 |
| `status` | `radar_post_status` | default `new` |
| `converted_job_id` | uuid FK → `jobs` | required when `status = converted` |
| `published_at` | timestamptz | source timestamp if known |
| `created_at` / `updated_at` | timestamptz | |

### `admin_users`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid PK | |
| `user_id` | uuid UNIQUE | FK → `auth.users` `ON DELETE CASCADE` |
| `role` | `admin_role` | default `editor` |
| `created_at` | timestamptz | |

## Relationships

```
auth.users 1──1 admin_users
job_sources 1──* radar_posts
jobs 1──0..1 radar_posts (via converted_job_id, unique when set)
```

## Deduplication

`content_hash` is **not** globally unique across sources — the same vacancy may appear in several feeds and can be marked `duplicate` in the queue.

Partial unique indexes on `radar_posts`:

1. `(source_id, external_id)` when both are not null  
2. `(source_id, content_hash)` when `source_id` is not null and `external_id` is null  
3. `(converted_job_id)` when not null (one radar row per converted job)

## Status rules

- Collectors insert `radar_posts` (typically `status = new`) via **Service Role**.
- Converting radar → job **always** creates `jobs.status = draft`.
- `published` is set **only** by an explicit application action (sets `published_at`).
- No DB trigger auto-changes `status` or `published_at`.
- Public reads only `status = published` (enforced by RLS).

## Indexes

- `jobs`: `(status, published_at DESC)`, `employment_type`, `work_format`, `level`, `expires_at`, GIN(`skills`)
- `job_sources`: `is_active`, `type`
- `radar_posts`: `(status, created_at DESC)`, `(source_id, created_at DESC)`, `converted_job_id`, `content_hash` + partial uniques above
- `admin_users`: `user_id` (unique), `role`

No full-text search / `pg_trgm` in the initial migration.

## Triggers

- `public.set_updated_at()` on `BEFORE UPDATE` for `jobs`, `job_sources`, `radar_posts`.

## Soft rules

- Prefer `archived` over hard-delete for public-facing jobs.
- Do not expose `raw_text` / detection fields on public pages.
- Do not store API keys in tables.

## RPC: `convert_radar_post_to_job`

Migration: `supabase/migrations/20260718234027_radar_conversion_rpc.sql`.

### Signature

```sql
public.convert_radar_post_to_job(
  p_radar_post_id uuid,
  p_title text,
  p_slug text,
  p_company text,
  p_description text,
  p_employment_type public.employment_type,
  p_work_format public.work_format,
  p_location text,
  p_budget_min numeric,
  p_budget_max numeric,
  p_budget_currency text,
  p_skills text[],
  p_level public.job_level,
  p_apply_url text,
  p_source_url text,
  p_source_name text,
  p_expires_at timestamptz
) RETURNS uuid
```

Returns the created **job id**.

### Security & grants

- `SECURITY DEFINER` with `SET search_path = ''`
- Fully qualified `public.*` names; no dynamic SQL
- Staff check: `auth.uid()` + `public.current_admin_role()` ∈ `{owner, admin, editor}`
- `REVOKE ALL … FROM PUBLIC`
- `REVOKE EXECUTE … FROM anon`
- `GRANT EXECUTE … TO authenticated` only

### Behavior

- Locks radar row (`FOR UPDATE`); requires `status = new` and null `converted_job_id`
- Inserts `jobs` with forced `status = draft`, `published_at = null`
- Updates radar to `converted` + `converted_job_id`
- Slug conflicts → safe error; radar remains `new` (transaction rollback)
- Does not set `radar_posts.published_at`; does not auto-publish

## TypeScript types

Types are generated from the **cloud** Supabase schema into `src/types/database.ts`.

- **Do not edit `database.ts` by hand.**
- Regenerate after schema changes (requires `npx supabase login` or `SUPABASE_ACCESS_TOKEN`):

```bash
npx supabase gen types typescript --project-id ibcfczqghghetnqjhfvn --schema public > src/types/database.ts
```

On Windows PowerShell, prefer piping through Node to avoid UTF-16 redirection:

```bash
npx supabase gen types typescript --project-id ibcfczqghghetnqjhfvn --schema public | node -e "let s='';process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>require('fs').writeFileSync('src/types/database.ts',s))"
```

Domain aliases for jobs live in `src/features/jobs/types.ts` and are derived from `Database`.

After applying the RPC migration in cloud, regenerate types so the function appears under `Database['public']['Functions']`.
