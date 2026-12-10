'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { isAdFreeRoute } from '@/lib/adSlots'

/** Renders its children only on routes that may carry ads (advertising v2 §1.3). Used for the site-wide banner in the layout. */
export default function RouteGate({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  if (isAdFreeRoute(pathname)) return null
  return <>{children}</>
}
