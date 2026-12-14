import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import MonthPage from '@/itcal/landing/MonthPage'
import { monthLabel, validMonth } from '@/itcal/month'
import { publishedGuides } from '@/itcal/server'
import { pageMeta } from '@/lib/seo'

/** `/this-month-in-it/YYYY-MM`: the dated page for one month, from December 2026 to two months ahead. */
export async function generateMetadata({ params }: { params: Promise<{ month: string }> }): Promise<Metadata> {
  const { month } = await params
  if (!validMonth(month, new Date().toISOString().slice(0, 10))) return {}
  const label = monthLabel(month)
  // The current month's dated page is the same as /this-month-in-it, so it points there; it becomes its own page once the month has passed.
  const current = month === new Date().toISOString().slice(0, 7)
  return pageMeta({ title: `IT deadlines in ${label}`, description: `IT end-of-support dates, major releases, regulation deadlines and Patch Tuesday in ${label}, each with its source and a guide where we have one.`, path: current ? '/this-month-in-it' : `/this-month-in-it/${month}`, kicker: 'This month in IT' })
}

export default async function Month({ params }: { params: Promise<{ month: string }> }) {
  const { month } = await params
  if (!validMonth(month, new Date().toISOString().slice(0, 10))) notFound()
  return <MonthPage month={month} current={false} published={await publishedGuides()} />
}
