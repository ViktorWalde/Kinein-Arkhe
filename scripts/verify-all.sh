#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

QUICK_WASM=false
if [[ "${1:-}" == "--quick-wasm" ]]; then
    QUICK_WASM=true
fi

echo "=== [1/6] Architecture, Layer Boundaries & Responsibility Discipline ==="
node scripts/check-architecture.mjs

echo "=== [2/6] C++ Formatting (clang-format) ==="
./scripts/check-format.sh

echo "=== [3/6] C++23 Native Debug (ASan/UBSan + Catch2) & clang-tidy ==="
./scripts/build-native.sh native-debug
mapfile -t CPP_TIDY_FILES < <(find engine/src/core engine/src/simulations engine/tests -name '*.cpp' | sort)
clang-tidy --warnings-as-errors='*' -p build/native-debug "${CPP_TIDY_FILES[@]}"

echo "=== [4/6] C++23 Native Release (Optimized + Catch2) ==="
./scripts/build-native.sh native-release

echo "=== [5/6] Engine WASM & Runtime Contract ==="
if [[ -n "${EMSDK:-}" ]]; then
    ./scripts/build-wasm.sh release
    node scripts/test-wasm-contract.mjs
elif [[ "${QUICK_WASM}" == "true" && -f web/public/wasm/arkhe_wasm.wasm && -f web/public/wasm/arkhe_wasm.mjs ]]; then
    echo "EMSDK not loaded in shell; verifying existing web/public/wasm/ artifacts..."
    node scripts/test-wasm-contract.mjs
elif [[ -f web/public/wasm/arkhe_wasm.wasm && -f web/public/wasm/arkhe_wasm.mjs ]]; then
    echo "EMSDK not loaded in shell; verifying existing web/public/wasm/ artifacts (run 'source ~/emsdk/emsdk_env.fish' to also rebuild WASM)..."
    node scripts/test-wasm-contract.mjs
else
    echo "Error: EMSDK is not active and web/public/wasm/arkhe_wasm.wasm is missing." >&2
    echo "Activate Emscripten ('source ~/emsdk/emsdk_env.fish' in Fish) and retry." >&2
    exit 1
fi

echo "=== [6/6] Web Platform (Prettier + ESLint + Vitest + Angular Production Build) ==="
(
    cd web
    npm run format:check
    npm run lint
    NG_CLI_ANALYTICS=false npm run test:ci
    NG_CLI_ANALYTICS=false npm run build
)

echo "=== ALL KINEIN ARKHE CI GATES PASSED ==="
