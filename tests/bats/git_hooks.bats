#!/usr/bin/env bats

load 'test_helper'

setup() {
  setup_stub_dir
  export REPO_DIR="$BATS_TEST_TMPDIR/repo"
  mkdir -p "$REPO_DIR"
  git -C "$REPO_DIR" init -q
  git -C "$REPO_DIR" config user.email hooks@example.invalid
  git -C "$REPO_DIR" config user.name hooks
  printf 'base\n' > "$REPO_DIR/tracked.txt"
  git -C "$REPO_DIR" add tracked.txt
  git -C "$REPO_DIR" commit -q -m 'chore: seed' --no-verify

  cat > "$STUB_BIN_DIR/make" <<'STUB'
#!/usr/bin/env bash
printf 'make %s\n' "$*" >> "${COMMAND_LOG:?}"
for target in "$@"; do
  case "$target" in
    format|fmt-prettier)
      for file in *.txt; do printf 'formatted\n' >> "$file"; done
      ;;
    lint-commit-message)
      [ "${LINT_REJECTS:-0}" = 1 ] && exit 1
      ;;
  esac
done
exit 0
STUB
  cat > "$STUB_BIN_DIR/bunx" <<'STUB'
#!/usr/bin/env bash
printf 'bunx %s\n' "$*" >> "${COMMAND_LOG:?}"
[ "${LINT_REJECTS:-0}" = 1 ] && exit 1
exit 0
STUB
  chmod +x "$STUB_BIN_DIR/make" "$STUB_BIN_DIR/bunx"
}

run_hook() {
  local hook="$1"
  shift
  run in-dir "$REPO_DIR" sh "$PROJECT_ROOT/.husky/$hook" "$@"
}

@test "pre-commit refuses a path with both staged and unstaged changes" {
  printf 'staged\n' >> "$REPO_DIR/tracked.txt"
  git -C "$REPO_DIR" add tracked.txt
  printf 'unstaged\n' >> "$REPO_DIR/tracked.txt"

  run_hook pre-commit

  [ "$status" -eq 1 ]
  assert_output_contains 'these paths have both staged and unstaged changes'
  assert_output_contains 'tracked.txt'
  [ ! -s "$COMMAND_LOG" ]
}

@test "pre-commit restages formatted staged files only, then lints and runs the unit suite" {
  printf 'staged\n' >> "$REPO_DIR/tracked.txt"
  git -C "$REPO_DIR" add tracked.txt
  printf 'untracked\n' > "$REPO_DIR/scratch.txt"

  run_hook pre-commit

  [ "$status" -eq 0 ]
  git -C "$REPO_DIR" diff --cached -- tracked.txt | grep -q '^+formatted$'
  [ -z "$(git -C "$REPO_DIR" diff --name-only -- tracked.txt)" ]
  [ -z "$(git -C "$REPO_DIR" diff --cached --name-only -- scratch.txt)" ]
  assert_log_contains 'make lint'
  assert_log_contains 'make test-unit-all'
}

@test "pre-commit stops before the unit suite when lint fails" {
  printf 'staged\n' >> "$REPO_DIR/tracked.txt"
  git -C "$REPO_DIR" add tracked.txt
  cat > "$STUB_BIN_DIR/make" <<'STUB'
#!/usr/bin/env bash
printf 'make %s\n' "$*" >> "${COMMAND_LOG:?}"
[ "$1" = lint ] && exit 2
exit 0
STUB

  run_hook pre-commit

  [ "$status" -ne 0 ]
  run grep -F 'make test-unit-all' "$COMMAND_LOG"
  [ "$status" -ne 0 ]
}

@test "commit-msg accepts a message the commit linter accepts" {
  printf 'feat(#1): add a thing\n' > "$BATS_TEST_TMPDIR/msg"

  run_hook commit-msg "$BATS_TEST_TMPDIR/msg"

  [ "$status" -eq 0 ]
}

@test "commit-msg propagates the commit linter's rejection" {
  printf 'not conventional\n' > "$BATS_TEST_TMPDIR/msg"

  LINT_REJECTS=1 run_hook commit-msg "$BATS_TEST_TMPDIR/msg"

  [ "$status" -ne 0 ]
}
