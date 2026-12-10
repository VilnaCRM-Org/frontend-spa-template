#!/usr/bin/env sh
# Open, update, or close the single tracking issue for a red `main` (issue #185). Consecutive
# red pushes update one issue instead of opening a new one, and a green run closes it so the
# stop-the-line signal never outlives the breakage. Pass `--resolve` for the green path.
set -eu

LABEL='main-is-red'
TITLE='main is red: post-merge verification failed'

: "${RUN_URL:?RUN_URL is required}"

resolve=false
if [ "${1:-}" = '--resolve' ]; then
  resolve=true
fi

gh label create "$LABEL" \
  --color 'B60205' \
  --description 'Post-merge verification of main failed' \
  --force >/dev/null

open_issues="$(gh issue list --label "$LABEL" --state open --limit 100 --json number --jq '.[].number // empty')"

if [ "$resolve" = true ]; then
  if [ -z "$open_issues" ]; then
    printf 'main-verification: main is green and no main-is-red issue is open\n'
    exit 0
  fi

  for existing in $open_issues; do
    gh issue close "$existing" --comment "$(
      cat <<EOF
Post-merge verification is green again.

Passing run: $RUN_URL
EOF
    )"
    printf 'main-verification: closed main-is-red issue #%s\n' "$existing"
  done
  exit 0
fi

count="$(printf '%s\n' "$open_issues" | grep -c '[0-9]' || true)"
if [ "$count" -gt 1 ]; then
  printf 'main-verification: found %s open main-is-red issues; close all but one so the monitor has a single tracker\n' \
    "$count" >&2
  exit 1
fi
existing="$open_issues"

: "${FAILED_SHA:?FAILED_SHA is required}"

body="$(
  cat <<EOF
Post-merge verification failed on \`$FAILED_SHA\`.

Failing run: $RUN_URL

Fix \`main\` before merging further pull requests: their checks run against a
base that is already broken, so unrelated authors will see misattributed failures.
EOF
)"

if [ -n "$existing" ]; then
  gh issue comment "$existing" --body "$body"
  printf 'main-verification: updated existing main-is-red issue #%s\n' "$existing"
else
  gh issue create --title "$TITLE" --label "$LABEL" --body "$body"
fi
