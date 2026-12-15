#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

MODE="${1:-release}"

if [[ -z "${EMSDK:-}" ]]; then
    echo "Error: EMSDK environment variable is not set." >&2
    echo "Install Emscripten SDK and run 'source <path-to-emsdk>/emsdk_env.sh' first." >&2
    exit 1
fi

case "${MODE}" in
    debug)
        PRESET="wasm-debug"
        ;;
    release)
        PRESET="wasm-release"
        ;;
    *)
        echo "Usage: $0 [debug|release]" >&2
        exit 1
        ;;
esac

cmake --preset "${PRESET}"
cmake --build --preset "${PRESET}"

mkdir -p web/public/wasm
cp "build/${PRESET}/wasm/arkhe_wasm.mjs" web/public/wasm/
cp "build/${PRESET}/wasm/arkhe_wasm.wasm" web/public/wasm/

if [[ -f "build/${PRESET}/wasm/arkhe_wasm.wasm.map" ]]; then
    cp "build/${PRESET}/wasm/arkhe_wasm.wasm.map" web/public/wasm/
fi

echo "WASM artifacts copied to web/public/wasm/"
