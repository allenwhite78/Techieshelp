import { describe, expect, it } from 'vitest'
import { DEFAULTS, advice, byBatch, calc, fmtBytes, payloadBytes, perMessage, readingBytes, storage } from './IotData.logic'

describe('sensor data volume', () => {
  it('sizes readings by format', () => {
    expect(readingBytes({ ...DEFAULTS, format: 'json', fields: 4 })).toBe(82)
    expect(readingBytes({ ...DEFAULTS, format: 'binary', fields: 4 })).toBe(12)
    expect(payloadBytes({ ...DEFAULTS, format: 'json', fields: 4, batch: 3 })).toBe(82 * 3 + 2 + 2)
  })
  it('adds MQTT, TLS, TCP/IP and ACK overhead', () => {
    const q0 = perMessage({ ...DEFAULTS, qos: 0, format: 'custom', custom: 10, topic: 20 })
    expect(q0.protocol).toBe(2 + 2 + 20)
    expect(q0.security).toBe(22)
    expect(q0.transport).toBe(52)
    expect(q0.acks).toBe(52)
    const q1 = perMessage({ ...DEFAULTS, qos: 1, format: 'custom', custom: 10, topic: 20 })
    expect(q1.total).toBeGreaterThan(q0.total + 100)
  })
  it('has no IP overhead on LoRaWAN', () => {
    const m = perMessage({ ...DEFAULTS, proto: 'lorawan', format: 'binary', fields: 4 })
    expect(m.total).toBe(13 + 13)
  })
  it('only sends keep-alives when idle longer than the keep-alive', () => {
    expect(calc({ ...DEFAULTS, interval: 60, keepalive: 300 }).pingsDay).toBe(0)
    expect(calc({ ...DEFAULTS, interval: 900, keepalive: 300 }).pingsDay).toBe(3 * 96)
  })
  it('batching cuts overhead', () => {
    const rows = byBatch(DEFAULTS)
    expect(rows[0].r.deviceDay).toBeGreaterThan(rows[2].r.deviceDay)
    expect(rows[2].r.efficiency).toBeGreaterThan(rows[0].r.efficiency)
  })
  it('scales to the fleet', () => {
    const r = calc({ ...DEFAULTS, devices: 10 })
    expect(r.fleetMonth).toBeCloseTo(r.deviceMonth * 10)
    expect(r.msgsDay).toBe(1440)
  })
  it('works out billing units', () => {
    const r = calc({ ...DEFAULTS, format: 'custom', custom: 4097 })
    expect(r.azureUnits).toBe(2)
    expect(r.awsUnits).toBe(1)
  })
  it('sizes storage with roll-ups', () => {
    const s = storage({ ...DEFAULTS, devices: 1, interval: 60, fields: 4, engine: 'tsdb', rawDays: 1, minDays: 0, hourDays: 0 })
    expect(s.readingsDay).toBe(1440)
    expect(s.raw).toBe(1440 * 12)
    expect(storage({ ...DEFAULTS, interval: 60 }).mins).toBe(0) // no minute roll-up when raw is already per minute
    expect(storage({ ...DEFAULTS, interval: 10 }).mins).toBeGreaterThan(0)
  })
  it('advises on JSON, plain MQTT and LoRaWAN limits', () => {
    expect(advice({ ...DEFAULTS, proto: 'mqtt-tcp' }).join(' ')).toMatch(/clear text/)
    expect(advice({ ...DEFAULTS, proto: 'lorawan', format: 'json', interval: 60 }).join(' ')).toMatch(/51 bytes/)
  })
  it('formats bytes', () => {
    expect(fmtBytes(1500)).toBe('1.50 KB')
    expect(fmtBytes(999)).toBe('999 B')
  })
})
