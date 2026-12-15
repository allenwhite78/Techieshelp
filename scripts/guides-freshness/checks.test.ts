import { describe, expect, it } from 'vitest'
import { checkCliCall, checkPsCall, classifyLink, compareFingerprint, fingerprint, isLandingPage, newMajor, normaliseDate, parseCli, parsePowerShell, planTasks, recheckDue, reviewDue, robotsDisallows, setupProblem, stateOf, weekTitle, worksWithMajor } from './checks'
import { scopeBotUpdate, BotScopeError } from '../../src/guides/botScope'
import { FIXTURE_GUIDE } from '../../src/guides/fixtures'
import { mergeReport, parseReport } from '../../src/guides/report'

const LEARN = (date: string) => `<html><head><meta name="ms.date" content="${date}" /><title>x</title></head><body><main><h1>Manage resource groups</h1><p>Text</p></main></body></html>`

describe('review due', () => {
  it('is due after the interval, or when never reviewed', () => {
    const now = new Date('2026-12-10T00:00:00Z')
    expect(reviewDue('2026-09-01T00:00:00Z', 90, now)).toBe(true)
    expect(reviewDue('2026-11-01T00:00:00Z', 90, now)).toBe(false)
    expect(reviewDue(null, 90, now)).toBe(true)
  })
  it('flags the 30-day re-check (C.2.4) from the last review, or from publishing for a new guide', () => {
    const at = new Date('2026-12-11T06:00:00Z')
    expect(recheckDue('2026-11-10T00:00:00Z', at)).toBe(true)
    expect(recheckDue('2026-11-12T00:00:00Z', at)).toBe(false)
    expect(recheckDue(null, at)).toBe(true)
  })
})

describe('source fingerprints', () => {
  it('reads Microsoft Learn ms.date (US order)', () => {
    expect(fingerprint({ url: 'https://learn.microsoft.com/x', html: LEARN('12/03/2026') }, '2026-12-07T05:30:00Z')).toMatchObject({ kind: 'msDate', value: '2026-12-03' })
  })
  it('falls back to "Last updated" text, ETag, Last-Modified, then a hash of the main text', () => {
    expect(fingerprint({ url: 'u', html: '<main><p>Last updated 2026-11-20 UTC.</p></main>' })).toMatchObject({ kind: 'lastUpdated', value: '2026-11-20' })
    expect(fingerprint({ url: 'u', html: '<main>x</main>', headers: { etag: '"abc"' } })).toMatchObject({ kind: 'etag', value: '"abc"' })
    expect(fingerprint({ url: 'u', html: '<main>x</main>', headers: { etag: 'W/"weak"', 'last-modified': 'Tue, 01 Dec 2026 10:00:00 GMT' } })).toMatchObject({ kind: 'lastModified', value: '2026-12-01' })
    const a = fingerprint({ url: 'u', html: '<main><p>Same words</p><script>var t=1</script></main>' })
    const b = fingerprint({ url: 'u', html: '<nav>menu</nav><main><p>Same   words</p><script>var t=2</script></main>' })
    expect(a.kind).toBe('hash')
    expect(a.value).toBe(b.value)
  })
  it('normalises dates', () => {
    expect(normaliseDate('1/9/2027')).toBe('2027-01-09')
    expect(normaliseDate('2026-12-03T10:00:00Z')).toBe('2026-12-03')
  })
  it('flags a changed ms.date with the date it changed', () => {
    const prev = fingerprint({ url: 'u', html: LEARN('11/02/2026') }, '2026-11-10T00:00:00Z')
    const next = fingerprint({ url: 'u', html: LEARN('12/03/2026') }, '2026-12-07T00:00:00Z')
    expect(compareFingerprint(prev, next, '2026-10-01T00:00:00Z')).toMatchObject({ outcome: 'changed', changedOn: '2026-12-03' })
    expect(compareFingerprint(prev, prev, '2026-10-01T00:00:00Z').outcome).toBe('same')
  })
  it('re-baselines silently after "Mark reviewed" or the first run', () => {
    const prev = fingerprint({ url: 'u', html: LEARN('11/02/2026') }, '2026-11-10T00:00:00Z')
    const next = fingerprint({ url: 'u', html: LEARN('12/03/2026') }, '2026-12-07T00:00:00Z')
    expect(compareFingerprint(prev, next, '2026-12-01T00:00:00Z').outcome).toBe('baseline')
    expect(compareFingerprint(undefined, next, null).outcome).toBe('baseline')
  })
})

