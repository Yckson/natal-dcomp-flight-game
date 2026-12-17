#include <Arduino.h>
#include <Preferences.h>
#include <WiFi.h>
#include <ESPmDNS.h>
#include <Wire.h>
#include "config.h"
#include "controller_settings.hpp"
#include "mpu6050.hpp"
#include "status_leds.hpp"

constexpr int sdaPin = 2;
constexpr int sclPin = 1;
constexpr int redLed = 3;
constexpr int greenLed = 4;
constexpr uint32_t startupMs = 400;
constexpr uint32_t sensorRetryMs = 1000;
constexpr uint32_t sensorWarmupMs = 100;


#ifndef FLIGHT_SENSOR_FRONT
#define FLIGHT_SENSOR_FRONT SensorAxis::negative_z
#endif

// Comandos 1 a 6 no monitor serial, na mesma ordem documentada no README.
constexpr SensorAxis frontAxes[] = {
    SensorAxis::positive_x, SensorAxis::negative_x,
    SensorAxis::positive_y, SensorAxis::negative_y,
    SensorAxis::positive_z, SensorAxis::negative_z
};

Mpu6050 sensor;
SensorAxis mountingFront = FLIGHT_SENSOR_FRONT;
Orientation orientation{mountingFront};
Preferences mountingConfig;
bool mountingConfigReady = false;
bool printSensorSample = false;
WiFiServer server(80);
WiFiClient stream, request;
String headers;
uint32_t requestedAt = 0;
bool serving = false;
uint32_t lastSend = 0;
uint32_t lastSample = 0;
uint32_t sensorStarted = 0;
uint32_t lastSensorAttempt = 0;
uint32_t statusSince = 0;

Status status = Status::starting;
bool busReady = false;
bool sensorReady = false;



bool hadConnection = false;

void update_leds(Status next, uint32_t now) {
    if(next != status) {
        status = next;
        statusSince = now;
        if(status == Status::operational)
            Serial.println("Simulador conectado.");
        else if(status == Status::disconnected)
            Serial.println("Comunicacao com o simulador perdida.");
    }
    const auto levels = led_levels(status, now - statusSince);
    digitalWrite(redLed, levels.red ? HIGH : LOW);
    digitalWrite(greenLed, levels.green ? HIGH : LOW);
}

void set_front_axis(SensorAxis axis) {
    mountingFront = axis;
    orientation = Orientation{mountingFront};
    stream.stop();
}

void update_serial() {
    for(int i = 0; i < 16 && Serial.available(); ++i) {
        const int command = Serial.read();
        if(command == '?') {
            printSensorSample = true;
        } else if(command == '0') {
            set_front_axis(FLIGHT_SENSOR_FRONT);
            Serial.println(mountingConfigReady && (!mountingConfig.isKey("front") || mountingConfig.remove("front"))
                ? "Frente padrao restaurada."
                : "Frente padrao aplicada nesta sessao.");
        } else if(command >= '1' && command <= '6') {
            const uint8_t choice = command - '1';
            set_front_axis(frontAxes[choice]);
            const bool saved = mountingConfigReady && mountingConfig.putUChar("front", choice) == 1;
            Serial.printf(saved ? "Frente %c salva. Posicione o controle no neutro.\n"
                                : "Frente %c aplicada apenas nesta sessao.\n", command);
        }
    }
}

void update_sensor(uint32_t now) {
    if(!sensorReady) {
        if(now - lastSensorAttempt < sensorRetryMs)
            return;
        lastSensorAttempt = now;
        if(!busReady) {
            busReady = Wire.begin(sdaPin, sclPin);
            Wire.setTimeOut(5);
        }
        sensorReady = busReady && sensor.begin();
        if(sensorReady) {
            sensorStarted = now;
            lastSample = now;
            Serial.println("MPU6050 encontrado. Mantenha o controlador imovel para calibrar.");
        } else {
            Serial.println("MPU6050 indisponivel no I2C.");
        }
        return;
    }

    if(now - sensorStarted < sensorWarmupMs || now - lastSample < settings::samplePeriodMs)
        return;

    SensorSample sample{};
    if(!sensor.read(sample)) {
        sensorReady = false;
        lastSensorAttempt = now;
        orientation = Orientation{mountingFront};
        stream.stop();
        Serial.println("Falha de leitura do MPU6050. Tentando recuperar.");
        return;
    }

    if(printSensorSample) {
        Serial.printf("IMU: a=%+.3f,%+.3f,%+.3f g; giro=%+.1f,%+.1f,%+.1f graus/s\n",
                      sample.ax, sample.ay, sample.az, sample.gx, sample.gy, sample.gz);
        printSensorSample = false;
    }

    const bool wasReady = orientation.ready();
    const bool frontWasVertical = orientation.front_is_vertical();
    const float dt = std::min(now - lastSample, uint32_t{50}) / 1000.0f;
    orientation.update(sample, dt);
    lastSample = now;
    if(!wasReady && orientation.ready())
        Serial.println("Calibracao concluida.");
    else if(!frontWasVertical && orientation.front_is_vertical())
        Serial.println("A frente configurada esta na vertical. Confira a posicao neutra ou ajuste o eixo pelo serial.");
}

