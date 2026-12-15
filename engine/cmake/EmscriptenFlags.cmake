function(arkhe_configure_wasm_target target_name)
    if(NOT EMSCRIPTEN)
        return()
    endif()

    if(ARKHE_ENABLE_SIMD)
        target_compile_options(${target_name} PRIVATE -msimd128)
    endif()

    target_link_options(${target_name} PRIVATE
        --bind
        -sMODULARIZE=1
        -sEXPORT_ES6=1
        -sEXPORT_NAME=createArkheModule
        -sENVIRONMENT=web,worker
        -sALLOW_MEMORY_GROWTH=1
        -sEXPORTED_RUNTIME_METHODS=HEAPF32
        -sNO_EXIT_RUNTIME=1
        -sFILESYSTEM=0
        $<$<CONFIG:Release>:-O3>
        $<$<CONFIG:Release>:-flto>
        $<$<CONFIG:Debug>:-gsource-map>
        $<$<CONFIG:Debug>:-sASSERTIONS=2>
    )

    set_target_properties(${target_name} PROPERTIES
        SUFFIX ".mjs"
        RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/wasm"
    )
endfunction()
