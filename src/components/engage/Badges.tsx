/** Text-and-icon badges for cards and item pages (engagement handoff §9). Never more than two. */
export const NEW_DAYS = 21

export function isNew(date: string | null | undefined, now = Date.now()): boolean {
  const t = date ? Date.parse(date) : NaN
  return Number.isFinite(t) && now - t >= 0 && now - t < NEW_DAYS * 86_400_000
}

export default function Badges({ pick, isNew: fresh, note }: { pick?: boolean | null; isNew?: boolean; note?: string | null }) {
  const items: { key: string; text: string; icon: string; title?: string }[] = []
  if (pick) items.push({ key: 'pick', text: 'Editor’s pick', icon: '✦', title: note ?? undefined })
  if (fresh) items.push({ key: 'new', text: 'New', icon: '●' })
  if (!items.length) return null
  return (
    <>
      {items.slice(0, 2).map((b) => (
        <span key={b.key} className={`chip badge badge-${b.key}`} title={b.title}>
          <span aria-hidden="true">{b.icon}</span> {b.text}
        </span>
      ))}
    </>
  )
}
