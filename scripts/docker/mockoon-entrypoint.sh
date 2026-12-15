#!/usr/bin/env sh
# scripts/docker/mockoon-entrypoint.sh - start Mockoon on the environment imported at build
# time from the pinned, checksum-verified OpenAPI document.

set -eu

exec mockoon-cli start --data /app/base.json --port 8080
