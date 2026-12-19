import type { Candidate, Question } from './kit/advisor'
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'

/** Where the figures in the comparison come from (checked December 2026). */
export const SOURCES: Source[] = [
  { label: 'LoRaWAN EU863-870: data rates, payload sizes and duty cycle (The Things Network, from LoRa Alliance RP002)', url: 'https://www.thethingsnetwork.org/docs/lorawan/regional-parameters/eu868/' },
  { label: 'Wi-Fi CERTIFIED HaLow: sub-1 GHz, about 1 km (Wi-Fi Alliance)', url: 'https://www.wi-fi.org/discover-wi-fi/wi-fi-certified-halow' },
  { label: 'Z-Wave frequencies by country (Silicon Labs)', url: 'https://www.silabs.com/wireless/z-wave/global-regions' },
  { label: 'Bluetooth LE 2M and Coded PHY: 125 kbps to 2 Mbps (Silicon Labs)', url: 'https://docs.silabs.com/bluetooth/latest/general/connections/using-2m-and-le-coded-phy-bt5' },
  { label: 'Thread on IEEE 802.15.4: 250 kbps at 2.4 GHz, border routers (Silicon Labs)', url: 'https://docs.silabs.com/openthread/2.7.3/thread-fundamentals/02-thread-technology-overview' },
  { label: 'LTE-M and NB-IoT networks by country (GSMA Mobile IoT deployment map)', url: 'https://www.gsma.com/iot/deployment-map' },
]
const NO = -Infinity

export const CANDIDATES: Candidate[] = [
  { id: 'wifi', name: 'Wi-Fi (2.4/5 GHz)', summary: 'Uses the network you already have, with plenty of bandwidth and direct IP connectivity. Power-hungry for battery devices.', examples: { Chips: 'ESP32, Raspberry Pi Pico W, Nordic nRF7002', Good: 'Cameras, displays, mains-powered sensors, appliances' }, watch: ['Battery life is months at best, even with deep sleep', 'Corporate Wi-Fi with 802.1X is hard for small devices; plan a separate IoT SSID'] },
  { id: 'halow', name: 'Wi-Fi HaLow (802.11ah)', summary: 'Sub-GHz Wi-Fi with around 1 km range, low power and Mbps-class rates, still IP-native.', examples: { Chips: 'Morse Micro, Newracom', Good: 'Campus and farm sensors, cameras over distance' }, watch: ['Young ecosystem: fewer modules and access points', 'Europe has fewer channels (863–868 MHz), so throughput is lower than in the US'] },
  { id: 'ble', name: 'Bluetooth Low Energy', summary: 'Very low power, in every phone, ideal for short-range devices that talk to an app or a nearby gateway.', examples: { Chips: 'Nordic nRF52/nRF54, TI CC26xx, ESP32-C3', Good: 'Wearables, beacons, phone-configured gadgets, medical devices' }, watch: ['Short range: one room, more with Coded PHY', 'Needs a phone or gateway to reach the internet'] },
  { id: 'zigbee', name: 'Zigbee', summary: 'Mature low-power mesh for building and home automation, with lots of cheap certified devices.', examples: { Chips: 'Silicon Labs EFR32, TI CC2652', Good: 'Lighting, switches, door and motion sensors' }, watch: ['Needs a hub or coordinator', 'Not IP-native; joins Matter only through a bridge'] },
  { id: 'thread', name: 'Thread (with Matter)', summary: 'IPv6 low-power mesh behind the Matter smart home standard, so devices work across Apple, Google, Amazon and SmartThings.', examples: { Chips: 'Nordic nRF52840/nRF54, Silicon Labs EFR32', Good: 'Smart home sensors, locks, blinds, plugs' }, watch: ['Needs a Thread border router (many smart speakers and hubs include one)', 'Matter certification adds cost and time'] },
  { id: 'zwave', name: 'Z-Wave', summary: 'Sub-GHz smart home and security mesh with strict interoperability certification.', examples: { Chips: 'Silicon Labs ZG23, Trident IoT Taurus', Good: 'Alarm sensors, locks, heating controls' }, watch: ['Few chip vendors: Silicon Labs, and Trident IoT since 2024', 'Uses 868.4 MHz in the UK and EU: buy regional devices'] },
  { id: 'lorawan', name: 'LoRaWAN', summary: 'Kilometres of range on a coin cell, for small, infrequent messages. Run your own gateways or use a public or operator network.', examples: { Chips: 'Semtech SX126x, STM32WL', Networks: 'The Things Network, operator LoRaWAN, private ChirpStack', Good: 'Meters, agriculture, environmental and asset sensors' }, watch: ['Tiny payloads (51 bytes at the slowest rates in EU868) and a 1% duty cycle', 'Downlink is limited and slow (Class A waits for an uplink)', 'Firmware updates over the air are slow'] },
  { id: 'nbiot', name: 'NB-IoT', summary: 'Mobile network technology for static, low-data devices with deep indoor coverage and years of battery life using PSM.', examples: { Chips: 'Nordic nRF9151, Quectel BC66', Good: 'Smart meters, parking sensors, static monitors' }, watch: ['Check operator coverage and roaming: not every network supports it', 'Poor for moving devices', 'Latency of seconds'] },
  { id: 'ltem', name: 'LTE-M (Cat-M1)', summary: 'Low-power cellular with handover between cells, around 1 Mbps and voice support: the default for trackers and mobile low-power devices.', examples: { Chips: 'Nordic nRF9151, Quectel BG95', Good: 'Asset trackers, alarms, wearables with their own SIM' }, watch: ['A monthly SIM fee per device', 'Check operator support and roaming agreements for each country'] },
  { id: 'cat1', name: 'LTE Cat 1 / Cat 1 bis', summary: 'Plain 4G at up to about 10 Mbps, available almost everywhere. The usual replacement for 2G and 3G modules.', examples: { Chips: 'Quectel EG915, u-blox LENA-R8', Good: 'Payment terminals, routers, telematics, kiosks' }, watch: ['More power than LTE-M or NB-IoT', 'A monthly SIM fee'] },
  { id: 'ethernet', name: 'Wired Ethernet / PoE', summary: 'The most reliable, fastest and lowest-latency option, with power over the same cable.', examples: { Chips: 'WIZnet W5500, any SoC with a MAC', Good: 'PLCs, cameras, access control, fixed industrial equipment' }, watch: ['Needs cabling to every device', 'Plan segmentation: IoT on its own VLAN'] },
]

