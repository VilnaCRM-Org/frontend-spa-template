#!/usr/bin/env bats

load 'test_helper'

setup() {
  setup_stub_dir
  export SANDBOX="$BATS_TEST_TMPDIR/repo"
  mkdir -p "$SANDBOX/.github" "$SANDBOX/src/i18n"
  printf 'lint-tsc:\n\techo lint\n' > "$SANDBOX/Makefile"
  printf '* @owner\n' > "$SANDBOX/.github/CODEOWNERS"
  printf '{"en":{"translation":{}}}\n' > "$SANDBOX/src/i18n/localization.json"

  cat > "$STUB_BIN_DIR/make" <<'STUB'
#!/usr/bin/env bash
printf 'make %s\n' "$*" >> "${COMMAND_LOG:?}"
if [ "$1" = new-module ]; then
  mkdir -p src/modules/scaffold-probe tests/unit/modules/scaffold-probe \
    tests/e2e/modules/scaffold-probe
  printf '/src/modules/scaffold-probe/ @owner\n' >> .github/CODEOWNERS
  printf '{"en":{"translation":{"probe_list":{}}}}\n' > src/i18n/localization.json
fi
exit 0
STUB
  cat > "$STUB_BIN_DIR/docker" <<'STUB'
#!/usr/bin/env bash
printf 'docker %s\n' "$*" >> "${COMMAND_LOG:?}"
shift 4
if [ "$1" = sh ]; then
  exec "$@"
fi
case " $* " in
  *" jest "*) exit "${JEST_STATUS:-0}" ;;
esac
exit 0
STUB
  chmod +x "$STUB_BIN_DIR/make" "$STUB_BIN_DIR/docker"
}

run_verify() {
  run env SCAFFOLD_VERIFY_TARGETS=lint-tsc "$@" \
    in-dir "$SANDBOX" sh "$PROJECT_ROOT/scripts/ci/verify-scaffold.sh"
}

@test "verify-scaffold runs the generated unit suite with coverage scoped to the module" {
  run_verify

  [ "$status" -eq 0 ]
  assert_log_contains 'make new-module name=scaffold-probe feature=probe-list'
  assert_log_contains 'make new-feature module=scaffold-probe feature=probe-item'
  assert_log_contains 'make lint-tsc'
  assert_log_contains 'env TEST_ENV=client bun x jest --maxWorkers=2 --coverage'
  assert_log_contains '--collectCoverageFrom=src/modules/scaffold-probe/**/*.{ts,tsx}'
  assert_log_contains '--roots=tests/unit --roots=src/modules/scaffold-probe'
  assert_log_contains 'tests/unit/modules/scaffold-probe'
  assert_output_contains 'cleared lint-tsc and its unit coverage gate'
}

@test "verify-scaffold fails when the generated unit suite or its coverage fails" {
  run_verify JEST_STATUS=1

  [ "$status" -eq 1 ]
  assert_output_contains 'below 100% coverage'
}

@test "verify-scaffold restores the merged catalog and CODEOWNERS and removes the probe" {
  local catalog codeowners
  catalog="$(cat "$SANDBOX/src/i18n/localization.json")"
  codeowners="$(cat "$SANDBOX/.github/CODEOWNERS")"

  run_verify JEST_STATUS=1

  [ "$(cat "$SANDBOX/src/i18n/localization.json")" = "$catalog" ]
  [ "$(cat "$SANDBOX/.github/CODEOWNERS")" = "$codeowners" ]
  [ ! -e "$SANDBOX/src/modules/scaffold-probe" ]
  [ ! -e "$SANDBOX/tests/unit/modules/scaffold-probe" ]
  [ ! -e "$SANDBOX/tests/e2e/modules/scaffold-probe" ]
}

@test "verify-scaffold refuses to run without the merged catalog" {
  rm "$SANDBOX/src/i18n/localization.json"

  run_verify

  [ "$status" -eq 2 ]
  assert_output_contains 'src/i18n/localization.json is missing'
  [ ! -s "$COMMAND_LOG" ]
}
