import { parse, type HTMLElement } from 'node-html-parser'

export type { HTMLElement }

export const load = (html: string) => parse(html, { comment: false, blockTextElements: { script: false, style: false, pre: true } })

/** Visible text, whitespace collapsed, entities decoded by the parser. */
export const text = (el: HTMLElement | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()

/** First heading (h1–h4) whose text matches, by text rather than CSS class, as the handoff asks. */
export function headingByText(root: HTMLElement, re: RegExp): HTMLElement | null {
  return root.querySelectorAll('h1, h2, h3, h4').find((h) => re.test(text(h))) ?? null
}

/** Elements after a heading up to the next heading of the same or higher level. */
export function sectionAfter(h: HTMLElement): HTMLElement[] {
  const level = Number(h.tagName.slice(1))
  const out: HTMLElement[] = []
  let n = h.nextElementSibling
  while (n) {
    const m = /^H([1-6])$/.exec(n.tagName)
    if (m && Number(m[1]) <= level) break
    out.push(n)
    n = n.nextElementSibling
  }
  return out
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

/** "November 10, 2026" → "2026-11-10" */
export function isoDate(s: string): string | null {
  const m = /([A-Za-z]+)\.? (\d{1,2}),? (\d{4})/.exec(s)
  if (!m) return null
  const i = MONTHS.findIndex((x) => x.startsWith(m[1]!.toLowerCase().slice(0, 3)))
  if (i < 0) return null
  return `${m[3]}-${String(i + 1).padStart(2, '0')}-${m[2]!.padStart(2, '0')}`
}

export const kbIn = (s: string) => {
  const m = /\bKB ?(\d{6,8})\b/i.exec(s)
  return m ? `KB${m[1]}` : null
}

export const absolute = (href: string | undefined, base: string) => {
  if (!href) return null
  try {
    return new URL(href, base).toString()
  } catch {
    return null
  }
}
