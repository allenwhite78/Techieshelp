import { calendarData } from '@/itcal/data'

/**
 * The IT Calendar studio's data (build-handoff-it-calendar-studio.md §3): every product and dated event with its
 * source, last-checked date, precision and certainty. Static data, rebuilt daily for the recurring dates.
 * Products from endoflife.date (MIT licence); curated dates checked by Techies Help. No user data.
 */
export const revalidate = 86400

export function GET() {
  const { conflicts, ...data } = calendarData()
  return new Response(JSON.stringify({ ...data, attribution: 'Includes data from endoflife.date (MIT licence), https://endoflife.date', conflicts: conflicts.length }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600, stale-while-revalidate=86400', 'x-robots-tag': 'noindex' },
  })
}
