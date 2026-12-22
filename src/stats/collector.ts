import 'server-only'
/**
 * The collector (§3): hits go into an in-memory buffer, and the buffer is written as one multi-row upsert per
 * table every 10 seconds or 500 hits, whichever comes first. Pages never wait for it: the endpoint answers 204
 * before anything is written, and a slow or failing database only means counts are dropped. If the process
 * restarts, at most one buffer (about 10 seconds) of counts is lost.
 */
import { getClient } from '../lib/data'
import { CAP_DEFAULT_MB, envEnabled, FLUSH_HITS, FLUSH_MS, OTHER, RETENTION } from './config'
import { aggregate, DimCaps } from './aggregate'
import type { Hit } from './classify'
import { knownPaths } from './paths'
import { dueToday, runMaintenance } from './maintenance'
import { todayUtc } from './dates'
import { applyBatch, dimValues, getState, landingValues, saltFor, setState, sizeReport, type StatsSettings } from './store'

/** Above this many buffered hits (the database is down or slow), new hits are dropped rather than held. */
const BUFFER_MAX = 10_000
const SETTINGS_TTL = 60_000
const SIZE_CHECK_MS = 10 * 60_000

export const DEFAULT_SETTINGS: StatsSettings = { collect: true, dailyMonths: RETENTION.dailyMonths, monthlyYears: RETENTION.monthlyYears, capMb: CAP_DEFAULT_MB }

type State = {
  buffer: Hit[]
  timer: ReturnType<typeof setTimeout> | null
  flushing: Promise<void> | null
  settings: StatsSettings
  settingsAt: number
  paused: boolean
  salt: { day: string; salt: string } | null
  caps: DimCaps
  lastSizeCheck: number
  maintenanceDay: string | null
  /** Counters for the Settings page: nothing personal. */
  stats: { accepted: number; dropped: number; flushes: number; failures: number; lastFlush: string | null; lastError: string | null }
}

// One collector per server process (kept on globalThis so development reloads don't start a second one).
const g = globalThis as unknown as { __thSiteStats?: State }
const st: State = (g.__thSiteStats ??= {
  buffer: [], timer: null, flushing: null, settings: DEFAULT_SETTINGS, settingsAt: 0, paused: false, salt: null,
  caps: new DimCaps(), lastSizeCheck: 0, maintenanceDay: null,
  stats: { accepted: 0, dropped: 0, flushes: 0, failures: 0, lastFlush: null, lastError: null },
})

/** Reads the admin settings (Engagement → Site stats) and the pause flag, at most once a minute. */
export async function currentSettings(force = false): Promise<StatsSettings> {
  if (!force && Date.now() - st.settingsAt < SETTINGS_TTL) return st.settings
  st.settingsAt = Date.now()
  try {
    const payload = await getClient()
    const gl = (await payload.findGlobal({ slug: 'site-stats' as never, overrideAccess: true, depth: 0 })) as unknown as Partial<{ collect: boolean; dailyMonths: number; monthlyYears: string; capMb: number }>
    st.settings = {
      collect: gl.collect !== false,
      dailyMonths: clamp(gl.dailyMonths, RETENTION.dailyMin, RETENTION.dailyMax, RETENTION.dailyMonths),
      monthlyYears: gl.monthlyYears === 'forever' ? 'forever' : clamp(Number(gl.monthlyYears), RETENTION.monthlyMin, RETENTION.monthlyMax, RETENTION.monthlyYears),
      capMb: clamp(gl.capMb, 10, 100_000, CAP_DEFAULT_MB),
    }
    st.paused = (await getState('paused')) === 'cap'
  } catch {
    // Keep the last known settings.
  }
  return st.settings
}
const clamp = (v: unknown, min: number, max: number, dflt: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : dflt)

/** Forget cached settings (the global's afterChange hook calls this). */
export function settingsChanged() { st.settingsAt = 0 }

/** Whether hits are being collected right now: the environment switch, the admin switch and the size cap. Synchronous, from the cache. */
export function collecting(): boolean {
  if (Date.now() - st.settingsAt >= SETTINGS_TTL) void currentSettings()
  return envEnabled() && st.settings.collect && !st.paused
}

