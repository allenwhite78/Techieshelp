import type { Source } from './kit/sources'

// Azure IoT Hub vs AWS IoT Core monthly cost. Prices are editable list examples (USD, US East).

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'AWS IoT Core pricing', url: 'https://aws.amazon.com/iot-core/pricing/' },
  { label: 'AWS IoT Core metering details', url: 'https://aws.amazon.com/iot-core/pricing/additional-details/' },
  { label: 'Azure IoT Hub pricing', url: 'https://azure.microsoft.com/en-us/pricing/details/iot-hub/' },
  { label: 'What IoT Hub counts as a message', url: 'https://learn.microsoft.com/en-us/azure/iot-hub/iot-hub-devguide-pricing' },
  { label: 'IoT Hub quotas and throttling', url: 'https://learn.microsoft.com/en-us/azure/iot-hub/iot-hub-devguide-quotas-throttling' },
]
const DAYS = 30.44

export const AZURE_TIERS = [
  { key: 'F1', label: 'Free', price: 0, perDay: 8000, meterKb: 0.5, standard: true, max: 1 },
  { key: 'B1', label: 'Basic B1', price: 10, perDay: 400_000, meterKb: 4, standard: false, max: 200 },
  { key: 'B2', label: 'Basic B2', price: 50, perDay: 6_000_000, meterKb: 4, standard: false, max: 200 },
  { key: 'B3', label: 'Basic B3', price: 500, perDay: 300_000_000, meterKb: 4, standard: false, max: 10 },
  { key: 'S1', label: 'Standard S1', price: 25, perDay: 400_000, meterKb: 4, standard: true, max: 200 },
  { key: 'S2', label: 'Standard S2', price: 250, perDay: 6_000_000, meterKb: 4, standard: true, max: 200 },
  { key: 'S3', label: 'Standard S3', price: 2500, perDay: 300_000_000, meterKb: 4, standard: true, max: 10 },
]

/** The Free edition allows 500 device identities (Azure IoT Hub pricing). */
export const FREE_MAX_DEVICES = 500
/** Largest single message: IoT Core 128 KB, IoT Hub device-to-cloud 256 KB. */
export const AWS_MAX_KB = 128
export const AZURE_MAX_KB = 256

/** IoT Core messaging gets cheaper with volume: the share of the first price paid, up to each monthly message count. */
const AWS_MSG_TIERS: [upTo: number, share: number][] = [[1e9, 1], [5e9, 0.8], [Infinity, 0.7]]
export function awsMessaging(messages: number, firstPrice: number): number {
  let cost = 0, from = 0
  for (const [upTo, share] of AWS_MSG_TIERS) {
    if (messages <= from) break
    cost += ((Math.min(messages, upTo) - from) / 1e6) * firstPrice * share
    from = upTo
  }
  return cost
}

export type Inputs = {
  devices: number; d2c: number; sizeKb: number; c2d: number; twin: number; twinKb: number
  minutes: number; rules: number; actions: number; basicIngest: boolean
  awsConn: number; awsMsg: number; awsShadow: number; awsRule: number; awsAction: number
  azB1: number; azS1: number
}
export const DEFAULTS: Inputs = { devices: 2000, d2c: 288, sizeKb: 0.6, c2d: 2, twin: 4, twinKb: 1, minutes: 1440, rules: 100, actions: 1, basicIngest: false, awsConn: 0.08, awsMsg: 1, awsShadow: 1.25, awsRule: 0.15, awsAction: 0.15, azB1: 10, azS1: 25 }

const blocks = (kb: number, meter: number) => Math.max(1, Math.ceil(kb / meter - 1e-9))

export function azure(s: Inputs) {
  const needsStandard = s.c2d > 0 || s.twin > 0
  const rows = AZURE_TIERS.map((t) => {
    const perDay = s.devices * (s.d2c * blocks(s.sizeKb, t.meterKb) + s.c2d * blocks(Math.min(s.sizeKb, 64), t.meterKb) + s.twin * blocks(s.twinKb, t.meterKb))
    const units = Math.max(1, Math.ceil(perDay / t.perDay))
    // B2/B3 and S2/S3 are priced as multiples of B1 and S1, so editing the base price scales the family.
    const unitPrice = t.price * (t.standard ? s.azS1 / 25 : s.azB1 / 10)
    const tooMany = t.key === 'F1' && s.devices > FREE_MAX_DEVICES
    const ok = units <= t.max && !tooMany && (t.standard || !needsStandard)
    return { ...t, perDayUsed: perDay, units, unitPrice, monthly: units * unitPrice, ok, why: tooMany ? `limited to ${FREE_MAX_DEVICES} devices` : units > t.max ? `needs ${units} units (limit ${t.max})` : !t.standard && needsStandard ? 'no cloud-to-device or twins' : '' }
  })
  const best = rows.filter((r) => r.ok).sort((a, b) => a.monthly - b.monthly)[0]
  return { rows, best, needsStandard }
}

