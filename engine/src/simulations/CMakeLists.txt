# Plug-and-play simulation modules (Open/Closed Principle).
# To add a new lesson/phenomenon, create a folder under engine/src/simulations/<name>/
# and append its source file(s) below — arkhe_core and wasm_bridge stay untouched.
set(ARKHE_SIMULATION_SOURCES
    ${CMAKE_CURRENT_SOURCE_DIR}/reference_orbit/reference_orbit_simulation.cpp
)

add_library(arkhe_simulations_objs OBJECT ${ARKHE_SIMULATION_SOURCES})
target_link_libraries(arkhe_simulations_objs PRIVATE arkhe::core)
arkhe_apply_compiler_options(arkhe_simulations_objs)
arkhe_disable_exceptions(arkhe_simulations_objs)
if(EMSCRIPTEN AND ARKHE_ENABLE_SIMD)
    target_compile_options(arkhe_simulations_objs PRIVATE -msimd128)
endif()
