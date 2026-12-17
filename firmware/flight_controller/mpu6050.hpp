#pragma once

#include <Wire.h>

#include "orientation.hpp"

class Mpu6050 {
public:
    bool begin() {
        for(const std::uint8_t candidate : {0x68, 0x69}) {
            address = candidate;
            std::uint8_t identity = 0;
            if(!read_registers(0x75, &identity, 1) || identity != 0x68)
                continue;

            return write_register(0x6B, 0x01) && // PWR_MGMT_1: acorda e usa PLL do giroscópio
                   write_register(0x1A, 0x03) && // CONFIG: filtro passa-baixas (~44 Hz)
                   write_register(0x19, 1000 / settings::sampleRateHz - 1) && // SMPLRT_DIV
                   write_register(0x1B, 0x10) && // GYRO_CONFIG: ±1000 graus/s
                   write_register(0x1C, 0x00);   // ACCEL_CONFIG: ±2 g
        }
        return false;
    }

    bool read(SensorSample& sample) {
        std::uint8_t bytes[14];
        if(!read_registers(0x3B, bytes, sizeof(bytes)))
            return false;

        // Os bytes 6 e 7 contêm a temperatura, que não é usada.
        sample = {
            signed_value(bytes) / 16384.0f,
            signed_value(bytes + 2) / 16384.0f,
            signed_value(bytes + 4) / 16384.0f,
            signed_value(bytes + 8) / 32.8f,
            signed_value(bytes + 10) / 32.8f,
            signed_value(bytes + 12) / 32.8f
        };
        return true;
    }

private:
    static std::int16_t signed_value(const std::uint8_t* bytes) {
        return static_cast<std::int16_t>((bytes[0] << 8) | bytes[1]);
    }

    bool write_register(std::uint8_t reg, std::uint8_t value) {
        Wire.beginTransmission(address);
        Wire.write(reg);
        Wire.write(value);
        return Wire.endTransmission() == 0;
    }

    bool read_registers(std::uint8_t reg, std::uint8_t* bytes, std::size_t size) {
        Wire.beginTransmission(address);
        Wire.write(reg);
        if(Wire.endTransmission(false) != 0 || Wire.requestFrom(address, size) != size)
            return false;

        for(std::size_t i = 0; i < size; ++i)
            bytes[i] = Wire.read();
        return true;
    }

    std::uint8_t address = 0x68;
};
