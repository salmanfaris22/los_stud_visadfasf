#!/usr/bin/env bash
# Build check before a deploy: the same checks as CI, plus a production build of both web apps.
#   scripts/check.sh        everything
#   scripts/check.sh api    backend only (Go build, vet, sqlc diff, tests)
#   scripts/check.sh web    frontend only (typecheck + production build)
# The web build runs in a clean copy of the committed frontend, so a running `pnpm dev` is not touched.
# Go integration tests use TEST_DATABASE_URL (default: local lms_test) and skip when it is not running.
set -euo pipefail
WHAT="${1:-all}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
step() { printf '\n==> %s\n' "$*"; }
case "$WHAT" in all|api|web) ;; *) echo "usage: scripts/check.sh [all|api|web]" >&2; exit 2 ;; esac

if [ "$WHAT" != web ]; then
  cd "$ROOT/backend"
  step "Go: build"
  go build ./...
  step "Go: vet"
  go vet ./...
  # Only with the sqlc version CI uses: another version writes a different header and always differs.
  if command -v sqlc >/dev/null 2>&1 && [ "$(sqlc version 2>/dev/null)" = "v1.31.1" ]; then
    step "sqlc diff"
    sqlc diff
  fi
  step "Go: tests"
  go test ./... -count=1
fi

if [ "$WHAT" != api ]; then
  WORK="$(mktemp -d)"
  trap 'rm -rf "$WORK"' EXIT
  cd "$ROOT/frontend"
  step "Web: packages"
  pnpm install --frozen-lockfile --prefer-offline 2>&1 | tail -1
  step "Web: typecheck"
  if ! pnpm typecheck > "$WORK/typecheck.log" 2>&1; then
    grep -E "error TS|ERR|Failed" "$WORK/typecheck.log" | head -40
    echo "!! typecheck failed" >&2
    exit 1
  fi
  grep -E "Tasks:" "$WORK/typecheck.log" || true

  step "Web: production build of both apps (commit $(git -C "$ROOT" rev-parse --short HEAD))"
  git -C "$ROOT" archive HEAD frontend | tar -x -C "$WORK"
  cd "$WORK/frontend"
  rm -rf e2e && sed -i.bak '/^  - e2e$/d' pnpm-workspace.yaml   # browser tests are not part of the build
  pnpm install --prefer-offline > "$WORK/install.log" 2>&1 || { tail -20 "$WORK/install.log"; exit 1; }
  if ! NEXT_TELEMETRY_DISABLED=1 pnpm build > "$WORK/build.log" 2>&1; then
    tail -40 "$WORK/build.log"
    echo "!! web build failed" >&2
    exit 1
  fi
  grep -E "Tasks:" "$WORK/build.log" || true
fi

step "All checks passed"
