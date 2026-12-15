#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

mapfile -t CPP_FILES < <(find engine/include engine/src engine/tests -type f \( -name '*.hpp' -o -name '*.cpp' \) | sort)

if [[ ${#CPP_FILES[@]} -eq 0 ]]; then
    echo "No C++ files found."
    exit 0
fi

if [[ "${1:-}" == "--fix" ]]; then
    clang-format -i "${CPP_FILES[@]}"
    echo "Formatted ${#CPP_FILES[@]} C++ files."
else
    clang-format --dry-run --Werror "${CPP_FILES[@]}"
    echo "Formatting OK (${#CPP_FILES[@]} C++ files)."
fi