export function aws(s: Inputs) {
  const m = s.devices * DAYS
  const conn = (s.devices * s.minutes * DAYS / 1e6) * s.awsConn
  const msgUnits = blocks(s.sizeKb, 5)
  const d2cMsgs = m * s.d2c * msgUnits
  const c2dMsgs = m * s.c2d * blocks(Math.min(s.sizeKb, 128), 5)
  const messaging = awsMessaging((s.basicIngest ? 0 : d2cMsgs) + c2dMsgs, s.awsMsg)
  const shadowOps = m * s.twin * blocks(s.twinKb, 1)
  const shadow = shadowOps / 1e6 * s.awsShadow
  const triggered = m * s.d2c * (s.rules / 100) * msgUnits
  const rules = triggered / 1e6 * s.awsRule + (triggered * s.actions) / 1e6 * s.awsAction
  const total = conn + messaging + shadow + rules
  return { conn, messaging, shadow, rules, total, msgsMonth: d2cMsgs + c2dMsgs, d2cMsgs }
}

export function compare(s: Inputs) {
  const a = azure(s), w = aws(s)
  return { a, w, perDeviceAzure: a.best ? a.best.monthly / s.devices : Infinity, perDeviceAws: w.total / s.devices }
}

export function byFleet(s: Inputs) {
  return [100, 1000, 10_000, 50_000, 100_000, 500_000].map((devices) => { const c = compare({ ...s, devices }); return { devices, azure: c.a.best?.monthly ?? Infinity, tier: c.a.best ? `${c.a.best.units}× ${c.a.best.key}` : '–', aws: c.w.total } })
}

export function advice(s: Inputs): string[] {
  const out: string[] = []
  const c = compare(s)
  if (s.sizeKb > AZURE_MAX_KB) out.push(`Neither platform accepts a ${s.sizeKb} KB message: the limits are ${AZURE_MAX_KB} KB on IoT Hub and ${AWS_MAX_KB} KB on IoT Core. Upload large files to storage and send a pointer.`)
  else if (s.sizeKb > AWS_MAX_KB) out.push(`IoT Core doesn’t accept messages over ${AWS_MAX_KB} KB, so ${s.sizeKb} KB messages would have to be split there. IoT Hub takes up to ${AZURE_MAX_KB} KB.`)
  if (s.sizeKb > 4) out.push(`At ${s.sizeKb} KB, each message counts as ${blocks(s.sizeKb, 4)} on IoT Hub (4 KB blocks) and ${blocks(s.sizeKb, 5)} on IoT Core (5 KB blocks). Compress or trim payloads.`)
  else if (s.sizeKb < 1 && s.d2c > 96) out.push(`Messages of ${s.sizeKb} KB use a fraction of each billed block. Batching ${Math.max(2, Math.floor(4 / s.sizeKb))} readings per message would cut message counts on both platforms.`)
  if (c.a.best && c.a.best.units > 1 && c.a.best.perDay > 0) {
    const util = c.a.best.perDayUsed / (c.a.best.units * c.a.best.perDay)
    if (util < 0.5) out.push(`The IoT Hub units are only ${Math.round(util * 100)}% used; you’re paying for headroom. Note the daily quota is a hard limit: messages over it are rejected until the next day (UTC).`)
  }
  if (c.a.needsStandard) out.push('Cloud-to-device messages or device twins need IoT Hub Standard; Basic covers device-to-cloud only.')
  if (s.minutes >= 1440 && s.d2c <= 24) out.push('Devices stay connected all day but send rarely. On IoT Core, connecting only to send cuts connectivity charges, at the cost of reconnect handshakes.')
  if (!s.basicIngest && s.rules >= 100) out.push('If every message goes to the rules engine, AWS IoT Basic Ingest (publishing to $aws/rules/…) removes the messaging charge for those messages.')
  return out
}

export const usd = (n: number) => (!Number.isFinite(n) ? '–' : n === 0 ? '$0' : n >= 1000 ? `$${Math.round(n).toLocaleString('en-US')}` : n >= 1 ? `$${n.toFixed(2)}` : `$${n.toFixed(3)}`)
