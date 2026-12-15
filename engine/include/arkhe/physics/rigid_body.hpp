#pragma once

#include "arkhe/core/types.hpp"
#include "arkhe/core/vec3.hpp"

namespace arkhe {

// Foundational point-mass / rigid-body kinematic state for Phase 2+ physics modules
struct RigidBody {
    Vec3 position = Vec3::zero();
    Vec3 velocity = Vec3::zero();
    Vec3 accumulatedForce = Vec3::zero();
    float mass = 1.0F;
    float inverseMass = 1.0F;

    constexpr void setMass(float newMass) noexcept {
        if (newMass <= kEpsilon) {
            mass = 0.0F;
            inverseMass = 0.0F;
            return;
        }
        mass = newMass;
        inverseMass = 1.0F / newMass;
    }

    [[nodiscard]] constexpr bool isStatic() const noexcept {
        return inverseMass <= 0.0F;
    }

    constexpr void applyForce(const Vec3& force) noexcept {
        accumulatedForce += force;
    }

    constexpr void clearForces() noexcept {
        accumulatedForce = Vec3::zero();
    }

    [[nodiscard]] constexpr float kineticEnergy() const noexcept {
        return 0.5F * mass * velocity.lengthSquared();
    }
};

} // namespace arkhe
