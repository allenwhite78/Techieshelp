import type { Source } from './kit/sources'
// ESPHome config builder: board, Wi-Fi, API, OTA and common components, with secrets kept as
// !secret references and pin checks for each chip.

export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Over-the-air updates (ESPHome docs)', url: 'https://esphome.io/components/ota/' },
  { label: 'Dallas temperature sensor on the 1-Wire bus (ESPHome docs)', url: 'https://esphome.io/components/sensor/dallas_temp/' },
  { label: 'BME280 sensor (ESPHome docs)', url: 'https://esphome.io/components/sensor/bme280/' },
  { label: 'ESP32 Series datasheet (Espressif)', url: 'https://www.espressif.com/documentation/esp32_datasheet_en.pdf' },
  { label: 'ESP32-C3 Series datasheet (Espressif)', url: 'https://www.espressif.com/documentation/esp32-c3_datasheet_en.pdf' },
  { label: 'ESP32-S3 Series datasheet (Espressif)', url: 'https://documentation.espressif.com/esp32-s3_datasheet_en.html' },
  { label: 'ESP8266EX datasheet (Espressif)', url: 'https://www.espressif.com/sites/default/files/documentation/0a-esp8266ex_datasheet_en.pdf' },
]


export type Chip = 'esp32' | 'esp32c3' | 'esp32s3' | 'esp8266'
export const BOARDS: { key: string; label: string; chip: Chip; board: string }[] = [
  { key: 'esp32dev', label: 'ESP32 DevKit (esp32dev)', chip: 'esp32', board: 'esp32dev' },
  { key: 'c3', label: 'ESP32-C3 DevKitM-1', chip: 'esp32c3', board: 'esp32-c3-devkitm-1' },
  { key: 's3', label: 'ESP32-S3 DevKitC-1', chip: 'esp32s3', board: 'esp32-s3-devkitc-1' },
  { key: 'd1mini', label: 'Wemos D1 mini (ESP8266)', chip: 'esp8266', board: 'd1_mini' },
  { key: 'nodemcu', label: 'NodeMCU v2 (ESP8266)', chip: 'esp8266', board: 'nodemcuv2' },
]

// Pin rules per chip, from the Espressif datasheets and ESPHome docs.
const RULES: Record<Chip, { forbidden: number[]; strapping: number[]; inputOnly: number[]; adc2: number[]; adc: number[]; usb: number[]; max: number }> = {
  esp32: { forbidden: [6, 7, 8, 9, 10, 11], strapping: [0, 2, 5, 12, 15], inputOnly: [34, 35, 36, 37, 38, 39], adc2: [0, 2, 4, 12, 13, 14, 15, 25, 26, 27], adc: [32, 33, 34, 35, 36, 37, 38, 39], usb: [], max: 39 },
  esp32c3: { forbidden: [12, 13, 14, 15, 16, 17], strapping: [2, 8, 9], inputOnly: [], adc2: [5], adc: [0, 1, 2, 3, 4], usb: [18, 19], max: 21 },
  esp32s3: { forbidden: [26, 27, 28, 29, 30, 31, 32], strapping: [0, 3, 45, 46], inputOnly: [], adc2: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], adc: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], usb: [19, 20], max: 48 },
  esp8266: { forbidden: [6, 7, 8, 9, 10, 11], strapping: [0, 2, 15], inputOnly: [], adc2: [], adc: [17], usb: [], max: 17 },
}

export type CompKind = 'dht' | 'bme280' | 'ds18b20' | 'pir' | 'contact' | 'button' | 'relay' | 'led' | 'adc' | 'wifi' | 'uptime'
export const COMPONENTS: { kind: CompKind; label: string; pins: string[]; output?: boolean; analog?: boolean }[] = [
  { kind: 'dht', label: 'DHT22 temperature and humidity', pins: ['Data'] },
  { kind: 'bme280', label: 'BME280 temperature, humidity and pressure (I²C)', pins: ['SDA', 'SCL'] },
  { kind: 'ds18b20', label: 'DS18B20 temperature probe (1-Wire)', pins: ['Data'] },
  { kind: 'pir', label: 'PIR motion sensor', pins: ['Signal'] },
  { kind: 'contact', label: 'Door or window contact (reed switch)', pins: ['Signal'] },
  { kind: 'button', label: 'Push button', pins: ['Signal'] },
  { kind: 'relay', label: 'Relay', pins: ['Control'], output: true },
  { kind: 'led', label: 'Dimmable LED (PWM)', pins: ['PWM'], output: true },
  { kind: 'adc', label: 'Analogue voltage (e.g. battery)', pins: ['ADC'], analog: true },
  { kind: 'wifi', label: 'Wi-Fi signal strength', pins: [] },
  { kind: 'uptime', label: 'Uptime', pins: [] },
]

