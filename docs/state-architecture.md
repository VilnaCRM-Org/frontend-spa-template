# Where does my state go?

The binding decision is [ADR-002](./adr/002-zustand-over-redux.md) ("Current rules"), which
names Zustand the client-state primitive and keeps the server-state rule below.
This page is the short form a contributor or agent applies while writing code: three categories,
one decision rule, one worked example each, and the gates that fail the wrong choice.

## The decision rule

1. **Does the backend own the value?** — a contact, a deal, a user record, anything a request
   can fetch or change. → **Server state.**
2. **Otherwise, is it the access token, or something the token implies about the session?** →
   **Session state.**
3. **Otherwise** — an open drawer, a filter, a wizard step, a draft that has not been submitted,
   an optimistic flag — → **Client/UI state.**

A value belongs to exactly one category. A list of contacts is server state even while the
sort order over it is client state; the two live in different places and neither copies the
other.

## Server state

**Owner:** a repository — an `@injectable()` class in the module's `repositories/` folder that
talks to `HttpsClient` (REST) through DI. A repository method returns the domain type, not a
transport response, and maps transport failures to the typed reliability errors; a hook never
inspects an HTTP error. The scaffolded `src/modules/example` module ships a repository contract
to start from.

React reaches a repository through `useService` and a feature hook; it never imports the HTTP
client and never sees a transport type:

```typescript
// src/modules/contacts/features/contact-list/hooks/use-contact-list.ts
import { useService } from '@/providers/di';
import CONTACTS_TOKENS from '@/modules/contacts/config/tokens';
import useAsyncList from '@/hooks/use-async-list';
import type { AsyncListState } from '@/hooks/types/use-async-list';
import type {
  Contact,
  ContactRepository,
} from '@/modules/contacts/features/contact-list/types/contact-repository';

export default function useContactList(): AsyncListState<Contact> {
  const repository = useService<ContactRepository>(CONTACTS_TOKENS.ContactRepository);
  return useAsyncList(() => repository.list());
}
```

## Client/UI state

**Owner:** a Zustand store, created with `create<State>()(…)` and no middleware in a
`use-*-store.ts` hook file, with the initial value as its only logic. React reads it through a
selector, so a consumer re-renders only when its slice changes; writers hand it a named patch
type with `setState`:

```typescript
// src/modules/contacts/features/contact-list/stores/use-contact-filter-store.ts
import { create } from 'zustand';

import type { ContactFilter } from '@/modules/contacts/features/contact-list/types/contact-filter';

export const CLEARED_FILTER: ContactFilter = { query: '', owner: null };

const useContactFilterStore = create<ContactFilter>()(() => ({ ...CLEARED_FILTER }));

export default useContactFilterStore;

// src/modules/contacts/features/contact-list/stores/use-contact-query.ts
import type { ContactFilter } from '@/modules/contacts/features/contact-list/types/contact-filter';

import useContactFilterStore from './use-contact-filter-store';

export default function useContactQuery(): string {
  return useContactFilterStore((filter: ContactFilter): string => filter.query);
}
```

A writer passes a patch whose type is named in a type-only file, and `setState` merges it
shallowly. A behavioural class receives the store through DI — the module's `config/di.ts`
registers `useContactFilterStore` by value under a token typed `StoreApi<ContactFilter>` — and
never value-imports the hook:

```typescript
// src/modules/contacts/features/contact-list/stores/contact-filter-actions.ts
import { inject, injectable } from 'tsyringe';
import type { StoreApi } from 'zustand';

import CONTACTS_TOKENS from '@/modules/contacts/config/tokens';
import type {
  ContactFilter,
  ContactFilterPatch,
} from '@/modules/contacts/features/contact-list/types/contact-filter';

@injectable()
export default class ContactFilterActions {
  constructor(
    @inject(CONTACTS_TOKENS.ContactFilterStore)
    private readonly store: StoreApi<ContactFilter>
  ) {}

  public setQuery(query: string): void {
    const patch: ContactFilterPatch = { query };
    this.store.setState(patch);
  }

  public reset(): void {
    this.store.setState(this.store.getInitialState(), true);
  }
}
```

A selector returns a field or the stable state object, never a fresh object, so Zustand v5
needs no `useShallow`. Middleware is out: `persist`, `devtools` and every other `zustand/*`
subpath are rejected, and `zustand` is imported from its root specifier only.

Every test that writes a store resets it first. `resetClientStores()` in
`tests/utils/reset-client-stores.ts` writes each store's initial state back; call it in
`beforeEach`, and add a new store to it when you add one. It is deliberately not in a global
setup file, because a setup import would load the store modules before the tests that isolate
them.

The reference implementation is `src/lib/connectivity/use-connectivity-store.ts`
(`useConnectivityStore`).

## Session state

Session state is its own category, not a kind of client/UI state. The template ships none — it
has no authentication module. A module that adds sign-in keeps the access token in a Zustand
store built like any other, with a written persistence contract no other store carries: the
token is in memory only, lives as long as the page, is never written to storage or a cookie, and
is cleared on sign-out or on a transport `401`. Adding persistence is an architecture change that
needs a new ADR, not a `localStorage` line.

## What fails CI

| You wrote                                          | What fails                            |
| -------------------------------------------------- | ------------------------------------- |
| `useSyncExternalStore(...)` anywhere in `src/`     | ESLint `clientStateSelectors`         |
| `src/hooks/use-x.ts` importing the HTTP client     | `no-shared-ui-to-http-client`         |
| A feature component importing the HTTP client      | `no-feature-direct-http-client`       |
| A gated class value-importing a `use-*-store` hook | `injectable-classes-no-value-imports` |
| `CLAUDE.md` / `AGENTS.md` naming the reactive var  | `state-architecture-contract.test.ts` |

The ESLint rows fail `make lint-eslint`, the dependency-cruiser rows `make lint-deps`, and the
last row `make test-unit-all`.

Satisfy a failure by moving the code to the layer that owns it — never with `eslint-disable`, a
dependency-cruiser ignore, or by widening a fixture.