/** For the layouts: serve the beacon only while collecting. */
export async function beaconOn(): Promise<boolean> {
  if (!envEnabled()) return false
  const s = await currentSettings()
  return s.collect && !st.paused
}

/** Today's salt for the visitor hash, from memory (one database read per day per process). */
export async function todaysSalt(day = todayUtc()): Promise<string> {
  if (st.salt?.day === day) return st.salt.salt
  const salt = await saltFor(day)
  st.salt = { day, salt }
  return salt
}

/** Adds a hit to the buffer and schedules a flush. Never waits for the database. */
export function enqueue(hit: Hit): void {
  if (st.buffer.length >= BUFFER_MAX) { st.stats.dropped++; return }
  st.buffer.push(hit)
  st.stats.accepted++
  if (st.buffer.length >= FLUSH_HITS) void flush()
  else st.timer ??= setTimeout(() => void flush(), FLUSH_MS)
}

/** Writes the buffer. Runs one at a time; hits that arrive meanwhile wait for the next flush. */
export function flush(): Promise<void> {
  if (st.timer) { clearTimeout(st.timer); st.timer = null }
  if (st.flushing) return st.flushing.then(() => (st.buffer.length ? flush() : undefined))
  st.flushing = (async () => {
    const hits = st.buffer
    st.buffer = []
    if (!hits.length) return
    try {
      const known = await knownPaths()
      const days = [...new Set(hits.map((h) => h.day))]
      for (const day of days) for (const dim of ['referrer', '404', 'landing'] as const) if (!st.caps.seeded(day, dim)) st.caps.seed(day, dim, await (dim === 'landing' ? landingValues(day) : dimValues(day, dim)))
      st.caps.prune(days.sort()[0])
      const batch = aggregate(hits, (path, notFound) => (known.has(path) ? { page: path } : notFound ? { notFound: path } : { page: OTHER }), st.caps.fits)
      await applyBatch(batch)
      st.stats.flushes++
      st.stats.lastFlush = new Date().toISOString()
    } catch (e) {
      st.stats.failures++
      st.stats.dropped += hits.length
      st.stats.lastError = e instanceof Error ? e.message.slice(0, 200) : 'unknown error'
    } finally {
      st.flushing = null
    }
    void housekeeping()
  })()
  return st.flushing
}

/** After a flush: the nightly job once a day, and a size check every 10 minutes (pausing at the cap). */
async function housekeeping(): Promise<void> {
  try {
    const today = todayUtc()
    const s = await currentSettings()
    if (st.maintenanceDay !== today) {
      st.maintenanceDay = today
      if (await dueToday(today)) { const r = await runMaintenance(s); st.paused = r.paused; st.lastSizeCheck = Date.now() }
    }
    if (Date.now() - st.lastSizeCheck > SIZE_CHECK_MS) await checkSize(s)
  } catch {
    // The next flush tries again.
  }
}

/** Pauses collection at the cap and resumes it once there's room (after a clear, a roll-up or a higher cap). */
export async function checkSize(s?: StatsSettings): Promise<void> {
  const settings = s ?? (await currentSettings(true))
  st.lastSizeCheck = Date.now()
  const r = await sizeReport(settings.capMb)
  const paused = r.level === 'red'
  if (paused !== st.paused) { st.paused = paused; await setState('paused', paused ? 'cap' : '') }
  await setState('level', r.level)
}

/** For the Settings page: counters and state, nothing personal. */
export function collectorStatus() {
  return { env: envEnabled(), collect: st.settings.collect, paused: st.paused, buffered: st.buffer.length, ...st.stats }
}

/** For tests. */
export function _resetCollector() {
  if (st.timer) clearTimeout(st.timer)
  Object.assign(st, { buffer: [], timer: null, flushing: null, settings: DEFAULT_SETTINGS, settingsAt: Date.now(), paused: false, salt: null, caps: new DimCaps(), lastSizeCheck: Date.now(), maintenanceDay: todayUtc() })
  st.stats = { accepted: 0, dropped: 0, flushes: 0, failures: 0, lastFlush: null, lastError: null }
}
export const _state = st
