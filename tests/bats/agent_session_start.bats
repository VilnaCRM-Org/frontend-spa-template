#!/usr/bin/env bats

load 'test_helper'

setup() {
  setup_stub_dir
  export SANDBOX="$BATS_TEST_TMPDIR/repo"
  export TOOLS_DIR="$BATS_TEST_TMPDIR/tools"
  mkdir -p "$SANDBOX" "$TOOLS_DIR"

  local tool
  for tool in sh env grep sed; do
    ln -s "$(command -v "$tool")" "$TOOLS_DIR/$tool"
  done

  cat > "$STUB_BIN_DIR/docker" <<'STUB'
#!/bin/sh
case "$1" in
  info) exit "${DOCKER_INFO_STATUS:-0}" ;;
  compose) printf '%b' "${RUNNING_SERVICES:-}" ;;
esac
STUB
  cat > "$STUB_BIN_DIR/make" <<'STUB'
#!/bin/sh
printf 'stub %s output\n' "$1"
exit "${MAKE_STATUS:-0}"
STUB
  chmod +x "$STUB_BIN_DIR/docker" "$STUB_BIN_DIR/make"
}

run_session_start() {
  run env PATH="$STUB_BIN_DIR:$TOOLS_DIR" CLAUDE_PROJECT_DIR="$SANDBOX" "$@" \
    sh "$PROJECT_ROOT/scripts/agent-session-start.sh"
  [ "$status" -eq 0 ]
}

@test "agent-session-start.sh reports a missing docker CLI" {
  rm "$STUB_BIN_DIR/docker"
  run_session_start
  assert_output_contains 'docker: not on PATH'
  assert_output_contains 'compose dev service: not running'
}

@test "agent-session-start.sh reports a docker daemon that does not answer" {
  run_session_start DOCKER_INFO_STATUS=1 RUNNING_SERVICES='dev\n'
  assert_output_contains 'docker: on PATH, daemon not answering'
  assert_output_contains 'compose dev service: not running'
}

@test "agent-session-start.sh reports a stopped dev service" {
  run_session_start RUNNING_SERVICES='mockoon\ndev-tools\n'
  assert_output_contains 'docker: on PATH, daemon answering'
  assert_output_contains 'compose dev service: not running'
  assert_output_not_contains 'make check-node-version'
}

@test "agent-session-start.sh reports the Node check of a running dev service" {
  run_session_start RUNNING_SERVICES='mockoon\ndev\n'
  assert_output_contains 'compose dev service: running'
  assert_output_contains 'make check-node-version: OK'
  assert_output_contains '  stub check-node-version output'
}

@test "agent-session-start.sh reports a failed Node check and still exits 0" {
  run_session_start RUNNING_SERVICES='dev\n' MAKE_STATUS=2
  assert_output_contains 'make check-node-version: FAILED'
  assert_output_contains '  stub check-node-version output'
}

@test "agent-session-start.sh reports whether the BMAD assets are installed" {
  run_session_start
  assert_output_contains 'BMAD assets: _bmad/ missing; install with: bmalph init'

  mkdir "$SANDBOX/_bmad"
  run_session_start
  assert_output_contains 'BMAD assets: _bmad/ present'
}

@test "agent-session-start.sh exits 0 when the project directory does not exist" {
  run_session_start CLAUDE_PROJECT_DIR="$SANDBOX/absent"
  assert_output_not_contains 'BMAD assets'
}