describe('links', () => {
  it('404 and 410 are broken', () => {
    expect(classifyLink([{ url: 'https://learn.microsoft.com/a/b', status: 404 }])).toMatchObject({ outcome: 'broken' })
    expect(classifyLink([{ url: 'https://x.example/a', status: 410 }])).toMatchObject({ outcome: 'broken' })
  })
  it('a redirect to a generic landing page is broken', () => {
    expect(isLandingPage('https://learn.microsoft.com/en-gb/')).toBe(true)
    expect(classifyLink([{ url: 'https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat.html', status: 301 }, { url: 'https://docs.aws.amazon.com/', status: 200 }])).toMatchObject({ outcome: 'broken', detail: expect.stringMatching(/landing page/) })
  })
  it('permanent redirects to the same document are auto-fixed', () => {
    expect(classifyLink([{ url: 'https://docs.example.com/old/manage-groups', status: 301 }, { url: 'https://docs.example.com/new/area/manage-groups', status: 200 }])).toEqual({ outcome: 'autofix', url: 'https://docs.example.com/new/area/manage-groups', detail: expect.any(String) })
  })
  it('permanent redirects to a different page are broken; temporary ones and locale changes are fine', () => {
    expect(classifyLink([{ url: 'https://d.example/a/topic-one', status: 308 }, { url: 'https://d.example/b/topic-two', status: 200 }]).outcome).toBe('broken')
    expect(classifyLink([{ url: 'https://d.example/a/x', status: 302 }, { url: 'https://d.example/b/y', status: 200 }]).outcome).toBe('ok')
    expect(classifyLink([{ url: 'https://learn.microsoft.com/azure/x', status: 301 }, { url: 'https://learn.microsoft.com/en-gb/azure/x', status: 200 }]).outcome).toBe('ok')
  })
  it('server errors, rate limits and logins are "unknown", not tasks', () => {
    expect(classifyLink([{ url: 'u', status: 503 }]).outcome).toBe('unknown')
    expect(classifyLink([{ url: 'u', status: 403 }]).outcome).toBe('unknown')
    expect(classifyLink([{ url: 'u', status: 406 }]).outcome).toBe('unknown')
  })
})

