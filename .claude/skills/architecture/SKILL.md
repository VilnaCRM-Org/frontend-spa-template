---
name: architecture
description: Use when placing features, repositories, hooks, or fixing dependency-cruiser errors.
---

# Architecture

This repository is the VilnaCRM SPA template that every VilnaCRM frontend
starts from. This skill captures the frontend architecture the template
enforces: how a feature is layered and which boundaries are
`dependency-cruiser` errors. The template ships one module,
`src/modules/example`, wired end to end.

## Layered Architecture (the one diagram to internalize)

Every feature follows the same Component → Hook → Repository → API flow,
illustrated by the scaffolded `example-list` feature of `src/modules/example`:

```mermaid
flowchart TD
  api["API<br/>[Software System]"]
  page["ExampleList<br/>[Component]"]
  panel["ExampleListPanel<br/>[Component]"]
  section["UIAsyncSection<br/>[Shared component]"]
  hook["useExampleList<br/>[React hook]"]
  asyncList["useAsyncList<br/>[Shared hook]"]
  loader["ExampleListRepositoryLoader<br/>[Loader]"]
  container["DI container<br/>[tsyringe]"]
  repository["ExampleListRepositoryImpl<br/>[Repository]"]
  httpsClient["HttpsClient<br/>[Client]"]
  state["Client/UI state<br/>[Zustand store, when needed]"]

  page --> hook
  page --> panel
  panel --> section
  hook --> asyncList
  hook --> loader
  loader -->|"dynamic import()"| container
  container --> repository
  repository -.->|"@inject(HTTP_TOKENS.HttpsClient)"| httpsClient
  httpsClient --> api
  page -.->|"selector hook"| state
```

The generated repository resolves a static empty list; a real repository
receives `HttpsClient` through `@inject(HTTP_TOKENS.HttpsClient)`. Client/UI
state lives in a Zustand store read through a selector hook, never in the
repository (see `docs/state-architecture.md`).

Read the layers top to bottom:

1. **Components** (`features/<feature>/components/`) — presentation only.
   They consume hooks and render children; they never import repositories,
   the module store, or `src/services/` directly. When a component genuinely
   needs a behavioral collaborator, it resolves it through the DI bridge
   `useService(TOKENS.X)` from `@/providers/di` — never `new`-ing the class
   (issue #128; see "Component DI consumption" below).
2. **Hooks** (`features/<feature>/hooks/use-*.ts`) — UI logic, client state
   access through Zustand selector hooks, and the only place that calls
   repository methods.
3. **Data providers / transformers** — adapt repository output to the shape
   the UI needs. Live next to the repository they wrap.
4. **Repositories** (`features/<feature>/repositories/`) — the only layer
   allowed to talk to `src/services/https-client/`. Exposed through their
   `index` file; internal files are private.
5. **API gateway / microservices** — see the backend list below.

## Boundary Rules (dependency-cruiser, severity `error`)

These come from `.dependency-cruiser.js`. They run on every PR via
`make lint-deps`. Internalize them before placing a file.

**Module and feature isolation:**

- `no-cross-module-imports` — one module importing any other module, its
  public `index` barrel included. Promote the shared code to a shared
  layer (`src/components/`, `src/hooks/`, `src/lib/`) or receive it
  through DI.
- `no-cross-feature-imports` — sibling features in the same module
  importing each other. Use the module's shared `hooks/`, `lib/`,
  `store/`, `types/`, or `utils/`.
- `no-components-import-modules` — `src/components/*` depending on any
  `src/modules/*`.
- `no-components-import-feature-internals` / `no-providers-import-feature-internals`
  — `src/components/` or `src/providers/` importing anything under
  `src/modules/*/features/`.
- `no-lib-to-features` — module `lib/` depending on its own `features/`.

**Public API contract (issue #107):**

- `no-module-internal-imports` — code outside a module reaching a
  `src/modules/<m>/*` file other than the module `index` barrel. Enter
  through `@/modules/<m>`. Exempt: the DI aggregator
  `src/config/dependency-injection-config.ts` and the app-shell router
  (`src/routes/`), which the next two rules scope instead.
- `no-routes-import-feature-internals` — `src/routes/` importing a feature
  file other than its route contract barrel `features/<f>/routes/index`
  (issue #105).
- `no-routes-import-module-internals` — `src/routes/` deep-importing any other
  module internal (anything outside the module `index` barrel and `features/`, e.g. module
  `store`, `lib`, `hooks`, `utils`, `config`, `types`, `transformers`).
- `no-feature-internal-imports` — module-level `store` / `types` / `lib` /
  `hooks` / `utils` / `config` reaching a feature's internals instead of its
  `index` barrel (e.g. `@/modules/example/features/example-list`). Sibling
  features go through `no-cross-feature-imports`. Exempt: the module
  composition root `config/di.ts`.

**Repository boundary:**

- `no-repository-internal-imports` — reaching past a repository's `index`
  file.
- `no-repositories-to-ui-hooks` — repositories depending on feature
  `components/`, `hooks/`, `routes/`, or module `hooks/` / `store/`.
- `no-feature-direct-http-client` — anything outside `repositories/`
  importing `src/services/https-client/`.
- `no-store-direct-http-client` — module `store/` importing
  `src/services/https-client/`.
- `no-shared-ui-to-http-client` — `src/components/`, `src/hooks/`,
  `src/providers/`, `src/routes/`, or `src/lib/` value-importing
  `src/services/https-client/` (ADR-002, issue #110). Server data enters React
  through a repository resolved through DI (`useService`, or a feature `stores/` loader such as
  `ExampleListRepositoryLoader`); the thrown `HttpError` class
  stays importable for `instanceof`.

**UI layering:**

- `no-feature-ui-to-services` — feature `components/`, `hooks/`,
  `routes/` importing `src/services/`.
- `no-components-to-repositories` — components importing repositories
  directly (go through a hook).
- `no-components-to-store` — components importing the module store
  directly. Exception: hook files (`use-*.ts`).
- `no-store-to-feature-ui` — module store importing feature
  `components/`, `hooks/`, `routes/`.

**DI containment (per-module composition roots, issue #109):**

- Composition roots are the thin aggregator
  `src/config/dependency-injection-config.ts` (zero registrations) plus each
  per-module / per-infra registrar: `src/config/runtime/di.ts`,
  `src/services/<x>/di.ts`, `src/utils/<x>/di.ts`,
  `src/modules/<m>/config/di.ts`. Each registers only its
  own bindings against a co-located `tokens.ts`.
- `no-di-config-import-outside-composition-root` — the aggregator and every
  registrar `di.ts` may be imported only by the aggregator itself, the
  component DI bridge `src/providers/di/use-service.ts`, and the bridges the
  rule names (`src/index.tsx`, `src/app.tsx`, `src/stores/`,
  `src/modules/*/store/*-slice.ts`,
  `src/modules/*/features/*/stores/index.ts` — the example feature's
  `ExampleListRepositoryLoader` lives there and imports the aggregator through a
  dynamic `import()`); importing one elsewhere pulls the DI graph onto the
  paint path.
- `no-composition-root-cross-module-imports` — a module's `config/` (root +
  tokens) may wire only its own module plus shared infra, never a sibling module.
- The module composition root (`config/di.ts`) is exempt from
  `no-feature-internal-imports` / `no-repository-internal-imports` so it can
  register the feature's concrete internals.
- `injectable-classes-no-value-imports` (issue #130) — a class in a logic
  directory (`src/services/**`, `src/utils/**`,
  `src/modules/*/{store,transformers}/**`,
  `src/modules/*/features/*/{data-providers,repositories,stores,transformers,utils}/**`)
  must not
  value-import another project module to call it. Add a token to the owning
  area's `tokens.ts`, register it in that area's `di.ts`, and
  `@inject(TOKENS.X)` it; use `import type` when the import is only an
  annotation. Allowed value imports: the base class you `extend`, `tsyringe` /
  `reflect-metadata`, token modules, config data (`@/config/env`,
  `@/routes/route-paths`), domain/transport error classes (`@/lib/api-errors`,
  `http-error`), constant maps (`response-messages`, `error-codes`), type-only
  files, the module/feature public barrels, and pure leaf libraries (`uuid`).
  Only `tsyringe`, `reflect-metadata`, and `uuid` may be value-imported from
  third-party packages; behavioral libraries (Sentry, `web-vitals`) go behind
  the observability boundary, and zod schemas are passed to collaborators as
  data. The container-free render-path singletons in `EXEMPT_RENDER_PATH_FILES`
  are exempt by explicit path. Scope, carve-outs, and allowlist
  live in `config/di-collaborator-policy.js`, shared with the ESLint half of the
  gate. Component-side (`.tsx`) consumption is the disjoint companion rule #128.

**Component DI consumption (issue #128):**

- A `.tsx` component obtains a behavioral collaborator only through the
  sanctioned bridge `useService(TOKENS.X)` from `@/providers/di` — never
  `new MyService()`, never a value-import of an injectable class. `import type`
  stays allowed (annotations bind nothing). Add the token and register the class
  in the owning area's `di.ts` first.
- `components-no-direct-injectable-import` (dependency-cruiser) — a `.tsx`
  value-importing `src/services/**`, a feature's `data-providers/`,
  `repositories/`, or `transformers/`, the module `store/` or `transformers/`,
  `*-factory`, `*-mapper`, or `*error-handler*`. An ESLint `no-restricted-syntax`
  selector on `src/**/*.tsx` covers the `new` side (built-in constructors are
  allowlisted out).
- `no-eager-shell-import-di-bridge` — `src/index.tsx`, `src/app.tsx`, or
  `src/routes/**` importing the bridge, which would move the container into the
  initial bundle. Direct-edge on purpose: the registry dynamically imports every
  page, so a `reachable` variant would ban the bridge in every lazily routed
  component — its intended use.
- Carve-outs, all container-free by design and identical in both `.tsx` gates: the
  `route-composer` / `route-mapper` singletons (issue #105 — not all of
  `src/routes/`), `src/index.tsx`, and stories and tests. The root error boundary is not
  one (issue #116): `UIErrorBoundary` takes its reporter by prop from the
  entrypoint and value-imports only `src/lib/**`, so it and its functional
  descendants stay gated. Leave the carve-outs' module singletons as they are.
- Hooks (`use-*.ts`) are outside the static gate and stay a review-gate concern —
  prefer DI there too.
- In component tests, swap the collaborator by registering a mock against the
  token or by jest-mocking `@/providers/di/use-service`.

**Folder shape:**

- `no-circular` — no import cycles. `no-orphans` — no unapproved orphan
  modules; dot-files, `.d.ts` declarations, `tsconfig.json`, build and tooling configs,
  `__mocks__`, `src/index.tsx`, console-gate fixtures and generated output
  (`storybook-static/`, `coverage/`) are excluded.
- `module-allowed-folders` — module root may only contain `config`,
  `features`, `hooks`, `lib`, `store`, `transformers`, `types`, `utils`.
- `feature-allowed-folders` — feature root may only contain `assets`,
  `components`, `data-providers`, `hooks`, `i18n`, `repositories`, `routes`,
  `stores`, `transformers`, `types`, `utils`.
- Both lists come from `config/module-shape.json`, the single source
  `.dependency-cruiser.js` and the `make new-module` generator share.
- `feature-hooks-file-convention` — files inside `features/*/hooks/`
  must be `index.*` or `use-<kebab>.*`.
- `tests-top-level-allowed-folders`, `tests-module-allowed-folders`,
  `tests-feature-allowed-folders` — the same law for `tests/`, read from the
  `tests` block of `config/module-shape.json`.

**Type-only files (issue #88):**

- `type-files-imported-as-type-only` — a `types.ts`, `*.types.ts`, or
  `types/` file imported as a runtime value.
- `type-files-no-runtime-imports` — a type-only file depending on a runtime
  module.

**Naming:**

- `no-uppercase-paths`, `src-module-name-kebab-case`,
  `src-feature-name-kebab-case`, `tests-module-name-lowercase`,
  `tests-feature-name-lowercase` — no uppercase letters in any source or
  test path.

**Dependency hygiene** (dependency-cruiser's stock rules): `no-deprecated-core`,
`not-to-deprecated`, `no-non-package-json`, `not-to-unresolvable`, `no-duplicate-dep-types`,
`not-to-test`, `not-to-spec`, `not-to-dev-dep` and `peer-deps-used` are errors;
`optional-deps-used` is informational (`info`) and does not fail the gate.

When `make lint-deps` reports a violation, the fix is almost always to
introduce or use the missing layer (a hook, a repository public re-export),
never to silence the rule.

## Product Context

The CRM product built from this template (system context, module catalog,
backend services, page compositions) is described in
[reference/vilnacrm-product-context.md](reference/vilnacrm-product-context.md).
None of those modules exist in this repository; read it when a generated
repository grows into that product.

## Placement Decision

```dot
digraph placement {
    "New work" [shape=doublecircle];
    "Used by 2+ modules without module-specific copy?" [shape=diamond];
    "Belongs to one feature?" [shape=diamond];
    "Shared by 2+ features in the same module?" [shape=diamond];
    "Calls an external API?" [shape=diamond];
    "Holds client state?" [shape=diamond];

    "src/components/ui-*" [shape=box];
    "src/modules/<m>/features/<f>/components or hooks" [shape=box];
    "src/modules/<m>/lib or hooks" [shape=box];
    "features/<f>/repositories (new) or module-level lib" [shape=box];
    "src/modules/<m>/store" [shape=box];

    "New work" -> "Used by 2+ modules without module-specific copy?";
    "Used by 2+ modules without module-specific copy?" -> "src/components/ui-*" [label="yes"];
    "Used by 2+ modules without module-specific copy?" -> "Belongs to one feature?" [label="no"];

    "Belongs to one feature?" -> "Calls an external API?" [label="yes"];
    "Calls an external API?" -> "features/<f>/repositories (new) or module-level lib" [label="yes"];
    "Calls an external API?" -> "Holds client state?" [label="no"];
    "Holds client state?" -> "src/modules/<m>/store" [label="yes"];
    "Holds client state?" -> "src/modules/<m>/features/<f>/components or hooks" [label="no"];

    "Belongs to one feature?" -> "Shared by 2+ features in the same module?" [label="no"];
    "Shared by 2+ features in the same module?" -> "src/modules/<m>/lib or hooks" [label="yes"];
    "Shared by 2+ features in the same module?" -> "src/components/ui-*" [label="no"];
}
```

When the placement is non-obvious, stop and re-read the boundary table —
the violation is usually telling you the layer you skipped.

## Class Naming (role → pattern suffix, issue #129)

The role tags in the diagram above (`[Repository]`, `[Loader]`, `[Client]`)
are also the class-name suffixes: every class in non-React `src/**/*.ts` is
`<DomainNoun…><RecognizedPatternSuffix>`, and the pair must be true. The
canonical table — suffix, role, pattern lineage — lives in
`config/class-naming-policy.js` (the ESLint gate reads it) and is mirrored in
`CLAUDE.md` under "Class naming convention". Banned outright: `Manager`,
`Helper`, `Util` / `Utils`, `Data`, `Info`, `Common`, `Misc`, `Stuff`,
`Wrapper`, `Object`, a domain-less bare `Service` (`Service`, `AppService`,
`MyService`), and an unnamed class. A suffix alone is not a name
(`class Repository {}` fails); the one allowlist carve-out is an abstract
`Base*` superclass such as `BaseAPI`, which exists to be extended. A novel
role adds its suffix to the policy file and the table in the same change; the
kebab-case file name follows the class (see the code-organization skill).

## Verification

```bash
make lint-deps
```

Runs `dependency-cruiser`. Treat any error as the architecture telling you
something is in the wrong layer. Fix the import path or move the file;
never weaken `.dependency-cruiser.js`.

For broader checks before commit:

```bash
make format
make lint
```

## Related Skills

- [code-organization](../code-organization/SKILL.md) — kebab-case naming,
  module / feature folder lists, file placement.
- [frontend-component-development](../frontend-component-development/SKILL.md)
  — how to build the component and hook layers.
- [observability-instrumentation](../observability-instrumentation/SKILL.md)
  — where to add Sentry, structured logs, and web-vitals along the layered
  flow.
- [code-review](../code-review/SKILL.md) — what to flag when a PR crosses an
  architectural boundary.

## Common Mistakes

- `no-feature-direct-http-client` fires — a component or hook is calling
  `https-client` itself. Move the call into a repository and consume it
  through a hook.
- `no-components-to-store` fires on a `.tsx` — a component is importing
  the store directly. Expose state through a `use-*.ts` selector hook and
  import that.
- `injectable-classes-no-value-imports` fires — a logic class reached for a
  collaborator instead of receiving it. If the symbol is only an annotation,
  switch to `import type`; otherwise give it a token, register it in the
  owning `di.ts`, and inject it. Do not add the module to the allowlist in
  `config/di-collaborator-policy.js` to make the error go away — that list is
  for contract/data modules only, and
  `tests/unit/tooling/di-collaborator-gate.test.ts` fails when a carve-out
  starts hiding an `@injectable()` class.
- `no-cross-feature-imports` fires — one feature reaches into a sibling
  feature's `components/` or `hooks/`. Promote the shared code to
  `src/modules/<m>/lib/` or `hooks/`.
- `feature-hooks-file-convention` fires — a non-hook file (helper, types)
  was placed inside `hooks/`. Move it to `utils/`, `types/`, or `lib/`.
- `module-allowed-folders` fires on `helpers/` — old layout still in use.
  Rename to `lib/` (or `utils/` at feature level).
- A repository imports from `hooks/` or `components/` — mapping logic
  crept into the wrong layer. Move the mapping into the repository or a
  dedicated transformer.
- Need to share state across modules — wrong layer. Modules are isolated
  by design, and `no-cross-module-imports` rejects the other module's
  `index` barrel too. Move the state to `src/lib/` and read it through a
  hook in `src/hooks/`, as `src/lib/connectivity/` and `use-connectivity`
  do. A module barrel (`@/modules/<m>`) serves code
  outside `src/modules/` only.
