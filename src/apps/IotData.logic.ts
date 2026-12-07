// Sensor fleet data volume: bytes on the wire per message (payload + protocol + transport + ACKs),
// keep-alives and reconnects, then monthly data per device and fleet, and time-series storage.

export type Format = 'json' | 'cbor' | 'binary' | 'custom'
export type Proto = 'mqtt-tls' | 'mqtt-tcp' | 'https' | 'coap-dtls' | 'lorawan'
export type Engine = 'tsdb' | 'parquet' | 'sql' | 'json'

export type Inputs = {
  devices: number; interval: number; batch: number; fields: number; format: Format; custom: number
  proto: Proto; qos: number; topic: number; keepalive: number; reconnects: number; ipv6: boolean; mtls: boolean
  engine: Engine; rawDays: number; minDays: number; hourDays: number
}
export const DEFAULTS: Inputs = { devices: 500, interval: 60, batch: 1, fields: 4, format: 'json', custom: 24, proto: 'mqtt-tls', qos: 1, topic: 32, keepalive: 300, reconnects: 2, ipv6: false, mtls: true, engine: 'tsdb', rawDays: 30, minDays: 365, hourDays: 1825 }

export const FORMATS: { k: Format; label: string }[] = [
  { k: 'json', label: 'JSON' }, { k: 'cbor', label: 'CBOR / MessagePack' }, { k: 'binary', label: 'Packed binary' }, { k: 'custom', label: 'Custom size' },
]
export const PROTOS: { k: Proto; label: string }[] = [
  { k: 'mqtt-tls', label: 'MQTT over TLS (8883)' }, { k: 'mqtt-tcp', label: 'MQTT without TLS (1883)' }, { k: 'https', label: 'HTTPS POST (reused connection)' }, { k: 'coap-dtls', label: 'CoAP over DTLS (UDP)' }, { k: 'lorawan', label: 'LoRaWAN' },
]
export const ENGINES: { k: Engine; label: string; perValue: number; perRow: number; note: string }[] = [
  { k: 'tsdb', label: 'Time-series database (compressed)', perValue: 3, perRow: 0, note: 'TimescaleDB with compression, InfluxDB, Prometheus: delta and Gorilla-style encoding gets regular sensor data to a few bytes a value' },
  { k: 'parquet', label: 'Parquet files in object storage', perValue: 5, perRow: 2, note: 'Columnar and compressed; good for a data lake read by Athena, Spark or DuckDB' },
  { k: 'sql', label: 'Relational table, one row per reading', perValue: 8, perRow: 48, note: 'Uncompressed rows with an index on device and time; simple but the largest' },
  { k: 'json', label: 'Raw JSON messages (archive)', perValue: 0, perRow: 0, note: 'Messages kept as received, before compression' },
]

// Sizes in bytes. Assumptions are deliberately simple and listed in the note.
const TCPIP = (v6: boolean) => (v6 ? 72 : 52) // IP + TCP with timestamp options
const UDPIP = (v6: boolean) => (v6 ? 48 : 28)
const TLS_REC = 22 // TLS 1.3 record: 5 header + 16 tag + 1 type
const DTLS_REC = 29 // DTLS 1.2 with AES-CCM-8: 13 header + 8 nonce + 8 tag
const LORA_FRAME = 13 // MHDR, DevAddr, FCtrl, FCnt, FPort, MIC
const TLS_HANDSHAKE = 5200 // full TLS 1.3 handshake including a typical server certificate chain
const CLIENT_CERT = 1400

export function readingBytes(s: Inputs) {
  switch (s.format) {
    case 'json': return 18 + s.fields * 16 // {"ts":1733500000, …} plus "key":value, per field
    case 'cbor': return 7 + s.fields * 7
    case 'binary': return 4 + s.fields * 2
    default: return Math.max(0, s.custom)
  }
}
export function payloadBytes(s: Inputs) {
  const b = Math.max(1, Math.round(s.batch))
  const r = readingBytes(s)
  if (s.format === 'json') return b === 1 ? r : r * b + (b - 1) + 2
  if (s.format === 'binary') return r * b + 1
  return r * b + (b > 1 ? 1 : 0)
}

