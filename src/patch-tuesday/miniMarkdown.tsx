import type { ReactNode } from 'react'
import CopyButton from '@/components/CopyButton'

/**
 * Renders the small Markdown subset the playbooks use (see playbooks/README.md): ### headings, paragraphs,
 * "-" bullets, **bold**, `code`, fenced code blocks and [links](https://…). Anything else is shown as text.
 */

import { parseBlocks } from './markdownBlocks'

export { parseBlocks }

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^)\s]+\))/g

export function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (/^`[^`]+`$/.test(part)) return <code key={i}>{part.slice(1, -1)}</code>
    const link = /^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/.exec(part)
    if (link)
      return (
        <a key={i} href={link[2]} rel="noopener" target="_blank">
          {link[1]}
        </a>
      )
    return part
  })
}

export function MiniMarkdown({ md, headingLevel = 4 }: { md: string; headingLevel?: 3 | 4 }) {
  const H = `h${headingLevel}` as 'h3' | 'h4'
  return (
    <>
      {parseBlocks(md).map((b, i) => {
        if (b.type === 'h') return <H key={i}>{inline(b.text)}</H>
        if (b.type === 'p') return <p key={i}>{inline(b.text)}</p>
        if (b.type === 'ul')
          return (
            <ul key={i}>
              {b.items.map((it, j) => (
                <li key={j}>{inline(it)}</li>
              ))}
            </ul>
          )
        return (
          <figure className="codeblock" key={i}>
            <div className="codeblock-bar">
              <span>{b.lang || 'shell'}</span>
              <CopyButton text={b.code} />
            </div>
            <pre tabIndex={0}>
              <code data-lang={b.lang}>{b.code}</code>
            </pre>
          </figure>
        )
      })}
    </>
  )
}
