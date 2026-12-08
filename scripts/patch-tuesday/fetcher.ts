/**
 * Polite fetching for the Patch Tuesday bot: one request at a time with a pause between, the bot's own
 * User-Agent, and an on-disk ETag / Last-Modified cache (kept between runs by actions/cache) so unchanged
 * pages cost a 304. Runs in GitHub Actions only.
 */
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export { USER_AGENT } from '../../src/patch-tuesday/userAgent'
import { USER_AGENT } from '../../src/patch-tuesday/userAgent'

export type FetchResult = { ok: boolean; status: number; url: string; body: string; fromCache: boolean }

export class Fetcher {
  requests = 0
  private last = 0
  constructor(
    private cacheDir: string,
    private pauseMs = 1200,
  ) {}

  private key(url: string) {
    return join(this.cacheDir, createHash('sha256').update(url).digest('hex').slice(0, 32))
  }

  /** GET with one slower retry when the server says it's busy (429/5xx). */
  async get(url: string, accept = 'text/html'): Promise<FetchResult> {
    const r = await this.once(url, accept)
    if (r.status === 429 || r.status >= 500 || r.status === 0) {
      await new Promise((res) => setTimeout(res, 15_000))
      return this.once(url, accept)
    }
    return r
  }

  private async once(url: string, accept: string): Promise<FetchResult> {
    await mkdir(this.cacheDir, { recursive: true })
    const wait = this.last + this.pauseMs - Date.now()
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    this.last = Date.now()
    this.requests++
    let cached: { etag?: string; lastModified?: string; url: string; body: string } | null = null
    try {
      cached = JSON.parse(await readFile(this.key(url), 'utf8'))
    } catch {
      cached = null
    }
    const headers: Record<string, string> = { 'User-Agent': USER_AGENT, Accept: accept }
    if (cached?.etag) headers['If-None-Match'] = cached.etag
    if (cached?.lastModified) headers['If-Modified-Since'] = cached.lastModified
    let res: Response
    try {
      res = await fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(60_000) })
    } catch (e) {
      return { ok: false, status: 0, url, body: String(e), fromCache: false }
    }
    if (res.status === 304 && cached) return { ok: true, status: 200, url: cached.url, body: cached.body, fromCache: true }
    const body = await res.text()
    if (res.ok) {
      const etag = res.headers.get('etag') ?? undefined
      const lastModified = res.headers.get('last-modified') ?? undefined
      if (etag || lastModified) await writeFile(this.key(url), JSON.stringify({ etag, lastModified, url: res.url, body }))
    }
    return { ok: res.ok, status: res.status, url: res.url || url, body, fromCache: false }
  }

  async json<T>(url: string): Promise<T> {
    const r = await this.get(url, 'application/json')
    if (!r.ok) throw new Error(`GET ${url} → ${r.status}`)
    return JSON.parse(r.body) as T
  }
}
