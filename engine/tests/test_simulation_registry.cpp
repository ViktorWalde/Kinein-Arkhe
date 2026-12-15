#include "arkhe/core/types.hpp"
#include "arkhe/interfaces/simulation_registry.hpp"

#include <algorithm>
#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>
#include <cmath>
#include <limits>
#include <span>

using Catch::Approx;

TEST_CASE("SimulationRegistry creates self-registered simulations via OCP", "[registry][ocp]") {
    const auto& registry = arkhe::SimulationRegistry::instance();

    REQUIRE(registry.contains("reference_orbit"));

    const auto ids = registry.registeredIds();
    REQUIRE(std::ranges::find(ids, "reference_orbit") != ids.end());

    auto missing = registry.create("non_existent_simulation");
    REQUIRE_FALSE(missing.has_value());
    REQUIRE(missing.error().code == arkhe::ErrorCode::kSimulationNotFound);

    auto simResult = registry.create("reference_orbit");
    REQUIRE(simResult.has_value());

    auto& sim = *simResult;
    REQUIRE(sim->elementCount() == 1U);
    REQUIRE(sim->positionData() != nullptr);

    sim->setParam(0U, 3.0F);       // radius = 3
    sim->setParam(1U, arkhe::kPi); // angularSpeed = pi rad/s
    sim->setParam(2U, 1.5F);       // elevation = 1.5

    // At t = 0: (3, 1.5, 0)
    const std::span<const float> initialPos(sim->positionData(),
                                            sim->elementCount() * arkhe::kFloatsPerVec3);
    REQUIRE(initialPos[0] == Approx(3.0F).margin(1.0e-5F));
    REQUIRE(initialPos[1] == Approx(1.5F).margin(1.0e-5F));
    REQUIRE(initialPos[2] == Approx(0.0F).margin(1.0e-5F));

    // Advance by 0.5s -> angle = pi/2 -> (0, 1.5, 3)
    sim->step(0.5F);
    const std::span<const float> quarterTurn(sim->positionData(),
                                             sim->elementCount() * arkhe::kFloatsPerVec3);
    REQUIRE(quarterTurn[0] == Approx(0.0F).margin(1.0e-5F));
    REQUIRE(quarterTurn[1] == Approx(1.5F).margin(1.0e-5F));
    REQUIRE(quarterTurn[2] == Approx(3.0F).margin(1.0e-5F));

    (*sim).reset();
    REQUIRE(sim->positionData()[0] == Approx(3.0F).margin(1.0e-5F));

    // Guard against paramId truncation (256 must NOT alias Param::kRadius == 0) and non-finite
    // inputs
    sim->setParam(256U, 99.0F);
    sim->setParam(0U, std::numeric_limits<float>::quiet_NaN());
    sim->setParam(1U, std::numeric_limits<float>::infinity());
    sim->step(std::numeric_limits<float>::quiet_NaN());
    REQUIRE(sim->positionData()[0] == Approx(3.0F).margin(1.0e-5F));
}