export type Comp = { kind: CompKind; name: string; pins: number[]; interval: number; extra: string }
export type Spec = { name: string; friendly: string; board: string; framework: 'arduino' | 'esp-idf'; staticIp: string; gateway: string; subnet: string; fallback: boolean; webServer: boolean; deepSleep: number; components: Comp[] }

export const comp = (kind: CompKind, name: string, pins: number[], p: Partial<Comp> = {}): Comp => ({ kind, name, pins, interval: 60, extra: '', ...p })
export const EMPTY: Spec = { name: 'my-device', friendly: 'My device', board: 'esp32dev', framework: 'esp-idf', staticIp: '', gateway: '', subnet: '', fallback: true, webServer: false, deepSleep: 0, components: [] }
export const SAMPLE: Spec = { name: 'hall-sensor', friendly: 'Hall sensor', board: 'esp32dev', framework: 'esp-idf', staticIp: '', gateway: '', subnet: '', fallback: true, webServer: false, deepSleep: 0,
  components: [comp('bme280', 'Hall', [21, 22], { interval: 60, extra: '0x76' }), comp('pir', 'Hall motion', [27]), comp('contact', 'Front door', [26]), comp('relay', 'Hall fan', [23]), comp('adc', 'Supply voltage', [34], { extra: '2' }), comp('wifi', 'Hall sensor Wi-Fi signal', [])] }

export const chipOf = (s: Spec) => BOARDS.find((b) => b.key === s.board)?.chip ?? 'esp32'
const isEsp32 = (c: Chip) => c !== 'esp8266'
const pinName = (chip: Chip, n: number) => (chip === 'esp8266' && n === 17 ? 'A0' : `GPIO${n}`)
const q = (v: string) => (/^[\w .-]*$/.test(v) && !/^(on|off|yes|no|true|false)$/i.test(v) ? v : JSON.stringify(v))
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'device'

export function pinIssues(s: Spec): { level: 'warn' | 'info'; text: string }[] {
  const chip = chipOf(s)
  const r = RULES[chip]
  const out: { level: 'warn' | 'info'; text: string }[] = []
  const used = new Map<number, string>()
  const i2c = s.components.filter((c) => c.kind === 'bme280')
  for (const c of s.components) {
    const def = COMPONENTS.find((d) => d.kind === c.kind)!
    c.pins.forEach((p, idx) => {
      const role = `${c.name || def.label} ${def.pins[idx] ?? ''}`.trim()
      if (p < 0 || p > r.max) { out.push({ level: 'warn', text: `${pinName(chip, p)} doesn’t exist on this chip (${role}).` }); return }
      if (used.has(p) && !(i2c.length > 1 && c.kind === 'bme280')) out.push({ level: 'warn', text: `${pinName(chip, p)} is used twice: ${used.get(p)} and ${role}.` })
      used.set(p, role)
      if (r.forbidden.includes(p)) out.push({ level: 'warn', text: `${pinName(chip, p)} is connected to the flash${chip === 'esp32s3' ? ' or PSRAM' : ''}; using it will crash the board (${role}).` })
      if (r.strapping.includes(p)) out.push({ level: 'info', text: `${pinName(chip, p)} is a strapping pin that sets the boot mode; external pull-ups or -downs on it (${role}) can stop the board booting.` })
      if (r.usb.includes(p)) out.push({ level: 'info', text: `${pinName(chip, p)} is the USB data line; using it stops USB flashing and logs (${role}).` })
      if (def.output && r.inputOnly.includes(p)) out.push({ level: 'warn', text: `${pinName(chip, p)} is input-only and can’t drive ${role}.` })
      if (r.inputOnly.includes(p) && ['pir', 'contact', 'button'].includes(c.kind)) out.push({ level: 'info', text: `${pinName(chip, p)} has no internal pull-up or pull-down; add an external resistor for ${role}.` })
      if (def.analog) {
        if (chip === 'esp8266' && p !== 17) out.push({ level: 'warn', text: `The ESP8266 has one analogue input, A0; ${role} must use it.` })
        else if (isEsp32(chip) && r.adc2.includes(p)) out.push({ level: 'warn', text: `${pinName(chip, p)} is on ADC2, which doesn’t work while Wi-Fi is on. Use an ADC1 pin (${r.adc.map((x) => pinName(chip, x)).join(', ')}).` })
        else if (isEsp32(chip) && !r.adc.includes(p)) out.push({ level: 'warn', text: `${pinName(chip, p)} isn’t an analogue input (${role}).` })
      }
    })
  }
  if (chip === 'esp8266' && s.components.some((c) => c.kind === 'led' && c.pins[0] === 16)) out.push({ level: 'warn', text: 'GPIO16 on the ESP8266 can’t do PWM.' })
  return out
}

