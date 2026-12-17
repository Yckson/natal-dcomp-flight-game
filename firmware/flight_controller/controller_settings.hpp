#pragma once

#include <cstdint>

namespace settings {
constexpr std::uint32_t sampleRateHz = 100;
constexpr std::uint32_t sendRateHz = 50;
constexpr std::uint32_t samplePeriodMs = 1000 / sampleRateHz;
constexpr std::uint32_t sendPeriodMs = 1000 / sendRateHz;
constexpr std::uint32_t timeoutMs = 250;
constexpr float deadZoneDegrees = 5.0f;
constexpr float fullCommandDegrees = 35.0f;
constexpr float filterTimeSeconds = 0.4f;
constexpr std::uint32_t calibrationSamples = sampleRateHz;

static_assert(1000 % sampleRateHz == 0 && 1000 % sendRateHz == 0);
static_assert(deadZoneDegrees >= 0.0f && fullCommandDegrees > deadZoneDegrees);
}