export type Breakdown = { payload: number; protocol: number; security: number; transport: number; acks: number; total: number }
export function perMessage(s: Inputs): Breakdown {
  const p = payloadBytes(s)
  const v6 = s.ipv6
  let protocol = 0, security = 0, transport = 0, acks = 0
  switch (s.proto) {
    case 'mqtt-tls':
    case 'mqtt-tcp': {
      const tls = s.proto === 'mqtt-tls' ? TLS_REC : 0
      protocol = 2 + (p + s.topic + 2 > 127 ? 1 : 0) + 2 + s.topic + (s.qos > 0 ? 2 : 0)
      security = tls
      transport = TCPIP(v6)
      acks = TCPIP(v6) // server's TCP ACK
      if (s.qos > 0) { protocol += 4; security += tls; acks += 2 * TCPIP(v6) } // PUBACK, its segment and our ACK
      break
    }
    case 'https':
      protocol = 260 + 150 // request line and headers; response status and headers
      security = 2 * TLS_REC
      transport = 2 * TCPIP(v6)
      acks = 2 * TCPIP(v6)
      break
    case 'coap-dtls':
      protocol = 4 + 2 + 12 // header, token, Uri-Path and Content-Format options
      security = DTLS_REC
      transport = UDPIP(v6)
      if (s.qos > 0) { acks = 4 + DTLS_REC + UDPIP(v6) } // confirmable message and its ACK
      break
    case 'lorawan':
      protocol = LORA_FRAME
      break
  }
  return { payload: p, protocol, security, transport, acks, total: p + protocol + security + transport + acks }
}

export function calc(s: Inputs) {
  const m = perMessage(s)
  const interval = Math.max(1, s.interval)
  const batch = Math.max(1, Math.round(s.batch))
  const msgEvery = interval * batch
  const msgsDay = 86400 / msgEvery
  const tcp = s.proto === 'mqtt-tls' || s.proto === 'mqtt-tcp'
  // Keep-alive pings only happen when the connection is otherwise idle for the keep-alive period.
  const pingBytes = tcp ? 2 * (2 + (s.proto === 'mqtt-tls' ? TLS_REC : 0) + 2 * TCPIP(s.ipv6)) : 0
  const pingsDay = tcp && s.keepalive > 0 && msgEvery > s.keepalive ? Math.floor(msgEvery / s.keepalive) * msgsDay : 0
  const reconnectBytes = s.proto === 'mqtt-tls' || s.proto === 'https' ? TLS_HANDSHAKE + (s.mtls ? CLIENT_CERT : 0) + 3 * TCPIP(s.ipv6) + 80 : s.proto === 'mqtt-tcp' ? 3 * TCPIP(s.ipv6) + 80 : s.proto === 'coap-dtls' ? 2500 + (s.mtls ? CLIENT_CERT : 0) : 0
  const reconDay = s.proto === 'lorawan' ? 0 : Math.max(0, s.reconnects)
  const dataDay = m.total * msgsDay
  const pingDay = pingBytes * pingsDay
  const reconBytesDay = reconnectBytes * reconDay
  const deviceDay = dataDay + pingDay + reconBytesDay
  const deviceMonth = deviceDay * 30.44
  const fleetMonth = deviceMonth * s.devices
  const fleetBps = (deviceDay * s.devices * 8) / 86400
  const payloadDay = readingBytes(s) * (86400 / interval)
  return {
    m, msgsDay, msgsMonthFleet: msgsDay * 30.44 * s.devices, pingsDay, deviceDay, deviceMonth, fleetMonth, fleetBps,
    efficiency: payloadDay / deviceDay, shares: { data: dataDay / deviceDay, ping: pingDay / deviceDay, reconnect: reconBytesDay / deviceDay },
    azureUnits: Math.ceil(m.payload / 4096), awsUnits: Math.ceil(m.payload / 5120),
  }
}

