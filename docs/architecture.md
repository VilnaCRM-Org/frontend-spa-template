# Layered Architecture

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
   (issue #128).
2. **Hooks** (`features/<feature>/hooks/use-*.ts`) — UI logic, client state
   access through Zustand selector hooks, and the only place that calls
   repository methods.
3. **Data providers / transformers** — adapt repository output to the shape
   the UI needs. Live next to the repository they wrap.
4. **Repositories** (`features/<feature>/repositories/`) — the only layer
   allowed to talk to `src/services/https-client/`. Exposed through their
   `index` file; internal files are private.
5. **API gateway / microservices** — reached only through the HTTP client.

The boundaries between these layers are rules in
[`.dependency-cruiser.js`](../.dependency-cruiser.js), each with a comment that says what it
protects; `make lint-deps` enforces them. [`docs/scaffolding.md`](scaffolding.md) lists the folders
a module may hold, and [`docs/state-architecture.md`](state-architecture.md) covers state.
