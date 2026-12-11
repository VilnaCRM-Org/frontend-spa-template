# Route registry

Routing in this template is **module-owned data**, not a hand-edited tree in the app
shell. Each module/feature declares its routes through a small typed **public
route contract**; a registry collects the contracts and a composer assembles the
`createBrowserRouter` tree. Adding a page touches only the owning module — never
`routes.tsx` or the composer (issue #105).

## Why

An application built by many parallel human and AI contributors cannot route
through one shared file. A single `createBrowserRouter([...])` literal is a
merge-conflict hotspot and a central coupling node that reaches across every
module boundary. Module-owned contracts give each page a bounded blast radius,
keep a feature's URLs and lazy chunks colocated with the feature, and make the
route set discoverable (audit, nav, sitemap).

## Files

| File                       | Responsibility                                                      |
| -------------------------- | ------------------------------------------------------------------- |
| `types/app-route.ts`       | `AppRouteObject` (`path` or `index`, lazy `load`, `meta`, children) |
| `types/route-module.ts`    | `RouteModule` (`id` + `routes`) and the `RouteModuleRegistry`       |
| `types/composed-routes.ts` | `ComposedRoutes`, the composer's output                             |
| `app-routes.ts`            | Shell contract: home, 403, 5xx and the 404 catch-all                |
| `registry.ts`              | Collects every module contract into one list                        |
| `route-validator.ts`       | Rejects an invalid contract when the router is built (rules below)  |
| `route-mapper.tsx`         | Maps one contract route → a lazy route with an `errorElement`       |
| `route-composer.tsx`       | Validates, assembles the tree, builds the `onError` callback        |
| `route-paths.ts`           | Canonical URL constants — one key per route, read by the gate       |
| `routes.tsx`               | Wiring only: `createBrowserRouter(...)` + `onRouteError`            |

`route-validator.ts` throws when two modules share an `id`, when a route, at any depth, has
neither a `path` nor `index: true`, and when a nested route declares a `layout`: only a
top-level route chooses between the shell and the standalone branch.

The composer, mapper, and validator are container-free **module singletons**
(`export default new X()`), so no tsyringe is pulled into the eager entrypoint
(mobile Lighthouse budget).

The mapper does not hand `route.load` to `React.lazy` bare (issue #147). Every page loader is
wrapped in a `ChunkRetryLoader`, which re-imports once when the chunk fails to load, inside a
`ThemedChunkLoader` that fetches the `mui-theme` chunk in parallel with the page, and then in a
`ReloadingChunkLoader`, which reloads the document once per session (a `sessionStorage` flag
from `ReloadOnceGuard`, keyed by the route path or `index`) when the retry also fails. A second
miss in the same session reaches the route `errorElement` and its **Reload the page** button.

## Registered routes

| Key             | Path              | Contract        | Page                                     |
| --------------- | ----------------- | --------------- | ---------------------------------------- |
| `home`          | `/` (index)       | `app-routes.ts` | `@/features/home`                        |
| `privacyPolicy` | `/privacy-policy` | `app-routes.ts` | `@/features/privacy-policy`              |
| `termsOfUse`    | `/terms-of-use`   | `app-routes.ts` | `@/features/terms-of-use`                |
| `forbidden`     | `/forbidden`      | `app-routes.ts` | `@/components/forbidden/forbidden`       |
| `serverError`   | `/server-error`   | `app-routes.ts` | `@/components/server-error/server-error` |
| `notFound`      | `*` (catch-all)   | `app-routes.ts` | `@/components/not-found/not-found`       |

The scaffolded example module registers one more key, `exampleList` (`/example/example-list`),
from `src/modules/example/features/example-list/routes/index.ts` (contract id
`example.example-list`). The contract binds `path: ROUTE_PATHS.exampleList`, so the route sits
in the route coverage inventory below like every app-shell route.

## The tree

`RouteComposer.compose(registry)` validates the registry, flattens every module's routes, and
returns one tree. A top-level route with `layout: 'standalone'` skips the shell and renders
directly under `RootLayout`; every other route renders inside `AppLayout`:

```text
RootLayout               path '/', errorElement <RouteError landmark="main" />
├── AppLayout            errorElement <RouteError landmark="main" />
│   └── shell pages      errorElement <RouteError landmark="region" />
└── standalone pages     errorElement <RouteError landmark="main" />
```

A shell page sits inside the `<main>` that `AppLayout` renders, so its error fallback is a
`region`. A standalone page has no `<main>` around it, so it renders its own and its fallback
is a `main` landmark. The 403, 5xx and 404 pages in `app-routes.ts` are standalone: they draw
the full error layout, footer included, without the application shell.

The `/privacy-policy` and `/terms-of-use` pages the footer links to are shell pages: one shared
`LegalPage` (`@/components/legal-page`) renders a focused heading named like the footer link, a
placeholder paragraph a product replaces with its own text, and a link back home. The two thin
route pages share the `webpackChunkName: "legal-page"` chunk.

`RootLayout` (`src/components/layouts/root-layout.tsx`) keeps the document `dir` in step with
the active i18next language and owns the route-level `Suspense` boundary with the deferred
`<RouteFallback />`. `AppLayout` (`src/components/layouts/app-layout.tsx`) renders the page
`<main>` around the outlet and, after it, the footer: `UIFooter` is loaded lazily through
`footerLoader` (a `ChunkRetryLoader` inside a `ThemedChunkLoader`, chunk `ui-footer`), behind a
`Suspense` whose fallback is an `aria-hidden` slot that holds its place. If the footer chunk
still fails after the retry, nothing renders there and the page is unaffected.

## Errors and fallbacks (issue #116)

Every route object the composer emits — the root route, the `AppLayout` route, and every mapped
page — carries `errorElement: <RouteError landmark=… />`, so a page that throws is caught by its
own route and the surrounding layout survives. The `landmark` follows the tree: pages under
`AppLayout` render the fallback as an `aria-labelledby` `<section>` (`'region'`), because
`AppLayout` already owns the page's `<main>` and two would nest; the layouts render `<main>`.

`RouteError` is presentational and dispatches on status first (issue #309):
`errorPageStatusDetector` reads a status from a router error response, a render-thrown
`Response` or a `data()` value, and maps 403, 404 and 500 to 599 to the designed `ErrorPage`
(`@/components/error-page`), which `RouteErrorPage` lazy-loads through `errorPageLoader` with the
same `landmark`. A 5xx route response therefore shows the 5xx page, whose only action is the
homepage link, and offers no in-place retry. Every other error renders `RouteErrorFallback`: it
classifies `useRouteError()` with `recoveryStrategyDetector`, its **Try again** re-navigates to
the current location so the route really re-renders, and the fallback always offers a homepage
link. When the error-page chunk still fails after its retry, status errors render that fallback
for the rest of the session.

The `*`, `/forbidden` and `/server-error` routes in `app-routes.ts` deliberately share the
`webpackChunkName: "error-page"` of `errorPageLoader`: `PostLoadPrefetcher`, attached from
`src/index.tsx`, loads that one chunk 2 s after the first interaction on a loaded page, so every
error page a navigation then reaches renders with no network. Do not give those routes their own
chunk names; `performance-serving.test.ts` pins the shared name.

Reporting lives at the router seam: `routeComposer.routeErrorHandler()` builds the callback that
`routes.tsx` exports as `onRouteError` and `src/app.tsx` passes to `<RouterProvider onError>`; it
reports through the container-free `boundaryErrorReporter` with `surface: 'route'`, so the shell
never touches the DI container. Suspense fallbacks are `<RouteFallback />`, never `null` — see
"Route-level splitting" and the reliability pattern in `CLAUDE.md`.

## Adding a page

1. **Existing module** — add a route object to that module's
   `features/<f>/routes/index.ts` contract:

   ```ts
   // src/modules/example/features/example-list/routes/index.ts
   const exampleListRoutes: RouteModule = {
     id: 'example.example-list',
     routes: [
       {
         path: '/example/example-list',
         load: () => import(/* webpackChunkName: "example-list" */ '..'), // own chunk
         meta: { titleKey: 'example_list.title' },
       },
     ],
   };
   ```

2. **New module** — `make new-module` generates its `routes/index.ts` contract;
   append it (one line) to `src/routes/registry.ts`.

3. Add any new URL constant to `route-paths.ts`.

4. Add the route's browser-coverage rows to `tests/e2e/route-coverage.tsv`
   naming the spec(s) that exercise it. `make check-e2e-route-coverage` (first
   step of the `e2e testing` job) fails on a route key that has neither a
   covering spec nor an allowlist entry with a stated reason (issue #169).

Never edit `routes.tsx`, `route-composer.tsx`, or `route-mapper.tsx` to add a
page.

## Enforcement

- **dependency-cruiser** `no-routes-import-feature-internals` — the shell may
  reach a feature only through its `routes/index` contract barrel; a deep import
  of a page fails the gate. `no-routes-import-module-internals` keeps every other
  module internal behind the module index. Verified by
  `tests/unit/tooling/route-registry-boundary.test.ts`.
- **ESLint** (`no-restricted-syntax`, `make lint-eslint`, issue #116) — a named
  `create{Browser,Hash,Memory}Router` import or an `import * as` from
  `react-router` anywhere in `src/` except `routes.tsx`, the single sanctioned
  construction site; inside `src/routes/**/*.tsx`, a route object literal with
  an `element` and no own `errorElement` (`:has(> …)`, so a child's does not
  satisfy its parent); and, everywhere, a `fallback={null|undefined|false|""}`
  or a `<Suspense>` with no `fallback`. Must-fail fixtures per selector live in
  `scripts/ci/eslint-gate-fixtures.mjs`. Honest limit: the shape selector sees
  object literals only, so the composer and mapper must keep building routes as
  literals.
- **Unit tests** — `tests/unit/routes/*` cover the composer (one `RootLayout`
  over one `AppLayout`; every route object in the composed tree carries a
  `RouteError` `errorElement` with the landmark its position requires;
  `routeErrorHandler()` reports with `surface: 'route'`), the mapper and its
  chunk recovery, the validator (duplicate id / unlocatable route), the route
  paths and the registry; per-route code splitting is asserted in
  `tests/unit/tooling/performance-serving.test.ts`.
- **Route coverage inventory** — `scripts/ci/check-e2e-route-coverage.ts` reads
  the route **keys** from `route-paths.ts` and reconciles them against
  `tests/e2e/route-coverage.tsv` in both directions (missing row, stale row,
  missing spec file, spec outside its suite root, allowlisted-and-covered, and
  an `allowlisted` row for a key some contract already binds to a `path:`).
  Fixtures in `tests/bats/ci_scripts.bats` pin every failure mode.

Never satisfy a gate with a suppression — route through the contract instead.
