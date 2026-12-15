#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

chmod +x .githooks/pre-commit .githooks/pre-push scripts/*.sh scripts/*.mjs
git config core.hooksPath .githooks

echo "Git hooks installed (core.hooksPath=.githooks)."
echo "  - pre-commit: architecture audit + clang-format + Prettier + ESLint"
echo "  - pre-push:   full local CI gate (native ASan/UBSan + Catch2 + clang-tidy + WASM contract + Web tests/build)"
