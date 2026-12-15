#include "arkhe/core/fixed_timestep.hpp"
#include "arkhe/interfaces/i_simulation.hpp"
#include "arkhe/interfaces/simulation_registry.hpp"

#include <cstddef>
#include <cstdint>
#include <emscripten/bind.h>
#include <memory>
#include <string>
#include <vector>

namespace arkhe::bindings {

// RAII wrapper exposed to TypeScript via Embind — closed for modification under OCP
class SimulationHandle {
public:
    explicit SimulationHandle(const std::string& simulationId) {
        auto created = SimulationRegistry::instance().create(simulationId);
        if (created.has_value()) {
            simulation_ = std::move(*created);
        }
    }

    [[nodiscard]] bool isValid() const noexcept {
        return simulation_ != nullptr;
    }

    void reset() {
        if (!simulation_) {
            return;
        }
        timestep_.reset();
        (*simulation_).reset();
    }

    // Advances the simulation using deterministic fixed-timestep substeps
    std::uint32_t advance(float frameDt) {
        if (!simulation_) {
            return 0U;
        }
        return timestep_.advance(frameDt, [this](float fixedDt) { simulation_->step(fixedDt); });
    }

    // Advances exactly one explicit fixed step (useful for single-step debugging in lessons)
    void stepFixed(float dt) {
        if (!simulation_) {
            return;
        }
        simulation_->step(dt);
    }

    void setParam(std::uint32_t paramId, float value) {
        if (!simulation_) {
            return;
        }
        simulation_->setParam(paramId, value);
    }

    // Zero-Copy byte offset into WASM linear memory (divide by 4 for HEAPF32 index)
    [[nodiscard]] std::uintptr_t positionPtr() const noexcept {
        if (!simulation_) {
            return 0U;
        }
        // NOLINTNEXTLINE(cppcoreguidelines-pro-type-reinterpret-cast)
        return reinterpret_cast<std::uintptr_t>(simulation_->positionData());
    }

    [[nodiscard]] std::size_t elementCount() const noexcept {
        if (!simulation_) {
            return 0U;
        }
        return simulation_->elementCount();
    }

private:
    std::unique_ptr<ISimulation> simulation_;
    FixedTimestep timestep_;
};

[[nodiscard]] std::vector<std::string> listSimulationIds() {
    return SimulationRegistry::instance().registeredIds();
}

} // namespace arkhe::bindings

EMSCRIPTEN_BINDINGS(arkhe_wasm_module) {
    emscripten::register_vector<std::string>("StringList");

    emscripten::function("listSimulationIds", &arkhe::bindings::listSimulationIds);

    emscripten::class_<arkhe::bindings::SimulationHandle>("SimulationHandle")
        .constructor<const std::string&>()
        .function("isValid", &arkhe::bindings::SimulationHandle::isValid)
        .function("reset", &arkhe::bindings::SimulationHandle::reset)
        .function("advance", &arkhe::bindings::SimulationHandle::advance)
        .function("stepFixed", &arkhe::bindings::SimulationHandle::stepFixed)
        .function("setParam", &arkhe::bindings::SimulationHandle::setParam)
        .function("positionPtr", &arkhe::bindings::SimulationHandle::positionPtr)
        .function("elementCount", &arkhe::bindings::SimulationHandle::elementCount);
}
