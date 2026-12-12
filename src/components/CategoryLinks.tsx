import Link from './Link'
import { getGuides } from '@/guides/data'
import { getWalkthroughs } from '@/lib/data'
import { NEW_CATEGORIES, categoryShown, type NewCategory } from '@/lib/newCategories'

/**
 * "Browse the category" links from a subject's landing page (the Windows and Linux topic hubs, /mcp) to the
 * guide and walkthrough listings for its new category, so the hub points at the category instead of competing
 * with it. Each link appears only once that listing is shown (3 published items); with neither, nothing renders.
 */
export default async function CategoryLinks({ category }: { category: NewCategory }) {
  const [guides, walks] = await Promise.all([getGuides().catch(() => []), getWalkthroughs().catch(() => [])])
  const g = guides.filter((x) => x.category === category).length
  const w = walks.filter((x) => x.category === category && x.status !== 'planned').length
  const links = [
    ...(categoryShown(category, g) && g > 0 ? [{ href: `/guides#${category}`, text: `${g} setup guide${g === 1 ? '' : 's'}` }] : []),
    ...(categoryShown(category, w) && w > 0 ? [{ href: `/walkthroughs?category=${category}`, text: `${w} walkthrough${w === 1 ? '' : 's'}` }] : []),
  ]
  if (!links.length) return null
  return (
    <p className="muted category-links">
      In the {NEW_CATEGORIES[category].label} category:{' '}
      {links.map((l, i) => (
        <span key={l.href}>
          {i > 0 && ' · '}
          <Link href={l.href}>{l.text} →</Link>
        </span>
      ))}
    </p>
  )
}
