#pragma once

#include <cstddef>
#include <cstdint>
#include <numbers>

namespace arkhe {

inline constexpr float kPi = std::numbers::pi_v<float>;
inline constexpr float kTwoPi = 2.0F * kPi;
inline constexpr float kDefaultFixedDt = 1.0F / 60.0F;
inline constexpr float kMaxFrameDt = 0.25F;
inline constexpr float kEpsilon = 1.0e-6F;
inline constexpr std::size_t kFloatsPerVec3 = 3;

} // namespace arkhe
