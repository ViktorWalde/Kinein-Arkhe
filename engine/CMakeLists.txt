include(${CMAKE_CURRENT_SOURCE_DIR}/cmake/CompilerWarnings.cmake)
include(${CMAKE_CURRENT_SOURCE_DIR}/cmake/EmscriptenFlags.cmake)

option(ARKHE_BUILD_TESTS "Build native Catch2 unit tests" ON)
option(ARKHE_ENABLE_SANITIZERS "Enable ASan and UBSan on native builds" OFF)
option(ARKHE_ENABLE_SIMD "Enable WASM SIMD128 when building with Emscripten" ON)
option(ARKHE_WARNINGS_AS_ERRORS "Treat compiler warnings as errors" OFF)

# ---------------------------------------------------------------------------
# Layer 1A: arkhe_core (Pure C++23 math, interfaces, registry — no exceptions)
# ---------------------------------------------------------------------------
add_library(arkhe_core STATIC
    src/core/simulation_registry.cpp
)
add_library(arkhe::core ALIAS arkhe_core)

target_include_directories(arkhe_core
    PUBLIC
        $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>
)

arkhe_apply_compiler_options(arkhe_core)
arkhe_disable_exceptions(arkhe_core)
if(EMSCRIPTEN AND ARKHE_ENABLE_SIMD)
    target_compile_options(arkhe_core PUBLIC -msimd128)
endif()

# ---------------------------------------------------------------------------
# Layer 1B: arkhe_simulations (Plug-and-play simulation modules — OCP)
# ---------------------------------------------------------------------------
add_subdirectory(src/simulations)

# ---------------------------------------------------------------------------
# Layer 1C: Embind WASM target (only built when targeting Emscripten)
# ---------------------------------------------------------------------------
if(EMSCRIPTEN)
    add_executable(arkhe_wasm
        src/bindings/wasm_bridge.cpp
        $<TARGET_OBJECTS:arkhe_simulations_objs>
    )
    target_link_libraries(arkhe_wasm PRIVATE arkhe::core)
    arkhe_apply_compiler_options(arkhe_wasm)
    arkhe_disable_exceptions(arkhe_wasm)
    arkhe_configure_wasm_target(arkhe_wasm)
endif()

# ---------------------------------------------------------------------------
# Layer 1D: Native unit tests (Catch2 + ASan/UBSan)
# ---------------------------------------------------------------------------
if(ARKHE_BUILD_TESTS AND NOT EMSCRIPTEN)
    add_subdirectory(tests)
endif()
