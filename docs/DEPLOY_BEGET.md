# Deploy on Beget (Docker)

## Target shape

- Next.js with `output: 'standalone'`.
- Multi-stage Dockerfile: build → copy standalone output → run Node server.
- Secrets provided at runtime via environment variables.
- Hosting on Beget using Docker (container or Compose).

## This stage

Documentation only. Do **not** configure production deploy yet. No Dockerfile is required until the Next.js app exists.

## Planned steps (future)

1. Bootstrap Next.js app with TypeScript, Tailwind, shadcn.
2. Set `output: 'standalone'` in `next.config`.
3. Add `Dockerfile` + optional `docker-compose.yml`.
4. Build image locally; smoke-test container.
5. Push image or build on server per Beget workflow.
6. Set env vars on the host (`ENVIRONMENT.md`).
7. Point domain / reverse proxy to the container port.
8. Verify `/`, `/login`, and admin auth against production Supabase.

## Docker expectations

- Non-root user when practical.
- `NODE_ENV=production`.
- Do not copy `.env*` into the image.
- Healthcheck against HTTP (e.g. `/` or a dedicated `/api/health` later).

## Standalone notes

- Copy `.next/standalone`, `.next/static`, and `public` as required by Next.js standalone docs.
- Listen on `0.0.0.0` and the port Beget expects.

## Rollback

- Keep previous image tag.
- Env-only config changes should not require rebuild when possible.

## Out of scope for now

- CI/CD pipelines
- Automatic collector cron on the host (document when added)
- Database hosting on Beget (Supabase remains the DB)
