import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { classify, normalisePath, parseRedirectCsv, searchHint } from './rules'

const root = join(__dirname, '../..')
const rows = parseRedirectCsv(readFileSync(join(root, 'data/legacy/redirects-301.csv'), 'utf8'))

describe('legacy URL rules', () => {
  it('sends old RSS readers to the real feed', () => {
    for (const p of ['/feed', '/feed/atom', '/rss']) expect(classify(p)).toEqual({ kind: 'feed' })
    expect(classify('/comments/feed')).toEqual({ kind: 'gone' })
  })

  it('treats scanner probes as junk (404, not logged)', () => {
    for (const p of [
      '/wp-login.php', '/.env', '/config.json', '/secrets.yml', '/docker-compose.yml', '/phpinfo.php~', '/config.json.save',
      '/downloads/mpssvc.reg', '/search/anything', '/ipfs/bafkrei', '/etc/logrotate.conf', '/var/log/auth.log*',
      '/static/chunks/0637v33xsjp-6.js', '/webroot/index.php/_environment', '/_profiler/phpinfo', '/wp', '/wordpress',
      '/WordPress', '/old', '/new', '/backup', '/bk', '/bc', '/main', '/home', '/blog', '/files', '/images', '/uploads',
      '/sites/default/files', '/phpinfo', '/info', '/_environment', '/zabbix/favicon.ico', '/app-ads.txt', '/README.md',
    ]) expect(classify(p), p).toEqual({ kind: 'junk' })
  })

  it('logs stray null links as a bug signal', () => {
    expect(classify('/null')).toEqual({ kind: 'nullish' })
    expect(classify('/reference/null')).toEqual({ kind: 'nullish' })
  })

  it('looks old posts up, with /amp, /embed and /feed following their base page', () => {
    expect(classify('/cannot-login-to-exchange-2013-ecp-after-new-install')).toEqual({ kind: 'lookup', path: '/cannot-login-to-exchange-2013-ecp-after-new-install' })
    expect(classify('/old-post/amp')).toEqual({ kind: 'lookup', path: '/old-post', variantOf: '/old-post/amp' })
    expect(classify('/old-post/embed')).toMatchObject({ path: '/old-post' })
    expect(classify('/exchange-2013-change-owa-log-on-options/feed')).toMatchObject({ path: '/exchange-2013-change-owa-log-on-options' })
    expect(classify('/Kbs/KB000035.html')).toMatchObject({ kind: 'lookup' })
    expect(classify('/category/igel')).toMatchObject({ kind: 'lookup' })
  })

  it('normalises paths', () => {
    expect(normalisePath('/flush-dns-cache/')).toBe('/flush-dns-cache')
    expect(normalisePath('/you-don%E2%80%99t-have')).toBe('/you-don’t-have')
    expect(normalisePath('/%E0%A4%A')).toBe('/%E0%A4%A')
    expect(normalisePath('/')).toBe('/')
  })

  it('suggests search words from an old slug', () => {
    expect(searchHint('/cannot-login-to-exchange-2013-ecp-after-new-install')).toBe('cannot login exchange ecp new')
  })
})

describe('the committed redirect map', () => {
  it('has the 301 rows, each a single hop to a page on the new site', () => {
    expect(rows.length).toBeGreaterThan(150)
    const froms = new Set(rows.map((r) => r.from))
    expect(froms.size).toBe(rows.length)
    for (const r of rows) {
      expect(froms.has(r.to), `${r.from} → ${r.to} would chain`).toBe(false)
      expect(classify(r.from).kind, `${r.from} must reach the lookup`).toBe('lookup')
      expect(r.to.includes('?') || r.to.includes('#')).toBe(false)
    }
  })

  it('never sends an old post to the home page', () => {
    const home = rows.filter((r) => r.to === '/').map((r) => r.from)
    expect(home.sort()).toEqual(['/Features.html', '/KB.html', '/index.html'])
  })
})