describe('CLI checks', () => {
  const snippet = `# create it
az group create --name rg-x \\
  --location uksouth --tags a=b
RG_ID=$(az group show --name rg-x --query id -o tsv)
aws s3 cp ./file.txt s3://bucket/ --sse AES256 && echo done`
  it('parses commands, continuations, substitutions and flags', () => {
    expect(parseCli(snippet)).toEqual([
      { tool: 'az', words: ['group', 'create'], flags: ['--name', '--location', '--tags'], line: 2 },
      { tool: 'az', words: ['group', 'show'], flags: ['--name', '--query'], line: 4 },
      { tool: 'aws', words: ['s3', 'cp'], flags: ['--sse'], line: 5 },
    ])
  })
  const help = (map: Record<string, string>) => (w: string[]) => (w.join(' ') in map ? { ok: true, text: map[w.join(' ')]! } : { ok: false, text: '' })
  it('passes when the command and flags exist', () => {
    expect(checkCliCall({ tool: 'az', words: ['group', 'create'], flags: ['--name', '--output'], line: 1 }, help({ 'group create': 'Arguments\n --name -n\n --location -l' }))).toBeNull()
  })
  it('flags a removed parameter as High', () => {
    expect(checkCliCall({ tool: 'az', words: ['group', 'create'], flags: ['--name', '--old-flag'], line: 1 }, help({ 'group create': ' --name -n' }))).toMatchObject({ severity: 'high', signal: 'cliMissing', detail: expect.stringMatching(/--old-flag/) })
  })
  it('flags a missing command as High', () => {
    expect(checkCliCall({ tool: 'az', words: ['network', 'gone'], flags: [], line: 1 }, help({ network: 'Commands' }))).toMatchObject({ severity: 'high' })
  })
  it('flags deprecation as Medium', () => {
    expect(checkCliCall({ tool: 'az', words: ['ad', 'sp', 'create-for-rbac'], flags: [], line: 1 }, help({ 'ad sp create-for-rbac': 'This command has been deprecated and will be removed in a future release.' }))).toMatchObject({ severity: 'medium', signal: 'cliDeprecated' })
  })
  it("doesn't flag a command because an option it doesn't use is deprecated", () => {
    const aksHelp = 'Command\n    az aks create : Create a new managed Kubernetes cluster.\n\nArguments\n    --name -n [Required]\n    --tier\n    --enable-pod-security-policy [Deprecated] : Enable pod security policy.\n        Argument \'enable_pod_security_policy\' has been deprecated and will be removed in a future release.\n'
    expect(checkCliCall({ tool: 'az', words: ['aks', 'create'], flags: ['--name', '--tier'], line: 1 }, help({ 'aks create': aksHelp }))).toBeNull()
  })
  it('still flags a deprecated option the guide uses', () => {
    const h = 'Command\n    az aks create : Create.\n\nArguments\n    --enable-pod-security-policy [Deprecated] : Enable pod security policy.\n'
    expect(checkCliCall({ tool: 'az', words: ['aks', 'create'], flags: ['--enable-pod-security-policy'], line: 1 }, help({ 'aks create': h }))).toMatchObject({ signal: 'cliDeprecated', detail: expect.stringMatching(/--enable-pod-security-policy/) })
  })
  it('matches option names exactly when checking deprecation', () => {
    const h = 'Command\n    az x create : Create.\n\nArguments\n    --enable-aad\n    --enable-aad-legacy [Deprecated]\n'
    expect(checkCliCall({ tool: 'az', words: ['x', 'create'], flags: ['--enable-aad'], line: 1 }, help({ 'x create': h }))).toBeNull()
  })
  it('accepts positional arguments after the command path', () => {
    expect(checkCliCall({ tool: 'gcloud', words: ['config', 'set', 'project', 'demo'], flags: [], line: 1 }, help({ 'config set': 'SECTION/PROPERTY VALUE' }))).toBeNull()
  })
})

describe('PowerShell checks', () => {
  it('parses cmdlets and parameters', () => {
    expect(parsePowerShell("New-AzResourceGroup -Name 'rg' -Location uksouth `\n  -Tag @{ a = 'b' }\nGet-MgUser -All | Select-Object Id")).toEqual([
      { cmdlet: 'New-AzResourceGroup', params: ['Name', 'Location', 'Tag'] },
      { cmdlet: 'Get-MgUser', params: ['All'] },
      { cmdlet: 'Select-Object', params: [] },
    ])
  })
  it('flags missing cmdlets and parameters; ignores modules not installed', () => {
    expect(checkPsCall({ cmdlet: 'Get-MgUser', params: ['All'] }, { exists: false, params: [] })).toMatchObject({ severity: 'high' })
    expect(checkPsCall({ cmdlet: 'Get-MgUser', params: ['Gone'] }, { exists: true, params: ['All', 'Filter'] })).toMatchObject({ detail: expect.stringMatching(/-Gone/) })
    expect(checkPsCall({ cmdlet: 'Get-MgUser', params: ['all', 'Verbose'] }, { exists: true, params: ['All'] })).toBeNull()
    expect(checkPsCall({ cmdlet: 'Get-MgUser', params: [] }, undefined)).toBeNull()
  })
})

