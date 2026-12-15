# `example` module

Scaffolded with `make new-module name=example feature=example-list`; every file is that
generator's output except the hand edits named in
`tests/unit/tooling/example-module-generated.test.ts`, which fails when the two drift. This
document is
the **public API contract** for the module: what other modules and the app shell may
import, and how the boundary is machine-enforced (issue #107).

Owner: `@Kravalg` (see `.github/CODEOWNERS`).

## Public API

Code outside this module imports it **only** through the module barrel
`@/modules/example` (`src/modules/example/index.ts`). Deep imports fail
`no-module-internal-imports` in `make lint-deps`. Everything not re-exported there is
private.

The scaffold exports the repository contract types only. Add a symbol to the barrel
when — and only when — it genuinely has to cross the boundary.

## Layers

- `config/tokens.ts` — module DI symbols (`EXAMPLE_TOKENS`).
- `config/di.ts` — module composition root implementing `ModuleRegistrar`.
- `features/example-list/index.tsx` — the feature entry component (the routed page).
- `features/example-list/components/` — presentational components.
- `features/example-list/hooks/` — UI logic; the only layer that drives repositories.
- `features/example-list/repositories/` — data access, entered through its `index.ts`.
- `features/example-list/stores/index.ts` — the one sanctioned DI seam for this feature.
- `features/example-list/routes/index.ts` — the module-owned route contract.
- `features/example-list/types/` — type-only files (issue #88).
- `features/example-list/i18n/` — `en.json` and `uk.json`.

Allowed folder names come from `config/module-shape.json`, the single source both the
generator and `.dependency-cruiser.js` read. See
[the scaffolding guide](../../../docs/scaffolding.md).

## Finish the wiring

The generator writes everything it can create safely. Two hand-maintained,
order-sensitive spots are left to you, and `make new-module` / `make new-feature` print
the exact snippets:

1. `src/config/dependency-injection-config.ts` — import this module's registrar and add
   it to the `registrars` array, otherwise `config/di.ts` never registers anything.
2. `src/routes/registry.ts` — import `exampleListRoutes` and append it to
   `routeModules`, otherwise the page is unreachable.

Do the route one first: `tests/e2e/modules/example/features/example-list/example-list.spec.ts`
ships live, because the suite bans skipped tests, so it fails until the page is reachable.

## Verify

```bash
make format
make lint
make test-unit-all
```
