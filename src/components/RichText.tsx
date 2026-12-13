import Link from './Link'
import { Fragment } from 'react'
import {
  LinkJSXConverter,
  RichText as PayloadRichText,
  type JSXConvertersFunction,
} from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { slugify } from '@/lib/slug'
import { headingIds, nodeText } from '@/lib/lexical'
import StepFigure from '@/walkthroughs/StepFigure'
import { docHref, getAutoLinkTargets, type AutoLinkTarget } from '@/lib/taxonomy'
import CopyButton from './CopyButton'
import AdSlot from './AdSlot'

type Ctx = { categoryIds?: number[]; appId?: number; selfHref?: string; /** false: no automatic links to tools (legal pages). */ autoLinks?: boolean; /** Explainer articles: how many numbered sources exist, so [^n] markers become links to them. */ citations?: number }
type AnyNode = { type?: string; parent?: AnyNode }

const MAX_AUTOLINKS = 8
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** True when a text node sits inside a link or heading (never auto-link there). */
function insideNoLinkZone(parent?: AnyNode): boolean {
  for (let p = parent; p; p = p.parent) {
    if (p.type === 'link' || p.type === 'autolink' || p.type === 'heading') return true
  }
  return false
}

const converters =
  (ctx: Ctx, targets: AutoLinkTarget[], ids: Map<unknown, string>): JSXConvertersFunction =>
  ({ defaultConverters }) => {
    // First mention of each tool gets linked, once per page, capped.
    const used = new Set<string>(ctx.selfHref ? [ctx.selfHref] : [])
    const defaultText = defaultConverters.text as (args: unknown) => React.ReactNode

    return {
      ...defaultConverters,
      ...LinkJSXConverter({ internalDocToHref: ({ linkNode }) => docHref(linkNode.fields.doc?.relationTo ?? '', linkNode.fields.doc?.value) }),

      text: (args) => {
        const { node, parent } = args as { node: { text: string }; parent?: AnyNode }
        if (ctx.citations && /\[\^\d+\]/.test(node.text ?? '')) {
          // Numbered citations: "[^2]" becomes a superscript link to source 2 (only numbers that exist).
          const piece = (text: string) => defaultText({ ...(args as object), node: { ...node, text } })
          return (
            <Fragment>
              {node.text.split(/(\[\^\d+\])/g).filter(Boolean).map((part, i) => {
                const n = Number(/^\[\^(\d+)\]$/.exec(part)?.[1])
                return n && n <= ctx.citations! ? (
                  <sup key={i} className="cite-ref"><a href={`#cite-${n}`} aria-label={`Source ${n}`}>[{n}]</a></sup>
                ) : (
                  <Fragment key={i}>{piece(part)}</Fragment>
                )
              })}
            </Fragment>
          )
        }
        if (used.size - (ctx.selfHref ? 1 : 0) >= MAX_AUTOLINKS || insideNoLinkZone(parent) || !node.text) return defaultText(args)
        for (const t of targets) {
          if (used.has(t.key)) continue
          const m = new RegExp(`\\b${escapeRe(t.phrase)}\\b`, 'i').exec(node.text)
          if (!m) continue
          used.add(t.key)
          const before = node.text.slice(0, m.index)
          const match = node.text.slice(m.index, m.index + m[0].length)
          const after = node.text.slice(m.index + m[0].length)
          const piece = (text: string) => defaultText({ ...(args as object), node: { ...node, text } })
          return (
            <Fragment>
              {before && piece(before)}
              <Link href={t.href} className="autolink" title={`Free tool: ${t.phrase}`}>{piece(match)}</Link>
              {after && piece(after)}
            </Fragment>
          )
        }
        return defaultText(args)
      },

      heading: ({ node, nodesToJSX }) => {
        const Tag = (['h2', 'h3', 'h4'].includes(node.tag) ? node.tag : 'h2') as 'h2' | 'h3' | 'h4'
        const id = ids.get(node as never) ?? slugify(nodeText(node as never))
        return (
          <Tag id={id}>
            {nodesToJSX({ nodes: node.children })}
            <a className="heading-anchor" href={`#${id}`} aria-hidden="true" tabIndex={-1}>#</a>
          </Tag>
        )
      },

      // Tables use the site's .prose table styles rather than Lexical's inline borders
      table: ({ node, nodesToJSX }) => (
        // Focusable so keyboard users can scroll a wide table sideways on a phone.
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Table">
          <table>
            <tbody>{nodesToJSX({ nodes: node.children })}</tbody>
          </table>
        </div>
      ),
      tablerow: ({ node, nodesToJSX }) => <tr>{nodesToJSX({ nodes: node.children })}</tr>,
      tablecell: ({ node, nodesToJSX }) => {
        const n = node as { headerState?: number; colSpan?: number; rowSpan?: number; children: never[] }
        const Tag = (n.headerState ?? 0) > 0 ? 'th' : 'td'
        // Cells hold a paragraph; render its contents directly so cells don't get paragraph margins
        const kids = n.children.flatMap((c: { type?: string; children?: never[] }) => (c.type === 'paragraph' ? (c.children ?? []) : [c])) as never[]
        return (
          <Tag colSpan={n.colSpan && n.colSpan > 1 ? n.colSpan : undefined} rowSpan={n.rowSpan && n.rowSpan > 1 ? n.rowSpan : undefined}>
            {nodesToJSX({ nodes: kids, parent: node as never })}
          </Tag>
        )
      },

      blocks: {
        code: ({ node }: { node: { fields: unknown } }) => {
          const f = node.fields as { code: string; language?: string; filename?: string }
          return (
            <figure className="codeblock">
              <div className="codeblock-bar">
                <span>{f.filename || f.language}</span>
                <CopyButton text={f.code} />
              </div>
              <pre tabIndex={0}><code data-lang={f.language}>{f.code}</code></pre>
            </figure>
          )
        },
        callout: ({ node }: { node: { fields: unknown } }) => {
          const f = node.fields as { tone?: string; title?: string; body: string }
          const label = f.title || { info: 'Note', tip: 'Tip', warning: 'Warning', field: 'From the field' }[f.tone ?? 'info']
          return (
            <aside className={`callout ${f.tone ?? 'info'}`}>
              <strong>{label}</strong>
              {f.body}
            </aside>
          )
        },
        walkthroughStep: ({ node }: { node: { fields: unknown } }) => {
          const f = node.fields as { walkthrough: string; step: number; note?: string | null }
          return <StepFigure slug={f.walkthrough} step={f.step} note={f.note} />
        },
        adBreak: () => <AdSlot pageType="article" position="inline" categoryIds={ctx.categoryIds} appId={ctx.appId} className="slot-pad" />,
      },
    }
  }

/**
 * Renders Payload rich text with: heading anchors (for the table of contents),
 * internal links to tools/articles/topics/tags, automatic links to tools on first
 * mention, and the Code / Callout / Ad break blocks.
 */
export default async function RichText({ data, ctx = {}, ids }: { data: unknown; ctx?: Ctx; /** Heading ids worked out over the whole document, when rendering one part of it (explainer panels). */ ids?: Map<unknown, string> }) {
  if (!data) return null
  const targets = ctx.autoLinks === false ? [] : await getAutoLinkTargets()
  return <PayloadRichText data={data as SerializedEditorState} converters={converters(ctx, targets, ids ?? (headingIds(data) as Map<unknown, string>))} disableContainer />
}
