# Project structure

```
Partimee/
├── docs/
├── src/
│   ├── proxy.ts
│   ├── app/
│   │   ├── login/
│   │   └── admin/
│   │       ├── layout.tsx
│   │       ├── jobs/
│   │       ├── radar/
│   │       └── sources/
│   │           ├── page.tsx              # list + filters + pagination
│   │           ├── loading.tsx
│   │           ├── actions.ts            # create / update / toggle
│   │           ├── action-state.ts
│   │           ├── new/page.tsx
│   │           └── [id]/page.tsx
│   ├── features/
│   │   ├── auth/login-form.tsx
│   │   ├── jobs/
│   │   ├── radar/
│   │   └── sources/
│   │       ├── types.ts
│   │       ├── schema.ts
│   │       ├── source-form.tsx
│   │       └── source-active-toggle.tsx
│   ├── lib/
│   ├── server/
│   │   ├── auth/
│   │   ├── errors.ts
│   │   ├── jobs/index.ts
│   │   ├── radar/index.ts
│   │   └── sources/index.ts
│   └── types/database.ts
└── supabase/
```

## Folder responsibilities

| Path | Responsibility |
|------|----------------|
| `src/app/admin/jobs` | Admin jobs UI routes |
| `src/app/admin/radar` | Radar review queue + convert route |
| `src/app/admin/sources` | Allowlisted `job_sources` CRUD (no delete / no collectors) |
| `src/app/admin/sources/actions.ts` | Server Actions → `server/sources` |
| `src/features/sources/*` | Source types, Zod schemas, form, active toggle |
| `src/server/jobs` | Authorized job mutations (RLS, no Service Role) |
| `src/server/radar` | Authorized radar list/review/convert (RLS; convert via RPC only) |
| `src/server/sources` | Authorized source list/create/update/toggle; owner/admin writes only |
| `src/types/database.ts` | Generated — do not edit by hand |

## Naming

- Prefer kebab-case for route segments.
- Prefer PascalCase for React components.
- Prefer camelCase for functions.
- Avoid barrel files that hide Service Role.
- Do not export non-async values from `"use server"` files.

## What not to add

- Client-side Supabase calls for jobs/radar/sources.
- Form libraries (react-hook-form, etc.).
- Hand-written copies of `database.ts`.
- `middleware.ts` (use `src/proxy.ts`).
- Direct `jobs` insert or `converted_job_id` update from the radar convert path (use RPC).
- Source delete UI or collector run buttons in this stage.
