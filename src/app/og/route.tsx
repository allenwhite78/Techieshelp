import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

/**
 * Auto-generated social share image: /og?title=…&kicker=… In the site's look (brand pass PR 3): Atkinson
 * Hyperlegible Next and Mono, the teal brand colour, the solid teal "th" mark and one soft teal glow.
 * `next/og` can't use `next/font` or WOFF2, so it reads static WOFF files committed beside it (OFL 1.1, see
 * ./fonts/OFL.txt).
 */
const BRAND = '#3cc6b0'
const fontDir = join(process.cwd(), 'src/app/og/fonts')
let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 700; style: 'normal' }[]> | undefined
const loadFonts = () =>
  (fonts ??= Promise.all([
    readFile(join(fontDir, 'atkinson-hyperlegible-next-latin-700-normal.woff')).then((data) => ({ name: 'Atkinson Hyperlegible Next', data, weight: 700 as const, style: 'normal' as const })),
    readFile(join(fontDir, 'atkinson-hyperlegible-next-latin-400-normal.woff')).then((data) => ({ name: 'Atkinson Hyperlegible Next', data, weight: 400 as const, style: 'normal' as const })),
    readFile(join(fontDir, 'atkinson-hyperlegible-mono-latin-600-normal.woff')).then((data) => ({ name: 'Atkinson Hyperlegible Mono', data, weight: 600 as const, style: 'normal' as const })),
  ]))

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const title = (searchParams.get('title') || 'Techies Help').slice(0, 110)
  const kicker = (searchParams.get('kicker') || 'techieshelp.com').slice(0, 40)
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          padding: 72, background: '#06080c', color: '#e8edf5', fontFamily: 'Atkinson Hyperlegible Next',
          backgroundImage: 'radial-gradient(900px 450px at 10% 0%, rgba(60,198,176,0.22), transparent 70%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 600, fontFamily: 'Atkinson Hyperlegible Mono', color: '#06080c', background: BRAND }}>th</div>
          <div style={{ fontSize: 34, fontWeight: 600, fontFamily: 'Atkinson Hyperlegible Mono' }}>techies_help</div>
          <div style={{ marginLeft: 'auto', fontSize: 24, fontWeight: 600, fontFamily: 'Atkinson Hyperlegible Mono', color: BRAND, textTransform: 'uppercase', letterSpacing: 2 }}>{kicker}</div>
        </div>
        <div style={{ fontSize: title.length > 60 ? 60 : 76, fontWeight: 700, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 1000 }}>{title}</div>
        <div style={{ display: 'flex', fontSize: 24, fontWeight: 400, color: '#9aa6b8' }}>Tools that save an afternoon. Studios that save a week.</div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await loadFonts(), headers: { 'Cache-Control': 'public, max-age=86400, immutable' } },
  )
}
