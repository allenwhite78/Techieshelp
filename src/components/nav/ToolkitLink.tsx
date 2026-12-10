'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { getToolkit, onStorageChange, storageOk } from '@/components/engage/storage'

/** ⭐ My toolkit in the header, with the number of saved items (from this browser only). */
export default function ToolkitLink({ className = 'toolkit-link' }: { className?: string }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!storageOk()) return
    const sync = () => setN(getToolkit().length)
    sync()
    return onStorageChange(sync)
  }, [])
  return (
    <Link prefetch={false} href="/my-toolkit" className={className} aria-label={n ? `My toolkit, ${n} saved` : 'My toolkit'} title="My toolkit">
      <span aria-hidden="true">☆</span>
      {n > 0 && <span className="toolkit-n" aria-hidden="true">{n > 99 ? '99+' : n}</span>}
    </Link>
  )
}
