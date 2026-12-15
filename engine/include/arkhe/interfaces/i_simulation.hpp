#pragma once

#include <cstddef>
#include <cstdint>

namespace arkhe {

class ISimulation {
public:
    virtual ~ISimulation() = default;

    ISimulation(const ISimulation&) = delete;
    ISimulation& operator=(const ISimulation&) = delete;
    ISimulation(ISimulation&&) = delete;
    ISimulation& operator=(ISimulation&&) = delete;

    virtual void init() = 0;
    virtual void reset() = 0;
    virtual void step(float dt) = 0;

    // Generic parameter channel avoids recompiling the JS/WASM bridge for every new lesson variable
    virtual void setParam(std::uint32_t paramId, float value) = 0;

    // Zero-Copy: contiguous (x, y, z) float buffer directly readable from WASM linear memory
    [[nodiscard]] virtual const float* positionData() const noexcept = 0;
    [[nodiscard]] virtual std::size_t elementCount() const noexcept = 0;

protected:
    ISimulation() = default;
};

} // namespace arkhe