describe('new major versions', () => {
  it('reads the major from "Works with" and compares with the latest release', () => {
    expect(worksWithMajor('OPNsense 25.7', /OPNsense/)).toBe(25)
    expect(worksWithMajor('Caddy 2.x', /Caddy/)).toBe(2)
    expect(newMajor('Caddy 2.x', { 'caddyserver/caddy': 'v3.0.0' })).toEqual([expect.objectContaining({ severity: 'medium', signal: 'newMajorVersion' })])
    expect(newMajor('Caddy 2.x', { 'caddyserver/caddy': 'v2.9.1' })).toEqual([])
  })
})

describe('state and task de-duplication', () => {
  it('derives the state from the worst signal', () => {
    expect(stateOf([])).toBe('fresh')
    expect(stateOf([{ severity: 'low' }])).toBe('due')
    expect(stateOf([{ severity: 'low' }, { severity: 'medium' }])).toBe('needsReview')
    expect(stateOf([{ severity: 'medium' }, { severity: 'high' }])).toBe('broken')
  })
  it('keeps one open task per guide + step + signal', () => {
    const s = (step: string, signal: 'sourceChanged' | 'brokenLink') => ({ stepKey: step, signal, severity: 'medium' as const, detail: '', at: '' })
    const plan = planTasks(7, [s('a', 'sourceChanged'), s('a', 'sourceChanged'), s('a', 'brokenLink'), s('b', 'sourceChanged')], [{ id: 99, dedupeKey: 'guide:7:a:sourceChanged' }])
    expect(plan.update.map((u) => u.id)).toEqual([99])
    expect(plan.create.map((c) => c.dedupeKey)).toEqual(['guide:7:a:brokenLink', 'guide:7:b:sourceChanged'])
  })
})

describe('the bot never writes outside the freshness group', () => {
  const original = FIXTURE_GUIDE as unknown as Record<string, unknown>
  it('allows freshness', () => {
    expect(scopeBotUpdate(original, { freshness: { state: 'fresh' } })).toEqual({ freshness: { state: 'fresh' } })
  })
  it('refuses instructions, status, review fields and titles', () => {
    expect(() => scopeBotUpdate(original, { status: 'draft' })).toThrow(BotScopeError)
    expect(() => scopeBotUpdate(original, { lastReviewedAt: '2027-01-01' })).toThrow(BotScopeError)
    const steps = structuredClone(FIXTURE_GUIDE.steps)
    steps[1]!.cli = { tool: 'az', code: 'az group delete --name everything' }
    expect(() => scopeBotUpdate(original, { steps })).toThrow(BotScopeError)
  })
  it('allows only a source URL change inside steps (the redirect fix)', () => {
    const steps = structuredClone(FIXTURE_GUIDE.steps)
    steps[1]!.sources = [{ title: steps[1]!.sources![0]!.title, url: 'https://learn.microsoft.com/azure/azure-resource-manager/management/manage-resource-groups-cli-new' }]
    expect(scopeBotUpdate(original, { steps })).toEqual({ steps })
    const renamed = structuredClone(steps)
    renamed[1]!.sources![0]!.title = 'Changed title'
    expect(() => scopeBotUpdate(original, { steps: renamed })).toThrow(BotScopeError)
  })
  it('ignores unchanged fields sent back', () => {
    expect(scopeBotUpdate(original, { title: FIXTURE_GUIDE.title, freshness: {} })).toEqual({ freshness: {} })
  })
})

