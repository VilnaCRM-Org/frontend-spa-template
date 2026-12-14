#!/usr/bin/env bats

bats_require_minimum_version 1.5.0

load 'test_helper'

setup() {
  setup_stub_dir
  export GH_PAGES_FILE="$BATS_TEST_TMPDIR/pages.json"
  cat > "$STUB_BIN_DIR/gh" <<'STUB'
#!/usr/bin/env bash
printf 'gh %s\n' "$*" >> "${COMMAND_LOG:?}"
case "$1 $2" in
  "api user") exit 0 ;;
  "repo view") printf 'acme/widgets\n' ;;
  "pr view") exit 0 ;;
  "api graphql")
    case "$*" in *"reviewThreads(first: 250"*) exit 1 ;; esac
    case "$*" in *--paginate*) cat "${GH_PAGES_FILE:?}" ;; *) exit 1 ;; esac
    ;;
  *) exit 1 ;;
esac
STUB
  chmod +x "$STUB_BIN_DIR/gh"
}

thread() {
  local id="$1" resolved="$2" body="$3"
  printf '{"id":"%s","isResolved":%s,"isOutdated":false,"path":"src/a.ts","line":7,' "$id" "$resolved"
  printf '"originalLine":7,"startLine":null,"originalStartLine":null,"comments":{"nodes":[{"id":"c-%s",' "$id"
  printf '"body":"%s","author":{"login":"reviewer"},"createdAt":"t","updatedAt":"t","url":"u"}]}}' "$body"
}

page() {
  local has_next="$1" cursor="$2"
  shift 2
  local IFS=,
  printf '{"data":{"repository":{"pullRequest":{"reviewThreads":{"pageInfo":{"hasNextPage":%s,"endCursor":%s},"nodes":[%s]}}}}}\n' \
    "$has_next" "$cursor" "$*"
}

@test "get-pr-comments pages review threads 100 at a time and merges every page" {
  {
    page true '"c1"' "$(thread t1 false 'first page open')" "$(thread t2 true 'resolved')"
    page false null "$(thread t3 false 'second page open')"
  } > "$GH_PAGES_FILE"

  GITHUB_TOKEN=test-token run --separate-stderr \
    "$PROJECT_ROOT/scripts/get-pr-comments.sh" 186 json < /dev/null

  [ "$status" -eq 0 ]
  assert_log_contains 'reviewThreads(first: 100, after: $endCursor)'
  assert_log_contains '--paginate -f owner=acme -f name=widgets -F number=186'
  [ "$(printf '%s' "$output" | jq '.total_comments')" -eq 2 ]
  [ "$(printf '%s' "$output" | jq -r '[.comments[].body] | join(",")')" = 'first page open,second page open' ]
  [[ "$stderr" == *'Using token from environment'* ]]
  [[ "$stderr" == *'Authenticated as:'* ]]
}

@test "get-pr-comments reports no unresolved comments when every page is resolved" {
  page false null "$(thread t1 true 'done')" > "$GH_PAGES_FILE"

  GITHUB_TOKEN=test-token run "$PROJECT_ROOT/scripts/get-pr-comments.sh" 186 json < /dev/null

  [ "$status" -eq 0 ]
  assert_output_contains 'No unresolved comments found for PR #186'
}

@test "get-pr-comments fails loudly when the GraphQL call is rejected" {
  rm -f "$GH_PAGES_FILE"
  printf '#!/usr/bin/env bash\ncase "$1 $2" in "api user"|"pr view") exit 0 ;; "repo view") echo acme/widgets ;; *) exit 1 ;; esac\n' \
    > "$STUB_BIN_DIR/gh"

  GITHUB_TOKEN=test-token run "$PROJECT_ROOT/scripts/get-pr-comments.sh" 186 json < /dev/null

  [ "$status" -eq 1 ]
  assert_output_contains 'Error: Failed to fetch PR comments via GraphQL.'
}
