# Partimee — Product

## What it is

Partimee is a curated marketplace for part-time jobs, project-based orders, freelance tasks, and contracts aimed at designers, developers, and product specialists.

## Core idea

Opportunities are discovered from allowed sources, reviewed by an admin, turned into drafts, edited, and published only by hand. Nothing goes live without human approval.

## Primary user flows

### Public visitor

1. Opens `/` and browses published jobs.
2. Opens `/jobs/[slug]` for details.
3. Can go to `/login` (admin entry; public account model may expand later).

### Admin

1. Collectors ingest candidate posts into `radar_posts`.
2. Admin reviews radar at `/admin/radar`.
3. Admin creates a job draft from a radar post (or from scratch at `/admin/jobs/new`).
4. Admin edits the draft at `/admin/jobs/[id]`.
5. Admin publishes manually.
6. Published job appears on public pages.

## Product principles

- **Manual publication only** — no auto-publish from collectors or schedules.
- **Curated quality** — admin controls copy, tags, and visibility.
- **Mobile-first** — public UI is designed for phones first.
- **Simple admin** — utilitarian back office; no marketing polish required.
- **Safe sourcing** — only allowlisted sources; see `SAFE_SOURCES.md` and `RADAR.md`.

## Audience

| Segment | Need |
|---------|------|
| Designers | Part-time / project / contract design work |
| Developers | Side gigs, short contracts, freelance tasks |
| Product specialists | Part-time PM / research / ops-style work |

## Out of scope (for now)

- Automatic job publication
- Multi-tenant agency workspaces
- Public user job posting without admin review
- Payments / escrow
- Messaging between applicants and employers inside the product

## Success criteria (MVP)

- Allowed sources feed `radar_posts` reliably.
- Admin can review, draft, edit, and publish.
- Public listing and job detail pages show only `published` jobs.
- Auth protects all `/admin` routes.
- Deployable via Docker to Beget with secrets in env only.
