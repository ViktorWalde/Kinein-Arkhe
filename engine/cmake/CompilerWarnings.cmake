function(arkhe_apply_compiler_options target_name)
    target_compile_features(${target_name} PUBLIC cxx_std_23)

    target_compile_options(${target_name} PRIVATE
        -Wall
        -Wextra
        -Wpedantic
        -Wshadow
        -Wconversion
        -Wsign-conversion
        -Wnon-virtual-dtor
        $<$<BOOL:${ARKHE_WARNINGS_AS_ERRORS}>:-Werror>
    )

    # Enable standard library bounds hardening in Debug for both libc++ and libstdc++
    target_compile_definitions(${target_name} PRIVATE
        $<$<CONFIG:Debug>:_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_EXTENSIVE>
        $<$<CONFIG:Debug>:_GLIBCXX_ASSERTIONS>
    )

    if(ARKHE_ENABLE_SANITIZERS AND NOT EMSCRIPTEN)
        target_compile_options(${target_name} PRIVATE
            -fsanitize=address,undefined
            -fno-omit-frame-pointer
        )
        target_link_options(${target_name} PRIVATE
            -fsanitize=address,undefined
        )
    endif()
endfunction()

function(arkhe_disable_exceptions target_name)
    target_compile_options(${target_name} PRIVATE -fno-exceptions)
endfunction()
