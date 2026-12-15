find_package(Catch2 3 QUIET)

if(NOT Catch2_FOUND)
    include(FetchContent)
    FetchContent_Declare(
        Catch2
        GIT_REPOSITORY https://github.com/catchorg/Catch2.git
        GIT_TAG v3.8.1
    )
    FetchContent_MakeAvailable(Catch2)
endif()

add_executable(arkhe_tests
    test_vec3.cpp
    test_mat4.cpp
    test_fixed_timestep.cpp
    test_simulation_registry.cpp
    $<TARGET_OBJECTS:arkhe_simulations_objs>
)

target_link_libraries(arkhe_tests
    PRIVATE
        arkhe::core
        Catch2::Catch2WithMain
)

arkhe_apply_compiler_options(arkhe_tests)

include(Catch)
catch_discover_tests(arkhe_tests)
