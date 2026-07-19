# Environment

## Rules

- All secrets live in **environment variables** (or a secret manager that injects env).
- Never commit `.env`, service role keys, or source API keys.
- Prefer a committed `.env.example` with empty/placeholder values once the app is bootstrapped.

## Expected variables

### Public (safe to expose to the browser)

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |

### Server secrets

| Variable | Purpose |
|----------|---------|
| `SUPABASE_SERVICE_ROLE_KEY` | Service Role — server only |
| `SUPABASE_JWT_SECRET` | Optional; only if needed for custom verification |

### App / deploy

| Variable | Purpose |
|----------|---------|
| `NODE_ENV` | `production` / `development` |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL |
| `COLLECTOR_CRON_SECRET` | Shared secret to protect collector HTTP trigger (if used) |

### Per-source secrets (examples)

| Variable | Purpose |
|----------|---------|
| `SOURCE_<SLUG>_API_KEY` | API key for a specific allowlisted source |

Name source secrets consistently; do not put them in the database.

## Local development

1. Copy `.env.example` → `.env.local` (when available).
2. Fill Supabase keys from the project dashboard.
3. Never enable Service Role in client code paths.

## Production (Beget)

- Inject env into the Docker runtime / host — not baked into the image.
- Rotate Service Role and collector secrets if leaked.
- Confirm `NEXT_PUBLIC_*` values point at the correct project.

## Checklist

- [ ] No secrets in git history
- [ ] Service Role absent from any `NEXT_PUBLIC_*` name
- [ ] Docker compose / host env documented in `DEPLOY_BEGET.md`
