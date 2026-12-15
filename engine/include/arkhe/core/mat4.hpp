#pragma once

#include "arkhe/core/vec3.hpp"

#include <array>
#include <cstddef>

namespace arkhe {

// Column-major 4x4 matrix (compatible with OpenGL / WebGL / Three.js)
struct Mat4 {
    std::array<float, 16> elements{
        1.0F, 0.0F, 0.0F, 0.0F, 0.0F, 1.0F, 0.0F, 0.0F,
        0.0F, 0.0F, 1.0F, 0.0F, 0.0F, 0.0F, 0.0F, 1.0F,
    };

    [[nodiscard]] constexpr bool operator==(const Mat4& other) const noexcept = default;

    [[nodiscard]] constexpr const float* data() const noexcept {
        return elements.data();
    }

    [[nodiscard]] constexpr float& at(std::size_t col, std::size_t row) noexcept {
        return elements[(col * 4U) + row];
    }

    [[nodiscard]] constexpr float at(std::size_t col, std::size_t row) const noexcept {
        return elements[(col * 4U) + row];
    }

    [[nodiscard]] static constexpr Mat4 identity() noexcept {
        return {};
    }

    [[nodiscard]] static constexpr Mat4 translation(const Vec3& offset) noexcept {
        Mat4 result = identity();
        result.at(3, 0) = offset.x;
        result.at(3, 1) = offset.y;
        result.at(3, 2) = offset.z;
        return result;
    }

    [[nodiscard]] static constexpr Mat4 scale(const Vec3& factors) noexcept {
        Mat4 result = identity();
        result.at(0, 0) = factors.x;
        result.at(1, 1) = factors.y;
        result.at(2, 2) = factors.z;
        return result;
    }

    [[nodiscard]] constexpr Vec3 transformPoint(const Vec3& point) const noexcept {
        return {
            .x = (at(0, 0) * point.x) + (at(1, 0) * point.y) + (at(2, 0) * point.z) + at(3, 0),
            .y = (at(0, 1) * point.x) + (at(1, 1) * point.y) + (at(2, 1) * point.z) + at(3, 1),
            .z = (at(0, 2) * point.x) + (at(1, 2) * point.y) + (at(2, 2) * point.z) + at(3, 2),
        };
    }

    [[nodiscard]] constexpr Mat4 operator*(const Mat4& rhs) const noexcept {
        Mat4 result{};
        for (std::size_t col = 0; col < 4U; ++col) {
            for (std::size_t row = 0; row < 4U; ++row) {
                float sum = 0.0F;
                for (std::size_t k = 0; k < 4U; ++k) {
                    sum += at(k, row) * rhs.at(col, k);
                }
                result.at(col, row) = sum;
            }
        }
        return result;
    }
};

} // namespace arkhe
