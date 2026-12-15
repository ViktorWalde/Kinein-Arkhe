#include "reference_orbit_simulation.hpp"

#include "arkhe/core/types.hpp"
#include "arkhe/interfaces/simulation_registry.hpp"

#include <cmath>
#include <limits>

namespace arkhe::simulations {

void ReferenceOrbitSimulation::init() {
    positions_.assign(kFloatsPerVec3, 0.0F);
    reset();
}

void ReferenceOrbitSimulation::reset() {
    angle_ = 0.0F;
    syncBuffer();
}

void ReferenceOrbitSimulation::step(float dt) {
    if (!std::isfinite(dt) || dt <= 0.0F) {
        return;
    }

    angle_ = std::fmod(angle_ + (angularSpeed_ * dt), kTwoPi);
    syncBuffer();
}

void ReferenceOrbitSimulation::setParam(std::uint32_t paramId, float value) {
    if (!std::isfinite(value) || paramId > std::numeric_limits<std::uint8_t>::max()) {
        return;
    }

    switch (static_cast<Param>(paramId)) {
    case Param::kRadius:
        radius_ = value >= 0.0F ? value : 0.0F;
        break;
    case Param::kAngularSpeed:
        angularSpeed_ = value;
        break;
    case Param::kElevation:
        elevation_ = value;
        break;
    default:
        return;
    }

    syncBuffer();
}

const float* ReferenceOrbitSimulation::positionData() const noexcept {
    return positions_.data();
}

std::size_t ReferenceOrbitSimulation::elementCount() const noexcept {
    return positions_.size() / kFloatsPerVec3;
}

void ReferenceOrbitSimulation::syncBuffer() noexcept {
    if (positions_.size() < kFloatsPerVec3) {
        return;
    }
    positions_[0] = radius_ * std::cos(angle_);
    positions_[1] = elevation_;
    positions_[2] = radius_ * std::sin(angle_);
}

} // namespace arkhe::simulations

ARKHE_REGISTER_SIMULATION("reference_orbit", arkhe::simulations::ReferenceOrbitSimulation)
