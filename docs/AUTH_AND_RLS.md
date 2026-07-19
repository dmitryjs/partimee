# Auth and RLS

## Goals

- Only staff in `admin_users` use the admin UI and staff APIs under RLS.
- Anonymous users can read **published** jobs only.
- Service Role is server-only and never shipped to the browser.
- RLS stays enabled on all application tables.

## Authentication vs authorization

| Layer | Question | Where |
|-------|----------|--------|
| **Authentication** | Is there a valid logged-in user? | Proxy (`getClaims`) + server `getUser()` |
| **Authorization** | Is this user staff (`admin_users`)? | Server only: `getCurrentAdmin` / `requireAdmin` / login action |

Proxy **authenticates** (session cookies). Admin layout **authorizes** (role row). Never collapse these into Proxy DB lookups.

## App login flow (email + password)

```
/login
  → server action login()
  → signInWithPassword (anon server client)
  → getUser()
  → SELECT own row from admin_users (RLS)
  → if missing: signOut + error «Нет доступа к админке»
  → if ok: redirect /admin
```

- No public registration, OAuth, magic link, or password reset in the app.
- First owner is created manually in Supabase (see below).
- Successful login always redirects to `/admin` (no open redirect from form/`next`).

## Proxy (`src/proxy.ts` + `src/lib/supabase/proxy.ts`)

Responsibilities:

1. Create Supabase SSR client from request cookies (`getAll` / `setAll` only).
2. Call `auth.getClaims()` to refresh/validate the JWT (no `getSession()` for identity).
3. If path starts with `/admin` and there is **no** verified user → redirect to `/login?next=<internal path>`.
4. Pass authenticated users through (even non-staff — layout decides).

Must **not**:

- Use Service Role
- Read `admin_users`
- Contain business/authorization logic beyond “has user?”

Matcher excludes `_next/static`, `_next/image`, `favicon.ico`, and common image extensions.

## Admin layout guard

`src/app/admin/layout.tsx` (Server Component) calls `requireAdmin()` **before** rendering children.

| Case | Result |
|------|--------|
| No session | `redirect('/login')` |
| Session but no `admin_users` row | `redirect('/login?error=not_admin')` |
| Staff | Render shell (brand, email, role, logout) + children |

Do not rely on Proxy alone. Do not guard with client `useEffect`.

## Server auth helpers (`src/server/auth`)

| Function | Behavior |
|----------|----------|
| `getCurrentUser()` | `auth.getUser()` → `User \| null` |
| `getCurrentAdmin()` | user + own `admin_users` (`user_id`, `role`) or null |
| `requireAdmin()` | admin or redirect as above |

No Service Role. No global caching of these results.

## `/login` edge cases

| State | UI |
|-------|-----|
| Anonymous | Email/password form |
| Authenticated staff | `redirect('/admin')` |
| Authenticated non-staff | Message «Нет доступа к админке» + logout (no admin entry, no loop) |

## Logout

Server action `logout()` → `signOut()` → `redirect('/login')`. After logout, `/admin` is closed by Proxy + layout.

## Role matrix (database RLS)

| Actor | `jobs` | `radar_posts` | `job_sources` | `admin_users` |
|-------|--------|---------------|---------------|---------------|
| `anon` | SELECT published only | — | — | — |
| `authenticated` (not staff) | SELECT published only | — | — | SELECT own row only |
| `editor` | SELECT all; INSERT; UPDATE | SELECT; UPDATE (`status`, `converted_job_id`) | SELECT | SELECT own |
| `admin` | same as editor + DELETE | same as editor + INSERT + DELETE | SELECT + INSERT + UPDATE + DELETE | SELECT own |
| `owner` | same as admin | same as admin | same as admin | SELECT all; INSERT; UPDATE; DELETE |
| Service Role (server) | full (bypasses RLS) | full | full | full |

Staff = row in `admin_users` (`is_admin()`).  
`is_owner_or_admin()` = `owner` \| `admin`.  
`is_owner()` = `owner`.

## Helper functions (SQL)

SECURITY DEFINER, `STABLE`, `search_path = ''`:

- `current_admin_role()`, `is_admin()`, `is_owner_or_admin()`, `is_owner()`

`REVOKE EXECUTE FROM PUBLIC`; `GRANT EXECUTE TO authenticated` only. Policies use these helpers (no recursive policy reads of `admin_users`).

## First owner

1. Create user in Supabase Auth (Dashboard).
2. Insert: `insert into public.admin_users (user_id, role) values ('<uuid>', 'owner');`  
   (SQL editor / service role — bootstrap only.)

See `supabase/seed.sql`. No email auto-promote.

**Ops status:** migration applied on cloud Supabase; first owner created manually.

## Client vs server keys

| Key | Surfaces |
|-----|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + server |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only (`src/lib/supabase/admin.ts`) — **not** used in login/guard |

### Service Role warning

Never expose to the client or use in Proxy / login / `requireAdmin`. Collectors only (later).

## Forbidden patterns

```ts
// BAD
createClient(url, process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY)
await supabase.auth.getSession() // for auth decisions
// Proxy querying admin_users
```

## Checklist

- [x] Proxy refreshes cookies via `getClaims`
- [x] Admin layout server authorization via `admin_users`
- [x] Login checks staff row then redirects `/admin`
- [x] Non-staff cannot use admin UI
- [ ] Collectors / job CRUD (later)
