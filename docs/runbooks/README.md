# Operational runbooks

Five scheduled or post-merge monitors in this repository file a GitHub issue when something an
automated check cannot fix on its own goes wrong. Most keep one open issue per label and comment
only when the situation changes; `sbom-missing` opens one issue per release tag instead, and
`main-is-red` comments on every failing run. Where the monitor can observe the fix, it closes the
issue itself. These runbooks say what each signal means, how to reproduce it
locally, what fixes it, and how the issue is expected to close. They are the operations half
of the gates `CLAUDE.md` describes; the gate itself is documented there.

| Runbook (issue label)                       | Monitor                             | Self-closing |
| ------------------------------------------- | ----------------------------------- | ------------ |
| [`main-is-red`](./main-is-red.md)           | `main verification`, push to `main` | Yes          |
| [`release-broken`](./release-broken.md)     | `release health`, daily             | Yes          |
| [`dependency-audit`](./dependency-audit.md) | `supply-chain security`, weekly     | Yes          |
| [`flaky-tests`](./flaky-tests.md)           | `nightly flake audit`, nightly      | No           |
| [`sbom-missing`](./sbom-missing.md)         | `sbom`, on a published release      | No           |

Two rules hold for all of them:

- **Fix the cause, never the signal.** None of these issues is resolved by closing it, by
  re-running until green, by raising a budget, by adding an ignore entry, or by narrowing the
  scope the monitor watches. The same root-cause-not-suppression policy the ESLint, TypeScript,
  metrics, jscpd and performance gates follow applies to every runbook here.
- **A monitor that closes its own issue must be left to do so.** Closing `main-is-red`,
  `release-broken` or `dependency-audit` by hand hides whether the fix actually landed. For
  `main-is-red` the next `main verification` push run closes it or comments that `main` is still
  red; for `release-broken` and `dependency-audit` the next scheduled run does.

Three monitors — `release-broken`, `dependency-audit` and `flaky-tests` — share one helper,
`scripts/ci/upsert-audit-issue.sh`, which is what guarantees the one-issue-per-label invariant
and the comment-only-on-change behaviour for them. The other two have their own reporters with
different semantics: `main-is-red` (`scripts/ci/report-main-verification-failure.sh`) keeps one
issue but comments on every failing run, and `sbom-missing` (`scripts/ci/report-sbom-failure.sh`)
keeps one issue per release tag. A monitor that cannot produce its report exits non-zero rather
than reporting a clean state, so a silent monitor is itself a red run.

A change that adds a monitor adds a row above and a runbook beside it; `make lint-docs`
verifies that every command a runbook names exists and that every link resolves.
