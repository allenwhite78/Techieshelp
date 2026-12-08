import type { ReactNode } from 'react'
import CopyButton from '../components/CopyButton'
import type { Block, Sheet } from './types'

/**
 * Renders a cheat sheet's blocks. Used by the web page and, with `print`, by the PDF renderer
 * (scripts/cheatsheets/pdf.tsx) so the PDF is the same content as the page.
 */

/** Inline formatting: `code` only. */
export function fmt(text: string): ReactNode[] {
  return text.split(/(`[^`]+`)/g).map((p, i) => (p.startsWith('`') && p.endsWith('`') && p.length > 2 ? <code key={i}>{p.slice(1, -1)}</code> : p))
}

/** Plain text of a block (JSON-LD, Markdown twin). */
export function blockPlain(b: Block): string {
  const parts: string[] = [b.title]
  if (b.kind === 'table') parts.push(...b.columns, ...b.rows.flat(), b.note ?? '')
  else if (b.kind === 'commands') parts.push(...b.items.flatMap((i) => [i.cmd, i.desc]), b.note ?? '')
  else if (b.kind === 'kv') parts.push(...b.items.flatMap((i) => [i.k, i.v]), b.note ?? '')
  else if (b.kind === 'symbols') parts.push(...b.items.flatMap((i) => [i.label, i.desc ?? '']), b.note ?? '')
  else if (b.kind === 'note') parts.push(b.text)
  else if (b.kind === 'gotchas' || b.kind === 'list') parts.push(...b.items)
  else if (b.kind === 'diagram') parts.push(b.alt, b.note ?? '')
  return parts.filter(Boolean).join(' ').replace(/`/g, '')
}

/** Lower-cased text of a block, for the search-within-sheet filter. */
export const blockText = (b: Block) => blockPlain(b).toLowerCase()

const anchor = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function BlockBody({ b, print }: { b: Block; print: boolean }) {
  switch (b.kind) {
    case 'table':
      return (
        <>
          <table className="cs-table">
            <thead>
              <tr>
                {b.columns.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i} data-cs-row={r.join(' ').toLowerCase()}>
                  {r.map((cell, j) => (
                    <td key={j} className={b.mono?.includes(j) ? 'mono' : undefined}>
                      {fmt(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {b.note && <p className="cs-note">{fmt(b.note)}</p>}
        </>
      )
    case 'commands':
      return (
        <>
          <ul className="cs-cmds">
            {b.items.map((it) => (
              <li key={it.cmd} data-cs-row={`${it.cmd} ${it.desc}`.toLowerCase()}>
                <div className="cs-cmd">
                  <code>{it.cmd}</code>
                  {!print && <CopyButton text={it.cmd} />}
                </div>
                <span>{fmt(it.desc)}</span>
              </li>
            ))}
          </ul>
          {b.note && <p className="cs-note">{fmt(b.note)}</p>}
        </>
      )
    case 'kv':
      return (
        <>
          {b.note && <p className="cs-example"><code>{b.note}</code></p>}
          <dl className="cs-kv">
            {b.items.map((it) => (
              <div key={it.k} data-cs-row={`${it.k} ${it.v}`.toLowerCase()}>
                <dt className={it.mono ? 'mono' : undefined}>{fmt(it.k)}</dt>
                <dd>{fmt(it.v)}</dd>
              </div>
            ))}
          </dl>
        </>
      )
    case 'symbols':
      return (
        <>
          <ul className="cs-symbols">
            {b.items.map((it) => (
              <li key={it.label} data-cs-row={`${it.label} ${it.desc ?? ''}`.toLowerCase()}>
                <span className="cs-sym" dangerouslySetInnerHTML={{ __html: it.svg }} />
                <span>
                  <b>{it.label}</b>
                  {it.desc && <span className="cs-sym-desc">{it.desc}</span>}
                </span>
              </li>
            ))}
          </ul>
          {b.note && <p className="cs-note">{fmt(b.note)}</p>}
        </>
      )
    case 'diagram':
      return (
        <figure className="cs-diagram">
          <div role="img" aria-label={b.alt} dangerouslySetInnerHTML={{ __html: b.svg() }} />
          {b.note && <figcaption className="cs-note">{fmt(b.note)}</figcaption>}
        </figure>
      )
    case 'note':
      return <p>{fmt(b.text)}</p>
    case 'gotchas':
      return (
        <ul className="cs-gotchas">
          {b.items.map((it) => (
            <li key={it} data-cs-row={it.toLowerCase()}>
              {fmt(it)}
            </li>
          ))}
        </ul>
      )
    case 'list': {
      const L = b.ordered ? 'ol' : 'ul'
      return (
        <L className="cs-list">
          {b.items.map((it) => (
            <li key={it} data-cs-row={it.toLowerCase()}>
              {fmt(it)}
            </li>
          ))}
        </L>
      )
    }
  }
}

export default function SheetView({ sheet, print = false, headingLevel = 2 }: { sheet: Sheet; print?: boolean; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as 'h2' | 'h3'
  return (
    <div className={`cs-grid${sheet.pages === 2 ? ' two-pages' : ''}`} id="sheet">
      {sheet.blocks.map((b) => (
        <section key={b.title} className={`cs-block cs-k-${b.kind}${'wide' in b && b.wide ? ' wide' : ''}`} data-cs-block={blockText(b)} aria-labelledby={`cs-${anchor(b.title)}`}>
          <H id={`cs-${anchor(b.title)}`}>{b.title}</H>
          <BlockBody b={b} print={print} />
        </section>
      ))}
    </div>
  )
}