export function checks(s: Spec) {
  const out = pinIssues(s)
  if (!/^[a-z0-9-]{1,31}$/.test(s.name)) out.unshift({ level: 'warn', text: 'The device name must be lower case letters, digits and hyphens, up to 31 characters (it becomes the hostname).' })
  if (s.deepSleep > 0 && s.components.some((c) => ['relay', 'led'].includes(c.kind))) out.push({ level: 'info', text: 'With deep sleep, outputs switch off while the board sleeps and commands from Home Assistant are missed.' })
  if (s.staticIp && (!s.gateway || !s.subnet)) out.push({ level: 'warn', text: 'A static IP needs a gateway and subnet too.' })
  if (s.webServer) out.push({ level: 'info', text: 'The web server uses memory and exposes the device on your network; add a username and password or remove it after setup.' })
  return out
}

export function yaml(s: Spec): string {
  const chip = chipOf(s)
  const board = BOARDS.find((b) => b.key === s.board) ?? BOARDS[0]
  const L: string[] = ['esphome:', `  name: ${slug(s.name)}`, `  friendly_name: ${q(s.friendly || s.name)}`, '']
  if (chip === 'esp8266') L.push('esp8266:', `  board: ${board.board}`, '')
  else L.push('esp32:', `  board: ${board.board}`, '  framework:', `    type: ${s.framework}`, '')
  L.push('logger:', '', 'api:', '  encryption:', '    key: !secret api_encryption_key', '', 'ota:', '  - platform: esphome', '    password: !secret ota_password', '')
  L.push('wifi:', '  ssid: !secret wifi_ssid', '  password: !secret wifi_password')
  if (s.staticIp) L.push('  manual_ip:', `    static_ip: ${s.staticIp}`, `    gateway: ${s.gateway || '192.168.1.1'}`, `    subnet: ${s.subnet || '255.255.255.0'}`)
  if (s.fallback) L.push('  ap:', `    ssid: ${q(`${(s.friendly || s.name).slice(0, 20)} Fallback`)}`, '    password: !secret fallback_password', '', 'captive_portal:')
  L.push('')
  if (s.webServer) L.push('web_server:', '  port: 80', '  auth:', '    username: admin', '    password: !secret web_password', '')
  if (s.deepSleep > 0) L.push('deep_sleep:', '  run_duration: 20s', `  sleep_duration: ${s.deepSleep}min`, '')

  const bme = s.components.filter((c) => c.kind === 'bme280')
  if (bme.length) L.push('i2c:', `  sda: ${pinName(chip, bme[0].pins[0])}`, `  scl: ${pinName(chip, bme[0].pins[1])}`, '  scan: true', '')
  const ds = s.components.filter((c) => c.kind === 'ds18b20')
  if (ds.length) L.push('one_wire:', ...ds.map((c, i) => `  - platform: gpio\n    pin: ${pinName(chip, c.pins[0])}\n    id: bus_${i + 1}`), '')

  const sensors: string[] = [], binary: string[] = [], switches: string[] = [], outputs: string[] = [], lights: string[] = []
  ds.forEach((c, i) => sensors.push(`  - platform: dallas_temp`, `    one_wire_id: bus_${i + 1}`, `    name: ${q(`${c.name} temperature`)}`, `    update_interval: ${c.interval}s`))
  for (const c of s.components) {
    const n = q(c.name)
    const pin = pinName(chip, c.pins[0] ?? 0)
    switch (c.kind) {
      case 'dht': sensors.push('  - platform: dht', `    pin: ${pin}`, '    model: DHT22', '    temperature:', `      name: ${q(`${c.name} temperature`)}`, '    humidity:', `      name: ${q(`${c.name} humidity`)}`, `    update_interval: ${c.interval}s`); break
      case 'bme280': sensors.push('  - platform: bme280_i2c', `    address: ${c.extra || '0x76'}`, '    temperature:', `      name: ${q(`${c.name} temperature`)}`, '    humidity:', `      name: ${q(`${c.name} humidity`)}`, '    pressure:', `      name: ${q(`${c.name} pressure`)}`, `    update_interval: ${c.interval}s`); break
      case 'adc': sensors.push('  - platform: adc', `    pin: ${chip === 'esp8266' ? 'A0' : pin}`, `    name: ${n}`, ...(isEsp32(chip) ? ['    attenuation: auto'] : []), `    update_interval: ${c.interval}s`, ...(Number(c.extra) && Number(c.extra) !== 1 ? ['    filters:', `      - multiply: ${Number(c.extra)}`] : [])); break
      case 'wifi': sensors.push('  - platform: wifi_signal', `    name: ${n}`, `    update_interval: ${c.interval}s`); break
      case 'uptime': sensors.push('  - platform: uptime', `    name: ${n}`); break
      case 'pir': binary.push('  - platform: gpio', `    pin: ${pin}`, `    name: ${n}`, '    device_class: motion'); break
      case 'contact': binary.push('  - platform: gpio', '    pin:', `      number: ${pin}`, '      mode:', '        input: true', '        pullup: true', '      inverted: true', `    name: ${n}`, '    device_class: door', '    filters:', '      - delayed_on_off: 100ms'); break
      case 'button': binary.push('  - platform: gpio', '    pin:', `      number: ${pin}`, '      mode:', '        input: true', '        pullup: true', '      inverted: true', `    name: ${n}`, '    filters:', '      - delayed_on: 20ms'); break
      case 'relay': switches.push('  - platform: gpio', `    pin: ${pin}`, `    name: ${n}`, '    restore_mode: RESTORE_DEFAULT_OFF'); break
      case 'led': {
        const id = `${slug(c.name).replace(/-/g, '_')}_pwm`
        outputs.push(`  - platform: ${chip === 'esp8266' ? 'esp8266_pwm' : 'ledc'}`, `    pin: ${pin}`, `    id: ${id}`)
        lights.push('  - platform: monochromatic', `    output: ${id}`, `    name: ${n}`)
        break
      }
    }
  }
  if (sensors.length) L.push('sensor:', ...sensors, '')
  if (binary.length) L.push('binary_sensor:', ...binary, '')
  if (switches.length) L.push('switch:', ...switches, '')
  if (outputs.length) L.push('output:', ...outputs, '', 'light:', ...lights, '')
  return L.join('\n').replace(/\n+$/, '\n')
}

export function secrets(s: Spec, key = '<32-byte base64 key: generate one in the ESPHome dashboard>'): string {
  const L = ['# secrets.yaml: keep this file out of version control', 'wifi_ssid: "your-wifi-name"', 'wifi_password: "your-wifi-password"', `api_encryption_key: "${key}"`, 'ota_password: "choose-a-long-random-password"']
  if (s.fallback) L.push('fallback_password: "choose-a-password"')
  if (s.webServer) L.push('web_password: "choose-a-password"')
  return L.join('\n')
}

export function randomKey(): string {
  const b = new Uint8Array(32)
  globalThis.crypto.getRandomValues(b)
  return btoa(String.fromCharCode(...b))
}
