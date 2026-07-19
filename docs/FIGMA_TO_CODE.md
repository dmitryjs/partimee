# Figma → Code

## Rule

Implement public UI **from Figma**. Do not invent alternate layouts, colors, spacing, or typography for designed screens.

Admin screens without Figma use utilitarian shadcn patterns (`UI_SPEC.md`).

## Workflow

1. Open the target Figma frame / node.
2. Capture design context (MCP / export / handoff) for that node.
3. Map design tokens to Tailwind / CSS variables already in the project.
4. Prefer existing components (`components/ui`, `shared`, `jobs`).
5. Build missing pieces only when nothing reusable matches.
6. Verify mobile viewport first, then larger breakpoints from the design.

## Mapping checklist

| Design | Code |
|--------|------|
| Color styles | CSS variables / Tailwind theme |
| Text styles | Tailwind typography / font setup |
| Buttons / inputs | `components/ui/*` |
| Job card | `components/jobs/*` |
| Spacing / grid | Match Figma spacing; no “close enough” freestyle |

## Allowed deviations

- Technical necessities: loading, empty, error states not in Figma — keep them visually quiet and on-brand.
- Accessibility: add labels / focus rings without changing the designed composition.
- Content overflow: truncate or wrap as needed without redesigning the layout.

## Forbidden

- Redesigning because “it looks better”.
- Adding cards, badges, or hero overlays not present in Figma.
- Creating a second button / card component when one already exists.
- Implementing desktop-only and “shrinking” later — start from mobile frames.

## Handoff artifacts

When a screen is implemented, note in the PR:

- Figma file + node id / link
- Components reused vs newly added
- Any approved deviation (with reason)
