# Complexity Metrics

## Metrics That Usually Matter In Frontend Work

| Metric                  | Meaning                      | Typical fix                       |
| ----------------------- | ---------------------------- | --------------------------------- |
| Cyclomatic              | Number of branch paths       | Extract decisions or lookup maps  |
| Cognitive               | Reader burden from nesting   | Guard clauses and smaller helpers |
| ABC                     | Assignments, branches, calls | Split mixed responsibilities      |
| Function LLOC/PLOC/SLOC | Function size                | Extract hooks or helpers          |
| File PLOC/SLOC          | File size                    | Split by owner or dedupe styles   |

## Policy Source

Thresholds live in `config/metrics-policy.json`. Every `hard` key is required:
`scripts/lint-metrics.sh` fails when one is missing. A `review` key that is
omitted silently falls back to the default hard-coded in
`scripts/lint-metrics.sh`, so keep every review threshold written out in the
policy file and edit it there. Do not change thresholds to pass a feature
branch.
