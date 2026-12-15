#pragma once

#include "arkhe/core/error.hpp"
#include "arkhe/interfaces/i_simulation.hpp"

#include <cassert>
#include <functional>
#include <memory>
#include <string>
#include <string_view>
#include <unordered_map>
#include <vector>

namespace arkhe {

// Open/Closed Factory: simulations self-register by string ID without modifying arkhe_core
class SimulationRegistry {
public:
    using Creator = std::function<std::unique_ptr<ISimulation>()>;

    [[nodiscard]] static SimulationRegistry& instance() noexcept;

    [[nodiscard]] Result<void> registerSimulation(std::string_view id, Creator creator);
    [[nodiscard]] Result<std::unique_ptr<ISimulation>> create(std::string_view id) const;
    [[nodiscard]] bool contains(std::string_view id) const noexcept;
    [[nodiscard]] std::vector<std::string> registeredIds() const;

private:
    SimulationRegistry() = default;

    struct StringHash {
        using is_transparent = void;

        [[nodiscard]] std::size_t operator()(std::string_view sv) const noexcept {
            return std::hash<std::string_view>{}(sv);
        }

        [[nodiscard]] std::size_t operator()(const std::string& str) const noexcept {
            return std::hash<std::string_view>{}(str);
        }
    };

    std::unordered_map<std::string, Creator, StringHash, std::equal_to<>> creators_;
};

template <typename SimType> class SimulationRegistrar {
public:
    explicit SimulationRegistrar(std::string_view id) {
        const auto result = SimulationRegistry::instance().registerSimulation(
            id, [] -> std::unique_ptr<ISimulation> { return std::make_unique<SimType>(); });
        assert(result.has_value());
        (void)result;
    }
};

} // namespace arkhe

// NOLINTNEXTLINE(cppcoreguidelines-macro-usage)
#define ARKHE_DETAIL_CONCAT_IMPL(a, b) a##b
// NOLINTNEXTLINE(cppcoreguidelines-macro-usage)
#define ARKHE_DETAIL_CONCAT(a, b) ARKHE_DETAIL_CONCAT_IMPL(a, b)

// NOLINTNEXTLINE(cppcoreguidelines-macro-usage)
#define ARKHE_REGISTER_SIMULATION(SimId, SimClass)                                                 \
    namespace {                                                                                    \
    const ::arkhe::SimulationRegistrar<SimClass> ARKHE_DETAIL_CONCAT(kArkheRegistrar_,             \
                                                                     __LINE__){SimId};             \
    }
