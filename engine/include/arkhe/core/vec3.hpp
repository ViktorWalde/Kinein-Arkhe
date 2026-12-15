#pragma once

#include "arkhe/core/types.hpp"

#include <cmath>

namespace arkhe {

struct Vec3 {
    float x = 0.0F;
    float y = 0.0F;
    float z = 0.0F;

    [[nodiscard]] constexpr bool operator==(const Vec3& other) const noexcept = default;

    [[nodiscard]] constexpr Vec3 operator+(const Vec3& rhs) const noexcept {
        return {.x = x + rhs.x, .y = y + rhs.y, .z = z + rhs.z};
    }

    [[nodiscard]] constexpr Vec3 operator-(const Vec3& rhs) const noexcept {
        return {.x = x - rhs.x, .y = y - rhs.y, .z = z - rhs.z};
    }

    [[nodiscard]] constexpr Vec3 operator-() const noexcept {
        return {.x = -x, .y = -y, .z = -z};
    }

    [[nodiscard]] constexpr Vec3 operator*(float scalar) const noexcept {
        return {.x = x * scalar, .y = y * scalar, .z = z * scalar};
    }

    [[nodiscard]] constexpr Vec3 operator/(float scalar) const noexcept {
        return {.x = x / scalar, .y = y / scalar, .z = z / scalar};
    }

    constexpr Vec3& operator+=(const Vec3& rhs) noexcept {
        x += rhs.x;
        y += rhs.y;
        z += rhs.z;
        return *this;
    }

    constexpr Vec3& operator-=(const Vec3& rhs) noexcept {
        x -= rhs.x;
        y -= rhs.y;
        z -= rhs.z;
        return *this;
    }

    constexpr Vec3& operator*=(float scalar) noexcept {
        x *= scalar;
        y *= scalar;
        z *= scalar;
        return *this;
    }

    [[nodiscard]] constexpr float lengthSquared() const noexcept {
        return (x * x) + (y * y) + (z * z);
    }

    [[nodiscard]] float length() const noexcept {
        return std::sqrt(lengthSquared());
    }

    [[nodiscard]] Vec3 normalized() const noexcept {
        const float len = length();
        if (len <= kEpsilon) {
            return {};
        }
        return *this / len;
    }

    [[nodiscard]] static constexpr float dot(const Vec3& a, const Vec3& b) noexcept {
        return (a.x * b.x) + (a.y * b.y) + (a.z * b.z);
    }

    [[nodiscard]] static constexpr Vec3 cross(const Vec3& a, const Vec3& b) noexcept {
        return {
            .x = (a.y * b.z) - (a.z * b.y),
            .y = (a.z * b.x) - (a.x * b.z),
            .z = (a.x * b.y) - (a.y * b.x),
        };
    }

    [[nodiscard]] static constexpr Vec3 zero() noexcept {
        return {};
    }

    [[nodiscard]] static constexpr Vec3 unitX() noexcept {
        return {.x = 1.0F, .y = 0.0F, .z = 0.0F};
    }

    [[nodiscard]] static constexpr Vec3 unitY() noexcept {
        return {.x = 0.0F, .y = 1.0F, .z = 0.0F};
    }

    [[nodiscard]] static constexpr Vec3 unitZ() noexcept {
        return {.x = 0.0F, .y = 0.0F, .z = 1.0F};
    }
};

[[nodiscard]] constexpr Vec3 operator*(float scalar, const Vec3& vec) noexcept {
    return vec * scalar;
}

} // namespace arkhe
