#pragma once

#include <cstdint>

enum class Status {
    starting, sensor_fault, calibrating, joining_wifi, waiting, operational, disconnected
};

struct LedLevels {
    bool red;
    bool green;
};

inline LedLevels led_levels(Status status, std::uint32_t elapsed) {
    switch(status) {
        case Status::starting:     return {true, true};
        case Status::sensor_fault: return {elapsed % 250 < 125, false};
        case Status::calibrating:  return {elapsed % 1000 < 500, false};
        case Status::joining_wifi: return {true, false};
        case Status::waiting:      return {false, elapsed % 1000 < 500};
        case Status::operational:  return {false, true};
        case Status::disconnected: return {true, false};
    }
    return {false, false};
}
