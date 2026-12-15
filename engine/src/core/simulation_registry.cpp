#include "arkhe/interfaces/simulation_registry.hpp"

#include <algorithm>
#include <utility>

namespace arkhe {

SimulationRegistry& SimulationRegistry::instance() noexcept {
    static SimulationRegistry registry;
    return registry;
}

Result<void> SimulationRegistry::registerSimulation(std::string_view id, Creator creator) {
    if (id.empty() || !creator) {
        return std::unexpected(Error{
            .code = ErrorCode::kInvalidParameter,
            .message = "Simulation ID and creator must be non-empty",
        });
    }

    if (creators_.contains(id)) {
        return std::unexpected(Error{
            .code = ErrorCode::kDuplicateSimulationId,
            .message = "Simulation ID is already registered",
        });
    }

    creators_.emplace(std::string(id), std::move(creator));
    return {};
}

Result<std::unique_ptr<ISimulation>> SimulationRegistry::create(std::string_view id) const {
    const auto it = creators_.find(id);
    if (it == creators_.end()) {
        return std::unexpected(Error{
            .code = ErrorCode::kSimulationNotFound,
            .message = "Requested simulation ID was not found in registry",
        });
    }

    auto sim = it->second();
    if (!sim) {
        return std::unexpected(Error{
            .code = ErrorCode::kInvalidState,
            .message = "Simulation creator returned null",
        });
    }

    sim->init();
    return sim;
}

bool SimulationRegistry::contains(std::string_view id) const noexcept {
    return creators_.contains(id);
}

std::vector<std::string> SimulationRegistry::registeredIds() const {
    std::vector<std::string> ids;
    ids.reserve(creators_.size());
    for (const auto& [id, _] : creators_) {
        ids.push_back(id);
    }
    std::ranges::sort(ids);
    return ids;
}

} // namespace arkhe
