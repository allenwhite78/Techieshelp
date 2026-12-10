---
title: "ESPHome on ESP32: Choosing Safe GPIO Pins"
slug: esphome-esp32-pins-guide
excerpt: "Most ESPHome devices that won't boot, crash on Wi-Fi or read zero from a sensor are wired to the wrong pin. Here's which ESP32, ESP32-C3, ESP32-S3 and ESP8266 pins to avoid, how to keep secrets out of your configs, and a sensible base config."
inShort: "In ESPHome, never use the ESP32 pins wired to flash, and avoid strapping pins for anything with pull-ups or pull-downs. Read analogue values on ADC1 pins because ADC2 doesn’t work while Wi-Fi is on, and keep Wi-Fi passwords and keys in secrets.yaml with the API encrypted."
category: iot
tags: [home-assistant, json-yaml]
seoTitle: "ESPHome on ESP32: Safe GPIO Pins | Techies Help"
metaDescription: "Which ESP32, C3, S3 and ESP8266 pins to avoid in ESPHome (flash, strapping, input-only and ADC2), how to use secrets.yaml, and a safe base config to start."
relatedApp: esphome-builder
keyTakeaways:
  - "Never use the pins wired to flash; avoid strapping pins for anything with pull-ups or pull-downs."
  - "On ESP32 chips, read analogue values on ADC1 pins: ADC2 doesn't work while Wi-Fi is on."
  - "Keep Wi-Fi passwords and keys in secrets.yaml, and encrypt the API."
faqs:
  - question: "Why won't my ESP32 boot after wiring a sensor?"
    answer: "Probably a strapping pin. GPIO0, 2, 5, 12 and 15 on the classic ESP32 are read at boot; a sensor or resistor pulling one the wrong way changes the boot mode or flash voltage."
  - question: "Are the D1–D8 labels GPIO numbers?"
    answer: "No. On ESP8266 boards like the D1 mini, D1 is GPIO5, D2 is GPIO4 and so on. ESPHome accepts either, but mixing them is a common source of mistakes."
  - question: "Do I need an API encryption key?"
    answer: "Yes. It encrypts traffic between the device and Home Assistant. Generate a 32-byte base64 key and keep it in secrets.yaml."
---

# ESPHome on ESP32: Choosing Safe GPIO Pins

ESPHome makes it easy to turn an ESP32 into a sensor or controller with a few lines of YAML. The most common problems aren't in the YAML at all, but in which pins things are connected to.

> **Build a config:** The free [ESPHome Config Builder](https://techieshelp.com/apps/esphome-builder) writes the YAML for common sensors and outputs, checks every pin for your chip, and keeps secrets separate.

## Pins to avoid

| Chip | Never use | Careful: boot (strapping) | Other limits |
| --- | --- | --- | --- |
| ESP32 | GPIO6–11 (flash) | 0, 2, 5, 12, 15 | 34–39 input-only, no pull-ups; ADC2 pins unusable with Wi-Fi |
| ESP32-C3 | GPIO12–17 (flash) | 2, 8, 9 | 18 and 19 are USB |
| ESP32-S3 | GPIO26–32 (flash and PSRAM) | 0, 3, 45, 46 | 19 and 20 are USB |
| ESP8266 | GPIO6–11 (flash) | 0, 2, 15 | One analogue pin (A0); GPIO16 has no PWM |

Strapping pins can work for outputs or buttons, as long as nothing holds them in the wrong state while the chip boots.

## Analogue inputs

The classic ESP32 has two ADCs. ADC2 is used by the Wi-Fi radio, so ADC2 pins can't take readings while Wi-Fi is connected. Use ADC1 pins (GPIO32–39) for battery voltage and analogue sensors. On ESPHome, `attenuation: auto` picks the right range automatically.

## A good base config

```yaml
esphome:
  name: hall-sensor
  friendly_name: Hall sensor

esp32:
  board: esp32dev
  framework:
    type: esp-idf

logger:

api:
  encryption:
    key: !secret api_encryption_key

ota:
  - platform: esphome
    password: !secret ota_password

wifi:
  ssid: !secret wifi_ssid
  password: !secret wifi_password
  ap:
    password: !secret fallback_password

captive_portal:
```

The fallback hotspot and captive portal let you fix Wi-Fi settings without reflashing over USB.

## Secrets

`!secret` pulls values from `secrets.yaml` in the same folder. Keep that file out of version control, and you can share or back up device configs safely.

## Components that changed

If you're following older guides, note that DS18B20 probes now use a `one_wire:` bus with the `dallas_temp` platform, BME280 sensors use `bme280_i2c`, and OTA is a list of platforms. Old configs show warnings or fail to compile until updated.

## Power and sleep

Battery devices should use deep sleep and wake to take readings. Outputs such as relays switch off while the chip sleeps, and the device can't receive commands, so deep sleep suits sensors, not controllers.
