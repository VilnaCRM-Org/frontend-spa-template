#!/bin/bash
set -e

NETWORK_NAME=${NETWORK_NAME:-"crm-network"}
CRM_DOMAIN=${CRM_DOMAIN:-"localhost"}
DEV_PORT=${DEV_PORT:-"3000"}
REACT_APP_PROD_PORT=${REACT_APP_PROD_PORT:-"3001"}
PLAYWRIGHT_TEST_PORT=${PLAYWRIGHT_TEST_PORT:-"9324"}
UI_HOST=${UI_HOST:-"0.0.0.0"}
PROD_CONTAINER_NAME=${PROD_CONTAINER_NAME:-"prod"}
PLAYWRIGHT_CONTAINER_NAME=${PLAYWRIGHT_CONTAINER_NAME:-"playwright"}
DEV_CONTAINER_NAME=${DEV_CONTAINER_NAME:-"dev"}
DOCKER_COMPOSE_DEV_FILE=${DOCKER_COMPOSE_DEV_FILE:-"docker-compose.yml"}
DOCKER_COMPOSE_TEST_FILE=${DOCKER_COMPOSE_TEST_FILE:-"docker-compose.test.yml"}
COMMON_HEALTHCHECKS_FILE=${COMMON_HEALTHCHECKS_FILE:-"common-healthchecks.yml"}
:
setup_docker_network() {
    docker network create "$NETWORK_NAME" 2>/dev/null || :
}

remove_temp_container() {
    docker rm -f "$1" >/dev/null 2>&1 || :
}

prepare_temp_container() {
    local name="$1"
    setup_docker_network
    make build DIND=1
    remove_temp_container "$name"
    trap 'remove_temp_container "'"$name"'"' EXIT
    make create-temp-dev-container-dind TEMP_CONTAINER_NAME="$name" NETWORK_NAME="$NETWORK_NAME"
    make copy-source-to-container-dind TEMP_CONTAINER_NAME="$name"
    make install-deps-in-container-dind TEMP_CONTAINER_NAME="$name"
}

run_unit_tests_dind() {
    prepare_temp_container dev-unit
    make run-unit-tests-dind TEMP_CONTAINER_NAME=dev-unit
    remove_temp_container dev-unit
}

run_mutation_tests_dind() {
    prepare_temp_container dev-mutation
    make run-mutation-tests-dind TEMP_CONTAINER_NAME=dev-mutation
    remove_temp_container dev-mutation
}

run_lint_tests_dind() {
    prepare_temp_container dev-lint
    mkdir -p "lint-logs"
    : > "lint-logs/summary.log"
    if make run-eslint-tests-dind TEMP_CONTAINER_NAME=dev-lint; then
        printf "ESLint PASSED\n" | tee -a "lint-logs/summary.log" >/dev/null
    else
        printf "ESLint FAILED\n" | tee -a "lint-logs/summary.log" >/dev/null
    fi
    if make run-typescript-tests-dind TEMP_CONTAINER_NAME=dev-lint; then
        printf "TypeScript check PASSED\n" | tee -a "lint-logs/summary.log" >/dev/null
    else
        printf "TypeScript check FAILED\n" | tee -a "lint-logs/summary.log" >/dev/null
    fi
    if make run-markdown-lint-tests-dind TEMP_CONTAINER_NAME=dev-lint; then
        printf "Markdown linting PASSED\n" | tee -a "lint-logs/summary.log" >/dev/null
    else
        printf "Markdown linting FAILED\n" | tee -a "lint-logs/summary.log" >/dev/null
    fi
    remove_temp_container dev-lint
    if grep -q "FAILED" "lint-logs/summary.log"; then
        exit 1
    fi
}

run_integration_tests_dind() {
    prepare_temp_container dev-integration
    make run-integration-tests-dind TEMP_CONTAINER_NAME=dev-integration
    remove_temp_container dev-integration
}

main() {
    local crm_dir="${1:-.}"
    if [ ! -d "$crm_dir" ]; then
        exit 1
    fi
    cd "$crm_dir"
    run_unit_tests_dind
    run_mutation_tests_dind
    run_integration_tests_dind
    run_lint_tests_dind
}

case "${1:-all}" in
    test-unit)
        run_unit_tests_dind
        ;;
    test-mutation)
        run_mutation_tests_dind
        ;;
    test-lint)
        run_lint_tests_dind
        ;;
    test-integration)
        run_integration_tests_dind
        ;;
    *)
        main "$@"
        ;;
esac


