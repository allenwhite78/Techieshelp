import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { EMPTY, SAMPLE, checks, comp, pinIssues, randomKey, secrets, yaml } from './Esphome.logic'

// ESPHome's !secret tag isn't standard YAML; map it to a string for parsing in tests.
const load = (t: string) => parse(t, { customTags: [{ tag: '!secret', resolve: (v: string) => `secret:${v}` }] })

describe('ESPHome builder', () => {
  it('writes valid YAML with secrets as references', () => {
    const d = load(yaml(SAMPLE))
    expect(d.esphome).toEqual({ name: 'hall-sensor', friendly_name: 'Hall sensor' })
    expect(d.esp32).toEqual({ board: 'esp32dev', framework: { type: 'esp-idf' } })
    expect(d.api.encryption.key).toBe('secret:api_encryption_key')
    expect(d.ota[0]).toEqual({ platform: 'esphome', password: 'secret:ota_password' })
    expect(d.wifi.password).toBe('secret:wifi_password')
  })
  it('adds I2C, sensors, binary sensors and switches', () => {
    const d = load(yaml(SAMPLE))
    expect(d.i2c).toEqual({ sda: 'GPIO21', scl: 'GPIO22', scan: true })
    expect(d.sensor.find((x: { platform: string }) => x.platform === 'bme280_i2c').address).toBe(118) // 0x76
    expect(d.binary_sensor.find((x: { device_class: string }) => x.device_class === 'motion').pin).toBe('GPIO27')
    expect(d.switch[0]).toMatchObject({ platform: 'gpio', pin: 'GPIO23', restore_mode: 'RESTORE_DEFAULT_OFF' })
    expect(d.sensor.find((x: { platform: string }) => x.platform === 'adc').filters).toEqual([{ multiply: 2 }])
  })
  it('uses one_wire with dallas_temp', () => {
    const d = load(yaml({ ...EMPTY, components: [comp('ds18b20', 'Tank', [4])] }))
    expect(d.one_wire[0]).toEqual({ platform: 'gpio', pin: 'GPIO4', id: 'bus_1' })
    expect(d.sensor[0]).toMatchObject({ platform: 'dallas_temp', one_wire_id: 'bus_1' })
  })
  it('writes ESP8266 configs with esp8266_pwm and A0', () => {
    const d = load(yaml({ ...EMPTY, board: 'd1mini', components: [comp('led', 'Desk', [14]), comp('adc', 'Battery', [17])] }))
    expect(d.esp8266.board).toBe('d1_mini')
    expect(d.output[0].platform).toBe('esp8266_pwm')
    expect(d.sensor[0].pin).toBe('A0')
  })
  it('catches flash pins, duplicates, ADC2 with Wi-Fi and input-only outputs', () => {
    const t = pinIssues({ ...EMPTY, components: [comp('relay', 'A', [6]), comp('pir', 'B', [27]), comp('contact', 'C', [27]), comp('adc', 'D', [25]), comp('relay', 'E', [35])] }).map((x) => x.text).join(' ')
    expect(t).toMatch(/GPIO6 is connected to the flash/)
    expect(t).toMatch(/GPIO27 is used twice/)
    expect(t).toMatch(/ADC2/)
    expect(t).toMatch(/GPIO35 is input-only/)
  })
  it('flags strapping and USB pins on the C3', () => {
    const t = pinIssues({ ...EMPTY, board: 'c3', components: [comp('button', 'A', [9]), comp('relay', 'B', [18])] }).map((x) => x.text).join(' ')
    expect(t).toMatch(/GPIO9 is a strapping pin/)
    expect(t).toMatch(/GPIO18 is the USB data line/)
  })
  it('the sample has no warnings', () => {
    expect(checks(SAMPLE).filter((x) => x.level === 'warn')).toEqual([])
  })
  it('validates the device name', () => {
    expect(checks({ ...EMPTY, name: 'Hall Sensor' })[0].text).toMatch(/lower case/)
  })
  it('makes secrets and a 32-byte key', () => {
    expect(secrets(SAMPLE)).toMatch(/fallback_password/)
    expect(atob(randomKey())).toHaveLength(32)
  })
})
