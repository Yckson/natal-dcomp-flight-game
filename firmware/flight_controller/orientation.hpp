#pragma once

#include "controller_settings.hpp"

#include <algorithm>
#include <cmath>

struct SensorSample {
    float ax, ay, az;     // g
    float gx, gy, gz;     // graus por segundo
};

struct Angles {
    float roll;
    float pitch;
};

enum class SensorAxis { positive_x, negative_x, positive_y, negative_y, positive_z, negative_z };

struct SensorVector {
    float x, y, z;

    SensorVector operator+(SensorVector other) const { return {x + other.x, y + other.y, z + other.z}; }
    SensorVector operator-(SensorVector other) const { return {x - other.x, y - other.y, z - other.z}; }
    SensorVector operator*(float scale) const { return {x * scale, y * scale, z * scale}; }

    float dot(SensorVector other) const {
        return x * other.x + y * other.y + z * other.z;
    }

    SensorVector cross(SensorVector other) const {
        return {y * other.z - z * other.y, z * other.x - x * other.z, x * other.y - y * other.x};
    }

    float length() const { return std::sqrt(dot(*this)); }
};

inline SensorVector axis_vector(SensorAxis axis) {
    switch(axis) {
        case SensorAxis::positive_x: return {1, 0, 0};
        case SensorAxis::negative_x: return {-1, 0, 0};
        case SensorAxis::positive_y: return {0, 1, 0};
        case SensorAxis::negative_y: return {0, -1, 0};
        case SensorAxis::positive_z: return {0, 0, 1};
        case SensorAxis::negative_z: return {0, 0, -1};
    }
    return {};
}

inline Angles acceleration_angles(SensorVector acceleration) {
    constexpr float degreesPerRadian = 57.2957795f;
    return {
        std::atan2(acceleration.y, acceleration.z) * degreesPerRadian,
        std::atan2(-acceleration.x, std::hypot(acceleration.y, acceleration.z)) * degreesPerRadian
    };
}

inline float normalize_angle(float degrees, bool inverted) {
    const float magnitude = std::clamp(
        (std::abs(degrees) - settings::deadZoneDegrees) /
        (settings::fullCommandDegrees - settings::deadZoneDegrees), 0.0f, 1.0f);
    return std::copysign(magnitude, inverted ? -degrees : degrees);
}

class Orientation {
public:
    explicit Orientation(SensorAxis mountingFront = SensorAxis::positive_x)
        : mountingFront{axis_vector(mountingFront)} {}

    [[nodiscard]] bool ready() const {
        return samples == settings::calibrationSamples && !verticalFront;
    }

    [[nodiscard]] bool front_is_vertical() const { return verticalFront; }

    void update(const SensorSample& sample, float dt) {
        const SensorVector acceleration{sample.ax, sample.ay, sample.az};
        const SensorVector gyro{sample.gx, sample.gy, sample.gz};
        const float gravity = acceleration.length();
        if(!ready()) {
            calibrate(acceleration, gyro, gravity);
            return;
        }

        // Integrate world up in sensor coordinates, including inverted flight.
        const auto omega = (gyro - bias) * 0.01745329252f;
        const auto midpoint = vertical + vertical.cross(omega) * (dt * .5f);
        vertical = vertical + midpoint.cross(omega) * dt;
        if(std::abs(gravity - 1.0f) < .2f) {
            const auto measured = acceleration * (1.f / gravity);
            vertical = vertical + (measured - vertical) * (dt / (settings::filterTimeSeconds + dt));
        }
        vertical = vertical * (1.f / vertical.length());
    }

    [[nodiscard]] SensorVector attitude() const {
        return {vertical.dot(forward), vertical.dot(left), vertical.dot(up)};
    }

private:
    void calibrate(SensorVector acceleration, SensorVector gyro, float gravity) {
        if(samples == settings::calibrationSamples)
            samples = 0;
        if(std::abs(gravity - 1.0f) > 0.1f || gyro.length() > 5.0f) {
            samples = 0;
            return;
        }

        const auto direction = acceleration * (1.0f / gravity);
        if(samples == 0)
            anchor = direction;
        // A distância entre direções unitárias equivale a cerca de dois graus.
        if((direction - anchor).length() > 0.035f) {
            samples = 0;
            return;
        }

        const float weight = 1.0f / ++samples;
        meanUp = meanUp + (direction - meanUp) * weight;
        bias = bias + (gyro - bias) * weight;
        if(samples != settings::calibrationSamples)
            return;

        up = meanUp * (1.0f / meanUp.length());
        // Usa a frente configurada e a gravidade para montar os três eixos do controle.
        const auto horizontalFront = mountingFront - up * mountingFront.dot(up);
        const float length = horizontalFront.length();
        verticalFront = length < 0.2f;
        if(!verticalFront) {
            forward = horizontalFront * (1.0f / length);
            left = up.cross(forward);
            vertical = up;
        }
    }

    SensorVector mountingFront;
    SensorVector anchor{}, meanUp{}, bias{};
    SensorVector forward{}, left{}, up{};
    SensorVector vertical{};
    std::uint32_t samples = 0;
    bool verticalFront = false;
};
