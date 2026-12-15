#pragma once

#include <cstdint>
#include <expected>
#include <string_view>

namespace arkhe {

enum class ErrorCode : std::uint8_t {
    kSimulationNotFound = 1,
    kDuplicateSimulationId = 2,
    kInvalidParameter = 3,
    kInvalidState = 4,
};

struct Error {
    ErrorCode code;
    std::string_view message;
};

template <typename T> using Result = std::expected<T, Error>;

} // namespace arkhe
