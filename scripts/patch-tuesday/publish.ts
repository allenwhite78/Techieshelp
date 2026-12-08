/**
 * Talks to the site's Payload REST API as the least-privilege "patch-bot" user (API key in the GitHub secret
 * PAYLOAD_PATCH_BOT_KEY). The bot can read and write patchReleases and nothing else.
 */
import type { PatchRelease } from '../../src/patch-tuesday/types'

export type Stored = { id: number | string; slug: string; status: 'published' | 'draft'; data: PatchRelease | null }

export class PayloadClient {
  constructor(
    private site: string,
    private apiKey: string,
  ) {}

  private headers() {
    return { Authorization: `users API-Key ${this.apiKey}`, 'Content-Type': 'application/json', Accept: 'application/json' }
  }

  async find(slug: string): Promise<Stored | null> {
    const res = await fetch(`${this.site}/api/patch-releases?where[slug][equals]=${encodeURIComponent(slug)}&limit=1&depth=0`, { headers: this.headers() })
    if (!res.ok) throw new Error(`Payload find ${slug} → ${res.status} ${await res.text()}`)
    const j = (await res.json()) as { docs: Stored[] }
    return j.docs[0] ?? null
  }

  async save(release: PatchRelease, status: 'published' | 'draft', existing: Stored | null): Promise<Stored> {
    const body = JSON.stringify({
      slug: release.slug,
      title: release.title,
      releaseDate: release.releaseDate,
      status,
      lastSyncedAt: release.lastSyncedAt,
      data: release,
    })
    const res = existing
      ? await fetch(`${this.site}/api/patch-releases/${existing.id}?depth=0`, { method: 'PATCH', headers: this.headers(), body })
      : await fetch(`${this.site}/api/patch-releases?depth=0`, { method: 'POST', headers: this.headers(), body })
    if (!res.ok) throw new Error(`Payload save ${release.slug} → ${res.status} ${(await res.text()).slice(0, 500)}`)
    const j = (await res.json()) as { doc: Stored }
    return j.doc
  }

  /** Records the problems on a published release without replacing its data. */
  async notePublishedProblems(existing: Stored, problems: PatchRelease['problems'], checkedAt: string): Promise<void> {
    if (!existing.data) return
    const data = { ...existing.data, problems, lastSyncedAt: existing.data.lastSyncedAt }
    const res = await fetch(`${this.site}/api/patch-releases/${existing.id}?depth=0`, { method: 'PATCH', headers: this.headers(), body: JSON.stringify({ data, lastCheckedAt: checkedAt }) })
    if (!res.ok) throw new Error(`Payload note ${existing.slug} → ${res.status}`)
  }
}
