import { formatDownloads } from '@/lib/engage'

/** "37 downloads" beside a download button. Renders nothing for zero. */
export default function DownloadCount({ n }: { n: number | null | undefined }) {
  const text = formatDownloads(n)
  return text ? <span className="dl-count meta">{text}</span> : null
}
