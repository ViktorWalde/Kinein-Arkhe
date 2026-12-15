#include "arkhe/core/fixed_timestep.hpp"

#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>
#include <limits>

using Catch::Approx;

TEST_CASE("FixedTimestep runs deterministic substeps and clamps large frames",
          "[core][fixed_timestep]") {
    arkhe::FixedTimestep stepper(0.1F, 0.25F);
    float simulatedTime = 0.0F;

    const auto steps1 = stepper.advance(0.25F, [&](float dt) { simulatedTime += dt; });
    REQUIRE(steps1 == 2U);
    REQUIRE(simulatedTime == Approx(0.2F));
    REQUIRE(stepper.accumulator() == Approx(0.05F));
    REQUIRE(stepper.interpolationAlpha() == Approx(0.5F));

    // A massive frame spike (10s) must be clamped to maxFrameDt (0.25s)
    const auto steps2 = stepper.advance(10.0F, [&](float dt) { simulatedTime += dt; });
    REQUIRE(steps2 == 3U);
    REQUIRE(simulatedTime == Approx(0.5F));

    stepper.reset();
    REQUIRE(stepper.accumulator() == Approx(0.0F));

    // Negative and non-finite frame deltas must be safely ignored
    REQUIRE(stepper.advance(-1.0F, [&](float dt) { simulatedTime += dt; }) == 0U);
    REQUIRE(stepper.advance(std::numeric_limits<float>::quiet_NaN(),
                            [&](float dt) { simulatedTime += dt; }) == 0U);
    REQUIRE(stepper.advance(std::numeric_limits<float>::infinity(),
                            [&](float dt) { simulatedTime += dt; }) == 0U);
    REQUIRE(simulatedTime == Approx(0.5F));
}
