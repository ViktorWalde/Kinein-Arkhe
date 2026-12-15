#pragma once

#include "arkhe/core/vec3.hpp"

namespace arkhe {

struct RigidBody;

// Composable force field contract (gravity, drag, spring, electrostatic, etc.)
class IForceField {
public:
    virtual ~IForceField() = default;

    IForceField(const IForceField&) = delete;
    IForceField& operator=(const IForceField&) = delete;
    IForceField(IForceField&&) = delete;
    IForceField& operator=(IForceField&&) = delete;

    [[nodiscard]] virtual Vec3 computeForce(const RigidBody& body, float time) const noexcept = 0;

protected:
    IForceField() = default;
};

} // namespace arkhe
