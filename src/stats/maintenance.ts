import 'server-only'
/**
 * The nightly job (§4): set item stats views, uses and completions from the daily totals (S3), purge yesterday's visitor hashes and salt, roll daily rows older than the retention
 * period into monthly totals, delete monthly totals past theirs, then check the size cap: above 90% roll up the
 * oldest month early (amber); at the cap, pause collection (red) until there's room again. One job, logged on
 * the Settings page. It runs inside the app (the first flush after midnight UTC), so it needs no secret or
 * scheduled workflow; "Run now" on the Settings page runs it by hand.
 */
import { addDays, dailyCutoff, earlyCutoff, monthlyCutoff, todayUtc } from './dates'
import { compact, getState, log, oldestDay, purgeBefore, rollUpBefore, setState, sizeReport, syncItemStats, trimMonthlyBefore, type StatsSettings } from './store'

export type RunResult = { itemRows: number; purgedKeys: number; rolledUp: number; earlyRolledUp: number; trimmed: number; totalBytes: number; level: 'ok' | 'amber' | 'red'; paused: boolean }

let running: Promise<RunResult> | null = null

/** Runs the job once (concurrent calls share the run) and records it. */
export function runMaintenance(s: StatsSettings, who = 'nightly job', today = todayUtc()): Promise<RunResult> {
  running ??= (async () => {
    try {
      // Item stats first, while yesterday's daily rows are certainly still there: the last three days each night,
      // or every daily row the first time.
      const synced = await getState('itemStatsSynced')
      const itemRows = await syncItemStats(synced ? addDays(today, -3) : '2000-01-01', today)
      await setState('itemStatsSynced', today)
      const purgedKeys = await purgeBefore(today)
      const rolledUp = await rollUpBefore(dailyCutoff(today, s.dailyMonths))
      const mc = monthlyCutoff(today, s.monthlyYears)
      const trimmed = mc ? await trimMonthlyBefore(mc) : 0
      if (rolledUp || trimmed) await compact()
      let report = await sizeReport(s.capMb)
      let earlyRolledUp = 0
      // Above 90%: roll up the oldest month early, one month at a time, until under 90% or only this month is left.
      while (report.level !== 'ok') {
        const oldest = await oldestDay()
        const cut = oldest ? earlyCutoff(oldest, today) : null
        if (!cut) break
        earlyRolledUp += await rollUpBefore(cut)
        await compact()
        report = await sizeReport(s.capMb)
      }
      const paused = report.level === 'red'
      await setState('paused', paused ? 'cap' : '')
      await setState('level', report.level)
      await setState('lastRun', today)
      const r: RunResult = { itemRows, purgedKeys, rolledUp, earlyRolledUp, trimmed, totalBytes: report.totalBytes, level: report.level, paused }
      await log('run', who, `Updated ${itemRows} item stats rows; purged ${purgedKeys} visitor keys; rolled up ${rolledUp} daily rows${earlyRolledUp ? ` (+${earlyRolledUp} early, over 90% of the cap)` : ''}; deleted ${trimmed} old monthly rows; ${(report.totalBytes / 1048576).toFixed(1)} MB of ${s.capMb} MB${paused ? '; collection paused at the cap' : ''}.`)
      return r
    } finally {
      running = null
    }
  })()
  return running
}

/** True if today's run hasn't happened yet (checked from the database, so restarts don't repeat it). */
export async function dueToday(today = todayUtc()): Promise<boolean> {
  return (await getState('lastRun')) !== today
}
