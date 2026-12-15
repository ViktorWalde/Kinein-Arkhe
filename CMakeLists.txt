cmake_minimum_required(VERSION 3.28)

project(
    KineinArkhe
    VERSION 0.1.0
    DESCRIPTION "Kinein Arkhe — Open-source C++23/WASM math & physics simulation engine"
    LANGUAGES CXX
)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

if(NOT EMSCRIPTEN)
    enable_testing()
endif()

add_subdirectory(engine)