void update_network(uint32_t now) {
    if(!WiFi.isConnected()) {
        if(serving) {
            request.stop();
            stream.stop();
            server.end();
            MDNS.end();
            serving = false;
        }
        return;
    }
    if(!serving) {
        WiFi.setSleep(false);
        server.begin();
        serving = true;
        Serial.print("Wi-Fi conectado: ");
        Serial.println(WiFi.localIP());
        if(MDNS.begin("aviao-dcomp"))
            MDNS.addService("http", "tcp", 80);
        else
            Serial.println("Erro mDNS.");
    }

    // Leia o pedido em partes para manter a amostragem da IMU a 100 Hz.
    if(!request.connected()) {
        request = server.accept();
        headers = "";
        requestedAt = now;
    }
    if(request.connected()) {
        if(now - requestedAt > 2000 || headers.length() >= 2048) {
            request.stop();
            return;
        }
        for(int i = 0; i < 256 && request.available(); ++i) {
            headers += char(request.read());
            if(!headers.endsWith("\r\n\r\n")) continue;
            if(!headers.startsWith("GET /flight HTTP/") || !orientation.ready() || stream.connected()) {
                request.print("HTTP/1.1 503 Busy\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n");
                request.stop();
            } else {
                stream = request;
                request = WiFiClient();
                stream.setNoDelay(true);
                stream.print("HTTP/1.1 200 OK\r\nContent-Type: application/x-ndjson\r\n"
                             "Access-Control-Allow-Origin: *\r\nCache-Control: no-store\r\n"
                             "X-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n");
                hadConnection = true;
            }
            break;
        }
    }
    if(stream.connected() && now - lastSend >= settings::sendPeriodMs) {
        lastSend = now;
        const auto v = orientation.attitude();
        const auto tilt = acceleration_angles(v);
        if(!stream.printf("[%.3f,%.3f,%.4f,%.4f,%.4f]\n", normalize_angle(tilt.roll, false),
                          normalize_angle(tilt.pitch, true), v.x, v.y, v.z))
            stream.stop();
    }
}

Status controller_status(uint32_t now) {
    if(!sensorReady)
        return Status::sensor_fault;
    if(!orientation.ready())
        return Status::calibrating;
    if(WiFi.status() != WL_CONNECTED)
        return hadConnection ? Status::disconnected : Status::joining_wifi;
    if(stream.connected())
        return Status::operational;
    return hadConnection ? Status::disconnected : Status::waiting;
}

void setup() {
    pinMode(redLed, OUTPUT);
    pinMode(greenLed, OUTPUT);
    statusSince = millis();
    update_leds(Status::starting, statusSince);
    Serial.begin(115200);
    mountingConfigReady = mountingConfig.begin("flight-mount", false);
    if(mountingConfigReady) {
        const uint8_t choice = mountingConfig.getUChar("front", 255);
        if(choice < sizeof(frontAxes) / sizeof(frontAxes[0]))
            set_front_axis(frontAxes[choice]);
    }

    WiFi.mode(WIFI_STA);
    WiFi.setAutoReconnect(true);
    WiFi.onEvent([](WiFiEvent_t, WiFiEventInfo_t info) {
        Serial.printf("Wi-Fi desconectado. Motivo: %u\n",
                      static_cast<unsigned int>(info.wifi_sta_disconnected.reason));
    }, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
    WiFi.begin(config::wifiSsid, config::wifiPassword);
    lastSensorAttempt = statusSince - sensorRetryMs;
}

void loop() {
    const uint32_t now = millis();
    if(status == Status::starting && now - statusSince < startupMs)
        return;

    update_serial();
    update_sensor(now);
    update_network(now);
    update_leds(controller_status(now), now);
}