describe('reader reports', () => {
  const good = { guide: 'azure-hub-and-spoke-network', step: 'create-hub', reason: 'outdated', text: '<b>The</b> blade moved', email: '' }
  it('validates, strips HTML and drops honeypot submissions', () => {
    expect(parseReport(good)).toEqual({ ok: true, report: { guide: good.guide, step: good.step, reason: 'outdated', text: 'The blade moved' } })
    expect(parseReport({ ...good, website: 'spam' }).ok).toBe(false)
    expect(parseReport({ ...good, reason: 'nonsense' }).ok).toBe(false)
    expect(parseReport({ ...good, email: 'not-an-email' }).ok).toBe(false)
    expect(parseReport({ ...good, text: 'x'.repeat(900) })).toMatchObject({ ok: true, report: { text: 'x'.repeat(500) } })
  })
  it('merges reports into one task and goes High at three', () => {
    const r = { guide: 'g', step: 's', reason: 'outdated' as const, text: 'x' }
    const one = mergeReport(undefined, r)
    const three = mergeReport(mergeReport(one, r), r)
    expect(one).toMatchObject({ reports: 1, severity: 'medium' })
    expect(three).toMatchObject({ reports: 3, severity: 'high' })
    expect((three.evidence as { reports: unknown[] }).reports).toHaveLength(3)
  })
})

describe('robots.txt', () => {
  it('follows the * group', () => {
    const r = 'User-agent: Googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /private/\nAllow: /'
    expect(robotsDisallows(r, '/private/x')).toBe(true)
    expect(robotsDisallows(r, '/docs/x')).toBe(false)
  })
})

describe('setup preflight (the shared site bot check)', () => {
  const url = 'https://techieshelp.com'
  const yes = { permission: true }
  const bot = { canAccessAdmin: false, collections: {
    guides: { read: yes, update: yes, create: { permission: false }, delete: { permission: false } },
    'improvement-tasks': { read: yes, create: yes, update: yes, delete: { permission: false } },
    'hall-of-fame': { read: yes, update: yes, create: { permission: false }, delete: { permission: false } },
    articles: { read: yes, update: { permission: false } },
    users: { create: { permission: false }, update: { permission: false } },
  } }
  it('passes only for the site bot (exactly the permissions the jobs need, no admin panel)', () => {
    expect(setupProblem({ url, key: 'k', status: 200, body: bot })).toBeNull()
  })
  it('names the missing secret', () => {
    expect(setupProblem({ url, key: '' })?.title).toMatch(/PAYLOAD_SITE_BOT_KEY secret is missing/)
  })
  it('lists what the key can’t do', () => {
    const p = setupProblem({ url, key: 'k', status: 200, body: { collections: { guides: { read: yes } } } })
    expect(p?.title).toMatch(/can’t do everything.*update guides/)
    expect(p?.title).toMatch(/hall-of-fame/)
  })
  it('refuses a key that can do too much', () => {
    const p = setupProblem({ url, key: 'k', status: 200, body: { ...bot, collections: { ...bot.collections, articles: { read: yes, update: yes } } } })
    expect(p?.title).toMatch(/more than the site bot should.*update articles/)
  })
  it('refuses a person’s key', () => {
    expect(setupProblem({ url, key: 'k', status: 200, body: { ...bot, canAccessAdmin: true } })?.title).toMatch(/admin-panel user/)
  })
  it('explains transport failures', () => {
    expect(setupProblem({ url, key: 'k', status: 401 })?.title).toMatch(/refused/)
    expect(setupProblem({ url, key: 'k', status: 502 })?.title).toMatch(/HTTP 502/)
    expect(setupProblem({ url, key: 'k', error: 'fetch failed' })?.title).toMatch(/Couldn’t reach/)
  })
})

describe('weekTitle', () => {
  it('names the Monday of the week (UTC)', () => {
    expect(weekTitle(new Date('2026-12-17T09:00:00Z'))).toBe('Site freshness: week of 2026-12-14')
    expect(weekTitle(new Date('2026-12-14T00:05:00Z'))).toBe('Site freshness: week of 2026-12-14')
    expect(weekTitle(new Date('2026-12-13T23:59:00Z'))).toBe('Site freshness: week of 2026-12-07')
  })
})