export const QUESTIONS: Question[] = [
  { id: 'range', text: 'How far from the nearest gateway, hub or access point?', choices: [
    { v: 'room', label: 'Same room (under 10 m)', effects: [{ c: 'ble', w: 4, why: 'Ideal at room scale' }, { c: 'wifi', w: 2 }, { c: 'zigbee', w: 1 }, { c: 'thread', w: 1 }, { c: 'zwave', w: 1 }, { c: 'lorawan', w: -2, why: 'Overkill for short range' }] },
    { v: 'building', label: 'Around a building, through walls', effects: [{ c: 'zigbee', w: 4, why: 'Mesh extends through a building' }, { c: 'thread', w: 4, why: 'Self-healing IPv6 mesh' }, { c: 'zwave', w: 3, why: 'Sub-GHz mesh gets through walls' }, { c: 'wifi', w: 3, why: 'Uses existing access points' }, { c: 'ble', w: -1, why: 'Needs repeaters or mesh to cover a building' }] },
    { v: 'site', label: 'A campus, farm or industrial site (up to a few km)', effects: [{ c: 'lorawan', w: 5, why: 'Kilometres per gateway' }, { c: 'halow', w: 4, why: 'Around 1 km per access point at Wi-Fi speeds' }, { c: 'nbiot', w: 2 }, { c: 'ltem', w: 2 }, { c: 'ethernet', w: 1 }, { c: 'ble', w: NO, why: 'Range is far too short' }, { c: 'zwave', w: -3 }, { c: 'zigbee', w: -2 }, { c: 'thread', w: -2 }] },
    { v: 'wide', label: 'Spread across a town, region or country', effects: [{ c: 'nbiot', w: 5, why: 'Uses mobile network coverage' }, { c: 'ltem', w: 5, why: 'Uses mobile network coverage' }, { c: 'cat1', w: 4 }, { c: 'lorawan', w: 3, why: 'Public and operator LoRaWAN networks cover many areas' }, { c: 'wifi', w: NO }, { c: 'halow', w: NO }, { c: 'ble', w: NO }, { c: 'zigbee', w: NO }, { c: 'thread', w: NO }, { c: 'zwave', w: NO }, { c: 'ethernet', w: NO }] },
  ] },
  { id: 'power', text: 'How is it powered?', choices: [
    { v: 'mains', label: 'Mains, PoE or vehicle power', effects: [{ c: 'wifi', w: 2 }, { c: 'ethernet', w: 3, why: 'PoE powers and connects with one cable' }, { c: 'cat1', w: 2 }] },
    { v: 'years', label: 'Battery that must last years', effects: [{ c: 'ble', w: 3, why: 'Microamp sleep, short bursts' }, { c: 'lorawan', w: 4, why: 'Years on a primary cell' }, { c: 'nbiot', w: 3, why: 'PSM and eDRX give years of life' }, { c: 'ltem', w: 2 }, { c: 'zigbee', w: 2 }, { c: 'thread', w: 2, why: 'Sleepy end devices' }, { c: 'zwave', w: 2 }, { c: 'wifi', w: -4, why: 'Wi-Fi association costs too much energy' }, { c: 'cat1', w: -3 }, { c: 'ethernet', w: NO }, { c: 'halow', w: 1 }] },
    { v: 'recharge', label: 'Rechargeable, charged every few days or weeks', effects: [{ c: 'ble', w: 2 }, { c: 'ltem', w: 2 }, { c: 'wifi', w: 1 }, { c: 'cat1', w: 1 }, { c: 'ethernet', w: NO }] },
    { v: 'harvest', label: 'Energy harvesting (solar, kinetic)', effects: [{ c: 'ble', w: 3, why: 'Lowest energy per message' }, { c: 'lorawan', w: 3 }, { c: 'zigbee', w: 1, why: 'Zigbee Green Power suits switches' }, { c: 'wifi', w: -3 }, { c: 'cat1', w: -4 }, { c: 'ethernet', w: NO }] },
  ] },
  { id: 'data', text: 'How much data?', choices: [
    { v: 'tiny', label: 'A few bytes, a few times an hour', effects: [{ c: 'lorawan', w: 3, why: 'Designed for small, infrequent messages' }, { c: 'nbiot', w: 2 }, { c: 'zigbee', w: 1 }, { c: 'ble', w: 1 }] },
    { v: 'small', label: 'Readings every minute, occasional larger messages', effects: [{ c: 'ltem', w: 2 }, { c: 'thread', w: 2 }, { c: 'zigbee', w: 1 }, { c: 'wifi', w: 1 }, { c: 'lorawan', w: -2, why: 'Duty cycle and fair use limit messages per hour' }] },
    { v: 'media', label: 'Audio, images or video', effects: [{ c: 'wifi', w: 5, why: 'Tens of Mbps and more' }, { c: 'ethernet', w: 5 }, { c: 'cat1', w: 3 }, { c: 'halow', w: 2 }, { c: 'lorawan', w: NO, why: 'Far too little bandwidth' }, { c: 'nbiot', w: NO }, { c: 'zigbee', w: NO }, { c: 'zwave', w: NO }, { c: 'thread', w: -3 }, { c: 'ble', w: -2 }, { c: 'ltem', w: -2 }] },
  ] },
  { id: 'downlink', text: 'How quickly must it respond to commands?', choices: [
    { v: 'rare', label: 'Rarely sent commands; minutes is fine', effects: [{ c: 'lorawan', w: 1 }, { c: 'nbiot', w: 1 }] },
    { v: 'seconds', label: 'Within a few seconds', effects: [{ c: 'zigbee', w: 1 }, { c: 'thread', w: 1 }, { c: 'zwave', w: 1 }, { c: 'wifi', w: 1 }, { c: 'ltem', w: 1 }, { c: 'lorawan', w: -3, why: 'Class A devices only listen after they send' }, { c: 'nbiot', w: -2, why: 'Sleeping devices wake on a schedule' }] },
    { v: 'realtime', label: 'Real-time control (under 100 ms)', effects: [{ c: 'ethernet', w: 5, why: 'Deterministic, lowest latency' }, { c: 'wifi', w: 2 }, { c: 'ble', w: 1 }, { c: 'lorawan', w: NO }, { c: 'nbiot', w: NO }, { c: 'ltem', w: -2 }, { c: 'cat1', w: -1 }] },
  ] },
  { id: 'infra', text: 'What infrastructure can you use?', choices: [
    { v: 'existing', label: 'Our existing Wi-Fi or network', effects: [{ c: 'wifi', w: 4, why: 'No new infrastructure' }, { c: 'ethernet', w: 3 }] },
    { v: 'own', label: 'We can install gateways or hubs', effects: [{ c: 'lorawan', w: 2, why: 'A gateway covers a whole site' }, { c: 'zigbee', w: 2 }, { c: 'thread', w: 2 }, { c: 'zwave', w: 2 }, { c: 'halow', w: 2 }] },
    { v: 'carrier', label: 'None: use a mobile network', effects: [{ c: 'ltem', w: 4 }, { c: 'nbiot', w: 4 }, { c: 'cat1', w: 4 }, { c: 'lorawan', w: 1, why: 'Only where a public LoRaWAN network covers you' }, { c: 'zigbee', w: NO }, { c: 'thread', w: NO }, { c: 'zwave', w: NO }, { c: 'halow', w: NO }, { c: 'ethernet', w: NO }, { c: 'wifi', w: -3 }] },
    { v: 'phone', label: 'The user’s phone', effects: [{ c: 'ble', w: 6, why: 'Every phone has Bluetooth LE' }, { c: 'wifi', w: 1 }] },
  ] },
  { id: 'market', text: 'What kind of product?', choices: [
    { v: 'home', label: 'Consumer smart home', effects: [{ c: 'thread', w: 4, why: 'Matter works across the big smart home platforms' }, { c: 'wifi', w: 2, why: 'Matter also runs over Wi-Fi' }, { c: 'zigbee', w: 2 }, { c: 'zwave', w: 1 }, { c: 'ble', w: 1, why: 'Used for Matter commissioning' }] },
    { v: 'building', label: 'Commercial building or industrial', effects: [{ c: 'ethernet', w: 2 }, { c: 'zigbee', w: 1 }, { c: 'lorawan', w: 1 }, { c: 'wifi', w: 1 }] },
    { v: 'outdoor', label: 'Utilities, agriculture or environment', effects: [{ c: 'lorawan', w: 3 }, { c: 'nbiot', w: 3 }, { c: 'ltem', w: 1 }] },
    { v: 'wearable', label: 'Wearable or personal device', effects: [{ c: 'ble', w: 4 }, { c: 'ltem', w: 1, why: 'For wearables that work without a phone' }] },
    { v: 'assets', label: 'Tracking vehicles or assets', effects: [{ c: 'ltem', w: 5, why: 'Handover between cells and low power' }, { c: 'cat1', w: 3 }, { c: 'lorawan', w: 1 }, { c: 'nbiot', w: -2, why: 'Poor support for moving devices' }] },
  ] },
  { id: 'fees', text: 'Are monthly connectivity fees acceptable?', choices: [
    { v: 'yes', label: 'Yes', effects: [] },
    { v: 'no', label: 'No, no recurring fees', effects: [{ c: 'nbiot', w: -4, why: 'Needs a SIM plan' }, { c: 'ltem', w: -4, why: 'Needs a SIM plan' }, { c: 'cat1', w: -4, why: 'Needs a SIM plan' }, { c: 'lorawan', w: 1, why: 'Free with your own gateways or community networks' }] },
  ] },
]

