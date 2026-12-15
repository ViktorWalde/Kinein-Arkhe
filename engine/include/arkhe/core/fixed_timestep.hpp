#pragma once

#include "arkhe/core/types.hpp"

#include <algorithm>
#include <cmath>
#include <concepts>
#include <cstdint>

namespace arkhe {

// Deterministic fixed-timestep accumulator to guarantee numerical stability across frame rates
class FixedTimestep {
public:
    explicit constexpr FixedTimestep(float fixedDt = kDefaultFixedDt,
                                     float maxFrameDt = kMaxFrameDt) noexcept
        : fixedDt_((fixedDt > 0.0F && std::isfinite(fixedDt)) ? fixedDt : kDefaultFixedDt),
          maxFrameDt_((maxFrameDt > 0.0F && std::isfinite(maxFrameDt)) ? maxFrameDt : kMaxFrameDt) {
    }

    template <std::invocable<float> StepFn> std::uint32_t advance(float frameDt, StepFn stepFn) {
        if (!std::isfinite(frameDt) || frameDt <= 0.0F) {
            return 0U;
        }

        accumulator_ += std::min(frameDt, maxFrameDt_);
        std::uint32_t stepsExecuted = 0U;

        while (accumulator_ >= fixedDt_) {
            stepFn(fixedDt_);
            accumulator_ -= fixedDt_;
            ++stepsExecuted;
        }

        return stepsExecuted;
    }

    constexpr void reset() noexcept {
        accumulator_ = 0.0F;
    }

    [[nodiscard]] constexpr float fixedDt() const noexcept {
        return fixedDt_;
    }

    [[nodiscard]] constexpr float accumulator() const noexcept {
        return accumulator_;
    }

    [[nodiscard]] constexpr float interpolationAlpha() const noexcept {
        return accumulator_ / fixedDt_;
    }

private:
    float fixedDt_;
    float maxFrameDt_;
    float accumulator_ = 0.0F;
};

} // namespace arkhe
