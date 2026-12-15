#include "arkhe/core/vec3.hpp"
#include "arkhe/physics/rigid_body.hpp"

#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

using Catch::Approx;

TEST_CASE("Vec3 arithmetic and geometric operations", "[core][vec3]") {
    constexpr arkhe::Vec3 a{.x = 1.0F, .y = 2.0F, .z = 3.0F};
    constexpr arkhe::Vec3 b{.x = 4.0F, .y = -1.0F, .z = 2.0F};

    constexpr auto sum = a + b;
    REQUIRE(sum.x == Approx(5.0F));
    REQUIRE(sum.y == Approx(1.0F));
    REQUIRE(sum.z == Approx(5.0F));

    constexpr auto diff = a - b;
    REQUIRE(diff.x == Approx(-3.0F));
    REQUIRE(diff.y == Approx(3.0F));
    REQUIRE(diff.z == Approx(1.0F));

    constexpr auto scaled = 2.0F * a;
    REQUIRE(scaled.x == Approx(2.0F));
    REQUIRE(scaled.y == Approx(4.0F));
    REQUIRE(scaled.z == Approx(6.0F));

    REQUIRE(arkhe::Vec3::dot(a, b) == Approx(8.0F));

    constexpr auto crossXY = arkhe::Vec3::cross(arkhe::Vec3::unitX(), arkhe::Vec3::unitY());
    REQUIRE(crossXY == arkhe::Vec3::unitZ());

    const arkhe::Vec3 v345{.x = 3.0F, .y = 4.0F, .z = 0.0F};
    REQUIRE(v345.length() == Approx(5.0F));
    const auto unit = v345.normalized();
    REQUIRE(unit.length() == Approx(1.0F));
    REQUIRE(unit.x == Approx(0.6F));
    REQUIRE(unit.y == Approx(0.8F));

    REQUIRE(arkhe::Vec3::zero().normalized() == arkhe::Vec3::zero());
}

TEST_CASE("RigidBody mass, static flag, and kinetic energy", "[physics][rigid_body]") {
    arkhe::RigidBody body{};
    body.setMass(2.0F);
    body.velocity = {.x = 3.0F, .y = 4.0F, .z = 0.0F};

    REQUIRE_FALSE(body.isStatic());
    REQUIRE(body.inverseMass == Approx(0.5F));
    REQUIRE(body.kineticEnergy() == Approx(25.0F));

    body.setMass(0.0F);
    REQUIRE(body.isStatic());
    REQUIRE(body.inverseMass == Approx(0.0F));
}