export const SPECS = [
  { id: 'wifi', range: '30–50 m indoors', rate: '10s to 100s of Mbps', power: 'High', topology: 'Star', band: '2.4 / 5 / 6 GHz', ip: 'Yes' },
  { id: 'halow', range: 'About 1 km', rate: '150 kbps – tens of Mbps', power: 'Low–medium', topology: 'Star (relay)', band: '863–868 MHz (EU)', ip: 'Yes' },
  { id: 'ble', range: '10–50 m (more with Coded PHY)', rate: '125 kbps – 2 Mbps', power: 'Very low', topology: 'Point-to-point, mesh', band: '2.4 GHz', ip: 'Via gateway' },
  { id: 'zigbee', range: '10–30 m per hop, mesh', rate: '250 kbps', power: 'Very low', topology: 'Mesh', band: '2.4 GHz', ip: 'Via hub' },
  { id: 'thread', range: '10–30 m per hop, mesh', rate: '250 kbps', power: 'Very low', topology: 'Mesh', band: '2.4 GHz', ip: 'Yes (IPv6)' },
  { id: 'zwave', range: '30–40 m per hop, mesh', rate: 'Up to 100 kbps', power: 'Very low', topology: 'Mesh', band: '868.4 MHz (UK/EU)', ip: 'Via hub' },
  { id: 'lorawan', range: '2–5 km urban, 15 km+ rural', rate: '0.25–11 kbps (EU868)', power: 'Very low', topology: 'Star of stars', band: '863–870 MHz (EU)', ip: 'Via network server' },
  { id: 'nbiot', range: 'Mobile coverage, deep indoor', rate: 'Tens of kbps', power: 'Very low (PSM)', topology: 'Cellular', band: 'Licensed LTE bands', ip: 'Yes' },
  { id: 'ltem', range: 'Mobile coverage', rate: 'About 1 Mbps', power: 'Low (PSM, eDRX)', topology: 'Cellular', band: 'Licensed LTE bands', ip: 'Yes' },
  { id: 'cat1', range: 'Mobile coverage', rate: 'About 10 / 5 Mbps', power: 'Medium', topology: 'Cellular', band: 'Licensed LTE bands', ip: 'Yes' },
  { id: 'ethernet', range: '100 m per cable run', rate: '10 Mbps – 10 Gbps', power: 'Mains or PoE', topology: 'Switched', band: 'Wired', ip: 'Yes' },
]
