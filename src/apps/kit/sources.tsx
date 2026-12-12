/**
 * Official sources for a tool's figures (APP_PRINCIPLES 4.3): shown next to its "last checked" note.
 * A tool that exports LAST_CHECKED also exports SOURCES, enforced by src/apps/sources.test.ts.
 */
export type Source = { label: string; url: string }

export function SourceLinks({ sources }: { sources: Source[] }) {
  if (!sources.length) return null
  return (
    <>
      {' '}Sources:{' '}
      {sources.map((s, i) => (
        <span key={s.url}>{i ? ', ' : ''}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></span>
      ))}.
    </>
  )
}
