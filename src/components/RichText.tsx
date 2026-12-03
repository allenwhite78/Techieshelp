import { RichText as PayloadRichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { slugify } from '@/lib/slug'
import { nodeText } from '@/lib/lexical'
import CopyButton from './CopyButton'
import AdSlot from './AdSlot'

type Ctx = { categoryIds?: number[]; appId?: number }

const converters =
  (ctx: Ctx): JSXConvertersFunction =>
  ({ defaultConverters }) => ({
    ...defaultConverters,
    heading: ({ node, nodesToJSX }) => {
      const Tag = (['h2', 'h3', 'h4'].includes(node.tag) ? node.tag : 'h2') as 'h2' | 'h3' | 'h4'
      return <Tag id={slugify(nodeText(node as never))}>{nodesToJSX({ nodes: node.children })}</Tag>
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
            <pre><code data-lang={f.language}>{f.code}</code></pre>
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
      adBreak: () => <AdSlot slot="article-inline" categoryIds={ctx.categoryIds} appId={ctx.appId} className="slot-pad" />,
    },
  })

export default function RichText({ data, ctx = {} }: { data: unknown; ctx?: Ctx }) {
  if (!data) return null
  return <PayloadRichText data={data as SerializedEditorState} converters={converters(ctx)} disableContainer />
}
