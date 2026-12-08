'use client'
import { track } from '@/lib/track'

/** A download link that counts the download in GA4 (only the template and file type, nothing personal). */
export default function DownloadLink({ href, slug, kind, className, children }: { href: string; slug: string; kind: string; className?: string; children: React.ReactNode }) {
  return (
    <a href={href} className={className} download onClick={() => track('template_download', { template: slug, file_type: kind })}>
      {children}
    </a>
  )
}
