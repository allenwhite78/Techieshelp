/**
 * Trademark and attribution notice for the diagram tools (Diagram Generator now, Diagram Studio later).
 * Lists only the notations the page actually offers. Kept factual: names, owners and the no-endorsement line.
 */
export type NoticeNotation = 'archimate' | 'c4' | 'aws' | 'azure'

/** Tools that draw in these notations show the notice under the tool. */
export const TOOL_NOTICES: Record<string, NoticeNotation[]> = { 'architecture-diagram-generator': ['archimate', 'c4'] }

const LINES: Record<NoticeNotation, string> = {
  archimate: 'ArchiMate® and TOGAF® are registered trademarks of The Open Group. Our ArchiMate shapes are our own drawings of the published notation.',
  c4: 'The C4 model was created by Simon Brown (c4model.com).',
  aws: 'AWS and the AWS product names are trademarks of Amazon.com, Inc. or its affiliates. AWS Architecture Icons are used under AWS’s terms for architecture diagrams.',
  azure: 'Microsoft, Azure and the Azure product names are trademarks of the Microsoft group of companies. Azure icons are used under Microsoft’s terms for architectural diagrams.',
}
const OWNERS: Record<NoticeNotation, string> = { archimate: 'The Open Group', c4: '', aws: 'Amazon', azure: 'Microsoft' }

export const noticeText = (notations: NoticeNotation[]): string[] => {
  const owners = [...new Set(notations.map((n) => OWNERS[n]).filter(Boolean))]
  return [
    ...notations.map((n) => LINES[n]),
    ...(owners.length ? [`Techies Help is independent and isn’t affiliated with, sponsored or endorsed by ${owners.length > 1 ? `${owners.slice(0, -1).join(', ')} or ${owners.at(-1)}` : owners[0]}.`] : []),
  ]
}

export default function TrademarkNotice({ notations }: { notations: NoticeNotation[] }) {
  if (!notations.length) return null
  return (
    <aside className="tm-notice" aria-label="Trademarks and attribution">
      <h2 className="sub">Trademarks and attribution</h2>
      {noticeText(notations).map((l) => <p key={l} className="muted">{l}</p>)}
    </aside>
  )
}
