import { Fragment } from 'react'

/** Plain guide text with `backtick` spans shown as inline code. Text only: never HTML (APP_PRINCIPLES 1.7). */
export default function Inline({ text }: { text: string | null | undefined }) {
  if (!text) return null
  return <>{text.split(/(`[^`\n]+`)/g).map((part, i) => (part.length > 2 && part.startsWith('`') && part.endsWith('`') ? <code key={i} className="mono">{part.slice(1, -1)}</code> : <Fragment key={i}>{part}</Fragment>))}</>
}
