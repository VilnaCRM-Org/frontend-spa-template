---
name: frontend-performance-accessibility
description: Use when improving frontend performance, Lighthouse, web-vitals, or a11y.
---

# Frontend Performance Accessibility

## Performance Checks

Use Lighthouse for page-level performance and best-practice validation:

```bash
make lighthouse-desktop
make lighthouse-mobile
```

Use `web-vitals` for runtime signals when adding instrumentation.

## Accessibility Checks

The binding target is **WCAG 2.2 Level AA**, defined with its definition of done and exception
process in [docs/accessibility/acceptance-standard.md](../../../docs/accessibility/acceptance-standard.md).
Read it before changing UI; the checks below are a summary, not a substitute.

- **Figma design is the source of truth.** Before modifying UI, verify the
  design spec first. Accessibility guidance applies _on top of_ the design,
  not instead of it. Do not invent UI from a11y requirements alone.
- Prefer semantic MUI components and native controls.
- Use accessible names for buttons, links, fields, dialogs, and icons.
- Keep form errors connected to their fields.
- Use Playwright role and label locators to preserve accessibility coverage.
- Check keyboard interaction for menus, dialogs, forms, and route changes: every control
  reachable and operable by keyboard in reading order, with a visible focus indicator.
- Keep contrast at 4.5:1 for text and 3:1 for large text and UI boundaries, and pointer
  targets at least 24 by 24 CSS px (2.5.8), unless a smaller target is spaced so a 24 px circle
  centred on it overlaps no other target or its circle.
- Announce changes that matter through `UILiveStatus`, never through two competing mechanisms.
- Never fix a violation with `eslint-disable`, an `axe.configure` rule removal, `test.skip`,
  `test.fixme` or an unscoped exception; add a scoped `A11Y_EXCEPTIONS` entry with a tracking
  issue only when the standard's exception process allows it.

## Rendering Rules

- Avoid layout shifts from dynamic labels, counters, and loading states.
- Keep heavy computation out of render paths.
- Memoize only when measurement or code shape shows repeated cost.
- Preserve readable contrast and focus states.

## Verification

```bash
make test-a11y   # both halves; make test-a11y-unit or make test-a11y-e2e runs one alone
make test-unit-client
make test-e2e
make test-visual
make lighthouse-desktop
make lighthouse-mobile
```

`make test-a11y` is the binding WCAG gate: `make test-a11y-unit` runs the jest-axe component
half in the dev container and `make test-a11y-e2e` runs the Playwright route and keyboard half
against the production stack. Run the subset that matches the change, then finish with
`make format` followed by `make lint`.

## Related Guides

Before applying this skill, confirm the active task against
[../AI-AGENT-GUIDE.md](../AI-AGENT-GUIDE.md) and
[../SKILL-DECISION-GUIDE.md](../SKILL-DECISION-GUIDE.md) so every relevant
skill is consulted.

## Line Length Disclosure

Before presenting changes, check changed text files for lines longer than 100 characters.
If any exist, tell the user each `path:line` and measured character count.
Treat this as disclosure, not failure, unless a project gate fails.

## Supporting Files

- [reference/lighthouse.md](reference/lighthouse.md): Lighthouse command and
  review areas.
- [reference/web-vitals.md](reference/web-vitals.md): LCP, CLS, and INP notes.
- [reference/a11y-review.md](reference/a11y-review.md): accessibility review
  checklist.
