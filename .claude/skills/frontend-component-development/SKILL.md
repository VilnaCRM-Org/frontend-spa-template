---
name: frontend-component-development
description: Use when building or changing React components, hooks, forms, or feature UI.
---

# Frontend Component Development

## Stack

Use React 19, TypeScript, MUI v9, Emotion, Zustand, React Router v8 and
`react-i18next` patterns already present in the repo. Add `react-hook-form`
only when a feature first needs form state.

## Workflow

1. Find the owning module or shared component boundary.
2. Read nearby components, hooks, i18n files, and tests.
3. Look for an existing kit component first: `src/components/ui-*` and the toolkit seams and
   keep-local register in [`docs/ui-toolkit.md`](../../../docs/ui-toolkit.md).
4. If the kit lacks a component or variant that several modules can share, build it there, with
   its unit and accessibility tests, before the page that uses it. Keep UI that only one feature
   uses inside that feature. Compose pages from these components, not one-off markup.
5. Add or update the colocated `.stories.tsx` in the same change, with a story for each variant
   and for each state the component has, such as idle, loading and error.
6. Add or update tests before behavior changes when practical.
7. Keep UI copy in `en.json` and `uk.json`.
8. Verify with formatting, focused tests, and lint.

## Component Rules

- Reusable components belong in `src/components` and use a `UI` prefix.
- Feature components stay inside their owning module/feature.
- Use MUI components and theme tokens before custom CSS.
- Use Emotion styles that are stable and scoped.
- Use icons from `@mui/icons-material` when an icon exists.
- Keep button labels and form errors translated.
- Keep data fetching and mutation side effects out of presentational components.

## Data and State

Follow [`docs/state-architecture.md`](../../../docs/state-architecture.md) (ADR-002):

- **Server state** lives behind an `@injectable()` repository in the feature's
  `repositories/` folder that receives `HttpsClient` through
  `@inject(HTTP_TOKENS.HttpsClient)`. A feature hook reaches it through `useService` or a
  `stores/` loader (`src/modules/example/features/example-list/stores/index.ts`); list-shaped
  reads wrap it in `useAsyncList`, while detail or mutation features use operation-specific
  hooks. Components never import the HTTP client or a repository.
- **Client/UI state** lives in a Zustand store created with `create<State>()(…)` in a
  `use-*-store.ts` hook file and is read through a selector hook, so a consumer re-renders
  only when its slice changes.
- **DI**: a `.tsx` component resolves a behavioral collaborator only through
  `useService(TOKENS.X)` from `@/providers/di` (issue #128); register the class and its
  token in the owning area's `di.ts` / `tokens.ts` first. A new area also adds its registrar
  to `src/config/dependency-injection-config.ts`, or `useService` throws at runtime.

## Verification

```bash
make format
make test-unit-client
make lint
```

For visible layout changes, also run:

```bash
make test-visual
```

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

- [examples/mui-feature-component.md](examples/mui-feature-component.md): MUI
  feature component example.
- [examples/localized-form.md](examples/localized-form.md): form and i18n
  example.
- [reference/module-structure.md](reference/module-structure.md): feature
  folder layout.
- [reference/mui-emotion-patterns.md](reference/mui-emotion-patterns.md): MUI,
  Emotion, and icon guidance.
- [reference/i18n-patterns.md](reference/i18n-patterns.md): translation file
  rules.
