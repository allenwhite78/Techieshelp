/** Scrolling tables and diagrams across the site, tools and studios. */
const WRAPS = '.table-wrap, .ce-table-wrap, .dv-table-wrap, .ic-table-wrap, .raid-heat, .rca-fish'
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]'

/** What to call a table: its caption, else the nearest heading before it, else a plain description. */
export function regionName(el: Element, root: Element): string {
  const caption = el.querySelector('caption')?.textContent?.trim()
  if (caption) return caption
  let node: Element | null = el
  while (node && node !== root) {
    for (let p = node.previousElementSibling; p; p = p.previousElementSibling) {
      const h = p.matches('h1, h2, h3, h4') ? p : [...p.querySelectorAll('h2, h3, h4')].pop()
      const text = h?.textContent?.trim()
      if (text && !h?.matches('.sr-only')) return `${text}: table`
    }
    node = node.parentElement
  }
  return 'Table'
}

/**
 * Makes tables that scroll sideways reachable with the keyboard, and undoes it when they fit again. Leaves alone any
 * wrapper with its own tabindex, and tables with controls inside: tabbing to those already scrolls them into view.
 */
export function markScrollRegions(root: Element): void {
  for (const el of root.querySelectorAll<HTMLElement>(WRAPS)) {
    const ours = el.dataset.scrollRegion !== undefined
    if (!ours && el.hasAttribute('tabindex')) continue
    const needed = el.scrollWidth > el.clientWidth + 1 && !el.querySelector(FOCUSABLE)
    if (needed && !ours) {
      el.dataset.scrollRegion = ''
      el.tabIndex = 0
      if (!el.hasAttribute('role')) el.setAttribute('role', 'region')
      if (!el.hasAttribute('aria-label')) {
        const name = regionName(el, root)
        const same = [...root.querySelectorAll('[aria-label]')].filter((x) => x.getAttribute('aria-label')!.replace(/ \d+$/, '') === name).length
        el.setAttribute('aria-label', same ? `${name} ${same + 1}` : name)
      }
    } else if (!needed && ours && el !== el.ownerDocument.activeElement) {
      delete el.dataset.scrollRegion
      el.removeAttribute('tabindex') // the name and role do no harm, and may be the page's own
    }
  }
}
