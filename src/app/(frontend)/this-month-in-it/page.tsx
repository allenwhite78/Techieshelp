import type { Metadata } from 'next'
import MonthPage from '@/itcal/landing/MonthPage'
import { monthLabel } from '@/itcal/month'
import { publishedGuides } from '@/itcal/server'
import { pageMeta } from '@/lib/seo'

/** `/this-month-in-it`: always the current month; the URL never changes (IT Calendar handoff §8). */
export async function generateMetadata(): Promise<Metadata> {
  const label = monthLabel(new Date().toISOString().slice(0, 7))
  return pageMeta({ title: `This month in IT: ${label}`, description: `Every IT end-of-support date, major release, regulation deadline and Patch Tuesday in ${label}, with sources and guides to act on each one.`, path: '/this-month-in-it', kicker: 'IT Calendar' })
}

export default async function ThisMonth() {
  return <MonthPage month={new Date().toISOString().slice(0, 7)} current published={await publishedGuides()} />
}