export function storage(s: Inputs) {
  const e = ENGINES.find((x) => x.k === s.engine)!
  const interval = Math.max(1, s.interval)
  const readingsDay = s.devices * (86400 / interval)
  const perReading = e.k === 'json' ? readingBytes(s) : e.perRow + e.perValue * s.fields
  const rawDay = readingsDay * perReading
  // Roll-ups keep min, max, mean and count per field.
  const agg = (perDay: number) => s.devices * perDay * (e.k === 'json' ? 4 * s.fields * 12 : e.perRow + 4 * s.fields * Math.max(e.perValue, 3))
  const minDay = interval < 60 ? agg(1440) : 0
  const hourDay = agg(24)
  const raw = rawDay * s.rawDays
  const mins = minDay * s.minDays
  const hours = hourDay * s.hourDays
  return { readingsDay, perReading, rawDay, raw, mins, hours, total: raw + mins + hours, withoutRollups: rawDay * Math.max(s.rawDays, s.minDays, s.hourDays), engine: e }
}

export function byProtocol(s: Inputs) { return PROTOS.map((p) => ({ ...p, r: calc({ ...s, proto: p.k }) })) }
export function byBatch(s: Inputs) { return [1, 5, 10, 30, 60].map((b) => ({ b, r: calc({ ...s, batch: b }) })) }

export function advice(s: Inputs): string[] {
  const out: string[] = []
  const r = calc(s)
  if (r.efficiency < 0.3) out.push(`Only ${Math.round(r.efficiency * 100)}% of the bytes sent are sensor data. Batch several readings per message, or use a lighter protocol.`)
  if (s.format === 'json' && s.fields > 0) out.push(`JSON makes each reading about ${readingBytes(s)} bytes; CBOR would be about ${readingBytes({ ...s, format: 'cbor' })} and packed binary ${readingBytes({ ...s, format: 'binary' })}.`)
  if (s.proto === 'mqtt-tcp') out.push('MQTT without TLS sends credentials and data in clear text. Use TLS unless the link is already encrypted end to end (for example a private APN with IPsec).')
  if (s.proto === 'lorawan') {
    const p = payloadBytes(s)
    if (p > 51) out.push(`A ${p}-byte payload is over 51 bytes, the EU868 limit at SF10–SF12. Devices far from a gateway won’t be able to send it; batch less or pack the data.`)
    if (s.interval * s.batch < 120) out.push('Sending more than every two minutes over LoRaWAN will hit duty-cycle and fair-use limits at slower data rates. Check with the LoRaWAN airtime calculator.')
  }
  if ((s.proto === 'mqtt-tls' || s.proto === 'https') && s.reconnects > 24) out.push('Many reconnects a day: each full TLS handshake costs several kilobytes. Use TLS session resumption and keep connections open.')
  if (s.qos > 0 && s.proto !== 'lorawan' && s.interval < 5) out.push('QoS 1 at a high rate doubles the packets. Use QoS 0 for frequent telemetry that can tolerate a lost reading.')
  if (s.proto === 'https' && s.interval < 60) out.push('HTTP headers dwarf small payloads at this rate. MQTT or CoAP keep a session open with far less overhead.')
  return out
}

export function fmtBytes(n: number) {
  if (!Number.isFinite(n)) return '–'
  const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  let i = 0
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++ }
  return `${n < 10 && i > 0 ? n.toFixed(2) : n < 100 && i > 0 ? n.toFixed(1) : Math.round(n)} ${u[i]}`
}
export function fmtBps(n: number) {
  return n >= 1e6 ? `${(n / 1e6).toFixed(2)} Mbit/s` : n >= 1e3 ? `${(n / 1e3).toFixed(1)} kbit/s` : `${Math.round(n)} bit/s`
}
