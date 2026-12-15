#include "arkhe/core/mat4.hpp"

#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

using Catch::Approx;

TEST_CASE("Mat4 identity, translation, scaling, and composition", "[core][mat4]") {
    constexpr auto identity = arkhe::Mat4::identity();
    constexpr arkhe::Vec3 p{.x = 2.0F, .y = -3.0F, .z = 5.0F};

    REQUIRE(identity.transformPoint(p) == p);

    constexpr auto translate = arkhe::Mat4::translation({.x = 10.0F, .y = 20.0F, .z = -5.0F});
    constexpr auto scale = arkhe::Mat4::scale({.x = 2.0F, .y = 3.0F, .z = 4.0F});

    // Apply scale first, then translation: T * S * p
    constexpr auto combined = translate * scale;
    constexpr auto transformed = combined.transformPoint(p);

    REQUIRE(transformed.x == Approx(14.0F));
    REQUIRE(transformed.y == Approx(11.0F));
    REQUIRE(transformed.z == Approx(15.0F));
}
