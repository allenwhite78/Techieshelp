import { ImageResponse } from 'next/og'

/** Auto-generated social share image: /og?title=…&kicker=… */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const title = (searchParams.get('title') || 'Techies Help').slice(0, 110)
  const kicker = (searchParams.get('kicker') || 'techieshelp.com').slice(0, 40)
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          padding: 72, background: '#06080c', color: '#e8edf5',
          backgroundImage: 'radial-gradient(800px 400px at 10% 0%, rgba(34,211,238,0.25), transparent 70%), radial-gradient(700px 400px at 100% 100%, rgba(167,139,250,0.25), transparent 70%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 800, color: '#05070a', background: 'linear-gradient(120deg,#22d3ee,#a78bfa 60%,#fb7185)' }}>th</div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>techies_help</div>
          <div style={{ marginLeft: 'auto', fontSize: 24, color: '#22d3ee', textTransform: 'uppercase', letterSpacing: 2 }}>{kicker}</div>
        </div>
        <div style={{ fontSize: title.length > 60 ? 60 : 76, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 1000 }}>{title}</div>
        <div style={{ display: 'flex', fontSize: 24, color: '#7d8899' }}>Practical tools for people who run technology</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=86400, immutable' } },
  )
}
