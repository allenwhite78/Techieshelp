'use client'

/**
 * Last resort when a root layout itself fails, so nothing else on the site can render.
 * It has to bring its own <html> and styles.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-GB">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#05070a', color: '#e8edf5', font: '16px/1.6 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' }}>
        <main style={{ maxWidth: 520, padding: 24, textAlign: 'center' }}>
          <p style={{ color: '#22d3ee', fontFamily: 'ui-monospace, monospace', margin: 0 }}>Techies Help</p>
          <h1 style={{ fontSize: 32, margin: '8px 0' }}>The site is having a moment.</h1>
          <p style={{ color: '#9aa6b8' }}>Please try again in a few seconds.</p>
          <p style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => reset()} style={{ padding: '10px 18px', borderRadius: 10, border: 0, background: '#22d3ee', color: '#05070a', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>Try again</button>
            {/* A plain link on purpose: a full page load, because the app shell itself has failed. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ padding: '10px 18px', color: '#22d3ee' }}>Home</a>
          </p>
          {error.digest ? <p style={{ fontSize: 12, color: '#9aa6b8', fontFamily: 'ui-monospace, monospace' }}>Reference: {error.digest}</p> : null}
        </main>
      </body>
    </html>
  )
}
