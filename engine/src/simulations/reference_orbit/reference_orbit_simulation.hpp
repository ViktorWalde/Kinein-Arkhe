#pragma once

#include "arkhe/interfaces/i_simulation.hpp"

#include <cstddef>
#include <cstdint>
#include <vector>

namespace arkhe::simulations {

// Phase 0 reference simulation: single point orbiting in R^3 (validates OCP, Zero-Copy, setParam)
class ReferenceOrbitSimulation final : public ISimulation {
public:
    enum class Param : std::uint8_t {
        kRadius = 0,
        kAngularSpeed = 1,
        kElevation = 2,
    };

    void init() override;
    void reset() override;
    void step(float dt) override;
    void setParam(std::uint32_t paramId, float value) override;

    [[nodiscard]] const float* positionData() const noexcept override;
    [[nodiscard]] std::size_t elementCount() const noexcept override;

private:
    void syncBuffer() noexcept;

    float radius_ = 2.0F;
    float angularSpeed_ = 1.0F;
    float elevation_ = 0.0F;
    float angle_ = 0.0F;

    std::vector<float> positions_;
};

} // namespace arkhe::simulations
