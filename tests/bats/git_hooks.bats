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
    fmt-prettier)
      for file in *.txt; do printf 'formatted\n' >> "$file"; done
      ;;
    lint-commit-message)
      printf 'stdin %s\n' "$(cat)" >> "${COMMAND_LOG:?}"
      [ "${LINT_REJECTS:-0}" = 1 ] && exit 1
      ;;
  esac
done
exit 0
STUB
  cat > "$STUB_BIN_DIR/bunx" <<'STUB'
#!/usr/bin/env bash
printf 'bunx %s\n' "$*" >> "${COMMAND_LOG:?}"
exit 1
STUB
  printf '#!/usr/bin/env bash\nexit 0\n' > "$STUB_BIN_DIR/docker"
  chmod +x "$STUB_BIN_DIR/make" "$STUB_BIN_DIR/bunx" "$STUB_BIN_DIR/docker"
}

dev_container_path() {
  local tools="$BATS_TEST_TMPDIR/dev-container-bin"
  local tool
  mkdir -p "$tools"
  for tool in bash sh env git sort uniq cat grep; do
    ln -sf "$(command -v "$tool")" "$tools/$tool"
  done
  ln -sf "$STUB_BIN_DIR/make" "$tools/make"
  ln -sf "$STUB_BIN_DIR/in-dir" "$tools/in-dir"
  printf '%s' "$tools"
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
  assert_log_contains 'make ensure-dev'
  assert_log_contains 'make fmt-prettier'
  assert_log_contains 'make lint'
  assert_log_contains 'make test-unit-all'
  run grep -E '^make (.* )?format( |$)' "$COMMAND_LOG"
  [ "$status" -ne 0 ]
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
  assert_log_contains 'make -s ensure-dev'
  assert_log_contains 'make -s lint-commit-message'
  assert_log_contains 'stdin feat(#1): add a thing'
  run grep -F 'bunx' "$COMMAND_LOG"
  [ "$status" -ne 0 ]
}

@test "commit-msg propagates the commit linter's rejection" {
  printf 'not conventional\n' > "$BATS_TEST_TMPDIR/msg"

  LINT_REJECTS=1 run_hook commit-msg "$BATS_TEST_TMPDIR/msg"

  [ "$status" -ne 0 ]
  assert_log_contains 'make -s lint-commit-message'
  assert_log_contains 'stdin not conventional'
}

@test "pre-commit inside the dev container calls the tools directly and skips Docker-only gates" {
  printf 'staged\n' >> "$REPO_DIR/tracked.txt"
  git -C "$REPO_DIR" add tracked.txt
  local path_without_docker
  path_without_docker="$(dev_container_path)"

  PATH="$path_without_docker" run_hook pre-commit

  [ "$status" -eq 0 ]
  git -C "$REPO_DIR" diff --cached -- tracked.txt | grep -q '^+formatted$'
  assert_log_contains 'make EXEC_DEV_TTYLESS= UNIT_TESTS=env fmt-prettier'
  assert_log_contains 'make EXEC_DEV_TTYLESS= UNIT_TESTS=env lint-in-dev'
  assert_log_contains 'make EXEC_DEV_TTYLESS= UNIT_TESTS=env test-unit-all'
  run grep -F 'ensure-dev' "$COMMAND_LOG"
  [ "$status" -ne 0 ]
}

@test "commit-msg inside the dev container lints the message without Docker" {
  printf 'feat(#1): add a thing\n' > "$BATS_TEST_TMPDIR/msg"
  local path_without_docker
  path_without_docker="$(dev_container_path)"

  PATH="$path_without_docker" run_hook commit-msg "$BATS_TEST_TMPDIR/msg"

  [ "$status" -eq 0 ]
  assert_log_contains 'make -s EXEC_DEV_TTYLESS= lint-commit-message'
  assert_log_contains 'stdin feat(#1): add a thing'
  run grep -F 'ensure-dev' "$COMMAND_LOG"
  [ "$status" -ne 0 ]
}

@test "lint-in-dev runs every CI lint target except the ones that start their own container" {
  PATH="${PATH#"$STUB_BIN_DIR:"}" run make --no-print-directory -C "$PROJECT_ROOT" -n lint-in-dev

  [ "$status" -eq 0 ]
  assert_output_contains 'EXEC_DEV_TTYLESS= check-env-sync'
  assert_output_contains 'lint-oxlint lint-tsc'
  assert_output_contains 'lint-i18n lint-security-headers'
  [[ "$output" != *lint-metrics* ]]
  [[ "$output" != *lint-shell* ]]
  [[ "$output" != *lint-actionlint* ]]
  [[ "$output" != *lint-compose* ]]
}
