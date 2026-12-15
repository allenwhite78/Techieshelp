import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { costLandingContent, COST_APP_PATH, COST_LANDING_PATH } from './landing'
import { studioById } from '../studio/platform/studios'

describe('Cloud Cost Explorer landing page', () => {
  const c = costLandingContent()
  it('matches the studio registry', () => {
    const s = studioById('cloud-costs')!
    expect(s.landing).toBe(COST_LANDING_PATH)
    expect(s.app).toBe(COST_APP_PATH)
  })
  it('says Beta and that bills stay in the browser, and promises nothing unbuilt', () => {
    const text = JSON.stringify(c)
    expect(text).toMatch(/Beta/)
    expect(text).toMatch(/never uploaded/)
    expect(text).not.toMatch(/coming soon|Premium|Google Cloud billing import/i)
    expect(c.title.length).toBeLessThanOrEqual(60)
    expect(c.description.length).toBeLessThanOrEqual(160)
  })
  it('has a dark and a light screenshot for every centrepiece', () => {
    for (const p of c.centrepieces) for (const t of ['dark', 'light'])
      expect(existsSync(path.join(process.cwd(), 'public/images/studios/cloud-cost-explorer', `${p.id}-${t}.webp`)), `${p.id}-${t}`).toBe(true)
  })
})
