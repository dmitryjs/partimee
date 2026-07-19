# UI specification

## Priority

**Mobile first.** Design and implement for a phone viewport, then adapt up. Desktop is a progressive enhancement, not the default.

## Surfaces

### Public

- Marketing-light, product-clear listing and job detail.
- Follow Figma exactly for public pages (`FIGMA_TO_CODE.md`).
- First viewport stays focused: brand, primary content, clear CTAs — no admin chrome.

### Admin

- Utilitarian: tables, filters, forms, status badges, primary actions.
- No Figma pixel-polish required unless a screen is later designed.
- Prefer dense, readable layouts over decoration.
- Use shadcn/ui primitives consistently.

## Routes → UI intent

| Route | Intent |
|-------|--------|
| `/` | Browse published jobs; mobile list/cards |
| `/jobs/[slug]` | Job detail; apply / external link as designed |
| `/login` | Minimal auth form |
| `/admin` | Summary counts / shortcuts |
| `/admin/jobs` | Filterable job table |
| `/admin/jobs/new` | Create form |
| `/admin/jobs/[id]` | Edit + status actions (publish / archive) |
| `/admin/radar` | Review queue; convert to draft |
| `/admin/sources` | Enable/disable sources |
| `/admin/settings` | Account / app settings |

## Component strategy

1. Use existing `components/ui` (shadcn) first.
2. Add feature components under `components/jobs` or `components/admin`.
3. Shared pieces go to `components/shared`.
4. **Do not** duplicate an existing component under a new name.
5. Client Components only for interactivity (forms, dialogs, toggles).

## Accessibility

- Semantic headings and labels.
- Focus-visible on interactive controls.
- Sufficient contrast for status colors (draft / published / rejected).

## Content rules

- Public pages never show draft or radar raw payloads.
- Admin may show source URL, raw excerpt, and conversion status.

## Motion

- Keep motion minimal on admin.
- On public, follow Figma; do not invent animations that are not in the design.
