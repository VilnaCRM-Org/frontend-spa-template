# ADR-005: Move to TypeScript 7 and Node 26, and lint with Oxlint

- Status: Approved
- Deciders: [@kravalg](https://github.com/kravalg)
- Date: 2026-12-16

**Technical Story**: TypeScript 7 is the native compiler, and its package no longer exports the
JavaScript compiler API. Every tool that called that API held this repository on TypeScript 6, so
the upgrade and the replacement of those tools are one change in
[frontend-spa-template](https://github.com/VilnaCRM-Org/frontend-spa-template).

## Context and Problem Statement

`typescript` was declined at 7.0.0 and later in `.github/dependabot.yml`, because `ts-jest`,
`typescript-eslint`, `eslint-plugin-sonarjs`, `ts-node` and the Stryker TypeScript checker all call
`ts.createProgram` or `ts.transpileModule`. TypeScript 7's main entry exports only a version. Node
was pinned to the 24 line. How does the repository reach TypeScript 7 and Node 26 without losing
the gates those tools carried?

## Decision Drivers

- No gate may get weaker without that being written down.
- A rule that only looks enabled is worse than a missing one, so every ported rule needs a
  must-fail fixture run by the real tool.
- Fewer JavaScript tools in the lint and test path, and a faster one where a native tool exists.
- `dependency-cruiser` carries the architecture rules and supports TypeScript 7 only from 7.1.

## Considered Options

1. **Replace the blocking tools with native ones** — Oxlint, SWC and the oxc parser.
2. **Keep the tools on a second, aliased TypeScript 6** — install both compilers side by side.
3. **Wait** — stay on TypeScript 6 until each tool supports 7.

## Decision Outcome

Chosen option: **"Replace the blocking tools with native ones"**, because it removes the dependency
on the old compiler API instead of hiding it. It is implemented by:

- `typescript` `^7.1.2`, the first stable 7.1 release, because `dependency-cruiser` does not support
  7.0, with `oxlint` and `oxlint-tsgolint`, configured in `oxlint.config.mts` and run by
  `make lint-oxlint`; the former names `make lint-eslint` and `make run-eslint-tests-dind` run the
  Oxlint targets;
- `config/bug-pattern-rules.js` in place of `eslint-plugin-sonarjs`: a native rule where one covers
  the pattern, otherwise a port in `config/oxlint-plugin/`, each with fixtures checked by
  `tests/unit/tooling/bug-pattern-gate.test.ts`;
- `@swc/jest` in `jest.config.ts` in place of `ts-jest`, with `jest.config.ts` and `plopfile.ts`
  loaded by Node's own type stripping, so neither `ts-node` nor `tsx` is needed;
- `oxc-parser` in the tests and in `scripts/ci/mutation-scope.mjs`, which parsed source with the
  TypeScript compiler. Both parsers count the same scored mutants for the same source;
- Stryker without `@stryker-mutator/typescript-checker`, and with a `tsconfigFile` that does not
  exist, so its core skips a rewrite step that calls the removed API;
- Node 26 in `.nvmrc`, `engines.node` and the Node base images.

## Positive Consequences

- `make lint-tsc` and the linter no longer constrain each other's TypeScript version.
- A full type-check of the repository takes about one second on a developer laptop.
- Dependabot can propose TypeScript releases again.

## Negative Consequences

- `oxlint-tsgolint` stays on 7.0.2009. The 7.1.2000 Linux binary is linked against glibc, so it
  cannot start in the Alpine dev container that runs `make lint` and `make verify-scaffold`; 7.0.2009
  is the last statically linked release and lints this repository on TypeScript 7.1 without errors.
  Move it once a release ships a static or musl Linux binary.
- `eslint-plugin-storybook` and `eslint-plugin-testing-library` pull in `@typescript-eslint` packages
  whose peer range ends below TypeScript 6.1. `make lint-oxlint` runs their rules without errors, but
  the mismatch stays until those plugins drop the dependency.
- The Playwright image brings its own Node, so the browser tests do not run on the Node version in
  `.nvmrc`. The application they test is built and served by the Node 26 images.
- Type-invalid mutants are scored. The removed checker reported them as `CompileError`, outside the
  denominator; now an assertion has to catch them, and the 100% floor stays.
- SWC compiles each export to a getter, and Istanbul counts it as a statement. An export that no test
  in a suite reads is now uncovered: one dead default export was removed for it, and
  `tests/integration/services/shared-instances.integration.test.ts` reads the classes that modules
  export beside their shared instance.
- Oxlint runs the remaining ESLint plugins through its JavaScript plugin support, so packages named
  `eslint-plugin-*` stay in `package.json`. ESLint is no longer a direct dependency, but `bun.lock`
  still installs it as a peer dependency of those plugins.
- `react-js/jsx-no-leaked-render` is syntactic. It asks for a ternary even where the left operand is
  already a boolean, which the type-aware sonarjs rule did not.
- Oxlint gives JavaScript plugins no type information, so `local/no-try-promise` reads a discarded
  `void call()` as a promise. A synchronous call is written without `void`, which the rule accepts.
- The sonarjs `no-same-line-conditional` rule has no counterpart. Prettier already separates those
  statements.

## Pros and Cons of the Options

### Replace the blocking tools with native ones

Swap each tool and port the rules that have no native version.

#### Good (Replace the blocking tools with native ones)

- One compiler, and a shorter lint and test path.

#### Bad (Replace the blocking tools with native ones)

- The ported rules are ours to maintain.

### Keep the tools on a second, aliased TypeScript 6

Install TypeScript 6 under another name for the tools that need it.

#### Good (Keep the tools on a second, aliased TypeScript 6)

- No rule changes.

#### Bad (Keep the tools on a second, aliased TypeScript 6)

- The linter and the type-checker can disagree about the same file, and the tools resolve
  `typescript` by name, so the alias has to be forced into each of them.

### Wait

Stay on TypeScript 6.

#### Good (Wait)

- No work now.

#### Bad (Wait)

- The compiler stays on a line that only receives fixes, for as long as the slowest tool takes.

## Links

- [ADR-003: Move the toolchain to Bun 1.4, installing with Bun](./003-rust-javascript-toolchain.md)
- [ADR-004: Rebuild the template on Bun and RSBuild with CI parity to the CRM app](./004-bun-and-crm-parity.md)
