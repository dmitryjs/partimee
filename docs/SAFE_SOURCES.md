# Safe sources

## Principle

Only **explicitly allowlisted** sources may be collected. No open-ended scraping of arbitrary sites.

## Allowlist model

- Each source is a row in `job_sources` with `is_active`.
- Collectors (future) load active sources from the DB.
- Adding or enabling a source is an intentional admin decision at `/admin/sources`.
- **Turning `is_active` on or off does not start import** — it only marks whether collectors may use the source later.

## Stored fields

| Field | Purpose |
|-------|---------|
| `title` | Human label |
| `type` | `telegram` \| `rss` \| `website` \| `email` \| `manual` |
| `url` | Feed / page URL (http/https) when required |
| `handle` | Channel handle, email address, etc. |
| `is_active` | Allowlist flag for future collectors |
| `last_checked_at` / `last_error` | Collector telemetry (read-only in admin UI; not editable from forms) |

Secrets for APIs stay in **environment variables**, never in this table.

## Source types (admin)

| Type | Required contact | Notes |
|------|------------------|-------|
| `telegram` | `url` **or** `handle` | No Telegram API in this stage |
| `rss` | `url` | No RSS fetch yet |
| `website` | `url` | No scraping yet |
| `email` | optional; `handle` may be an email | No email import yet |
| `manual` | none | For hand-curated allowlist rows |

## Who may change sources

| Role | Read | Create / update / toggle |
|------|------|--------------------------|
| `owner` / `admin` | yes | yes (server-enforced) |
| `editor` | yes | no |
| Delete | — | **not exposed** in this stage |

## Before enabling a source

- [ ] Legal / ToS allows automated fetching at the planned rate
- [ ] Attribution / linking requirements understood
- [ ] No login wall scraping / CAPTCHA bypass
- [ ] Rate limits defined
- [ ] Secrets (if any) stored only in environment variables
- [ ] `url` / `handle` / `type` documented in the source row

## Forbidden

- Scraping sites that prohibit bots
- Credential stuffing or bypassing paywalls
- Collecting personal data beyond what is needed for a job lead
- Storing API keys in the database or git
- Using radar to auto-post to public Partimee pages
- Treating toggle/`is_active` as “run collector now”

## Operational hygiene

- Identify the client with a clear User-Agent when collectors exist.
- Cache / ETag when the source supports it.
- Disable a source immediately if it returns hostile responses or ToS changes.
- Prefer official APIs over HTML scraping.

## Relation to product

Safe sourcing protects the brand and keeps the radar feed reviewable. Quality still depends on **manual** publication after review.
