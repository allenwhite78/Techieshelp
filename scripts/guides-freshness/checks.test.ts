import { describe, expect, it } from 'vitest'
import { checkCliCall, checkPsCall, citedTerms, classifyLink, compareFingerprint, fingerprint, isLandingPage, newMajor, normaliseDate, parseCli, parsePowerShell, planTasks, recheckDue, reviewDue, robotsDisallows, setupProblem, stableText, stateOf, weekTitle, worksWithMajor } from './checks'
import { scopeBotUpdate, BotScopeError } from '../../src/guides/botScope'
import { FIXTURE_GUIDE } from '../../src/guides/fixtures'
import { mergeReport, parseReport } from '../../src/guides/report'

const BODY = 'A resource group is a container that holds related resources for an Azure solution. You decide which resources belong in it, based on what makes the most sense for your organisation. '.repeat(3)
const PAGE = ({ date = '12/03/2026', updated = '3 December 2026', setting = 'Set Region to the location where the metadata is stored.', tail = 'Tags help you organise resources.' } = {}) =>
  `<html><head><meta name="ms.date" content="${date}" /><title>x</title></head><body><nav>menu</nav><main><h1>Manage resource groups</h1><p>Last updated on ${updated}</p><p>${setting}</p><p>${BODY}</p><p>${tail}</p></main></body></html>`
const TERMS = ['region', 'resource groups']
const mark = (html: string, at: string, headers: Record<string, string> = {}, terms = TERMS) => fingerprint({ url: 'u', html, headers }, terms, at)!
const OCT = '2026-10-01T00:00:00Z', NOV = '2026-11-10T00:00:00Z', DEC = '2026-12-21T05:30:00Z'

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
  it('opens nothing when only the ETag or Last-Modified changed (21 Dec 2026)', () => {
    const a = mark(PAGE(), NOV, { etag: '"v848S7"', 'last-modified': 'Mon, 14 Dec 2026 10:00:00 GMT' })
    const b = mark(PAGE(), DEC, { etag: '"awMjFS"', 'last-modified': 'Mon, 21 Dec 2026 10:00:00 GMT' })
    expect(compareFingerprint(a, b, OCT).outcome).toBe('same')
  })
  it('opens nothing when only the page’s own date changed', () => {
    expect(compareFingerprint(mark(PAGE(), NOV), mark(PAGE({ date: '12/21/2026', updated: 'December 21, 2026' }), DEC), OCT).outcome).toBe('same')
  })
  it('opens nothing when only counters, build ids or the AWS CLI version changed', () => {
    const page = (stars: string, id: string, cli: string) => PAGE({ tail: `${stars} stars. Built from ${id}. AWS CLI ${cli} Command Reference. 3 days ago` })
    expect(compareFingerprint(mark(page('61.2k', '3f9ac21', '2.32.1'), NOV), mark(page('61.9k', 'b07d44e', '2.33.0'), DEC), OCT).outcome).toBe('same')
  })
  it('keeps dates, versions and limits that are part of the content', () => {
    expect(stableText('<main>Support ends on 14 October 2026. Requires release 1.31. Limit: 100 pulls per 6 hours.</main>')).toBe('support ends on 14 october 2026. requires release 1.31. limit: 100 pulls per 6 hours.')
  })
  it('opens a Low signal when the text changed away from anything the guide cites', () => {
    const r = compareFingerprint(mark(PAGE(), NOV), mark(PAGE({ tail: 'Tags and locks help you organise and protect things.' }), DEC), OCT)
    expect(r).toMatchObject({ outcome: 'changed', severity: 'low', changedOn: '2026-12-21' })
  })
  it('opens a Medium signal when the text next to a cited label changed, with the page’s own date', () => {
    const r = compareFingerprint(mark(PAGE(), NOV), mark(PAGE({ date: '12/18/2026', setting: 'Set Region to the nearest paired location.' }), DEC), OCT)
    expect(r).toMatchObject({ outcome: 'changed', severity: 'medium', changedOn: '2026-12-18' })
  })
  it('doesn’t call it Medium because the guide’s own steps changed', () => {
    const r = compareFingerprint(mark(PAGE(), NOV), mark(PAGE({ tail: 'Something else entirely.' }), DEC, {}, ['tags']), OCT)
    expect(r).toMatchObject({ outcome: 'changed', severity: 'low' })
  })
  it('takes an unchanged ETag as proof that nothing changed', () => {
    const h = { etag: '"same"' }
    expect(compareFingerprint(mark(PAGE(), NOV, h), mark(PAGE({ tail: 'A rotating tip of the day.' }), DEC, h), OCT).outcome).toBe('same')
  })
  it('re-baselines silently on the first run, after "Mark reviewed", and from the old header-based markers', () => {
    const next = mark(PAGE({ tail: 'New words.' }), DEC)
    expect(compareFingerprint(undefined, next, null).outcome).toBe('baseline')
    expect(compareFingerprint(mark(PAGE(), NOV), next, '2026-12-01T00:00:00Z').outcome).toBe('baseline')
    expect(compareFingerprint({ url: 'u', kind: 'etag', value: '"abc"', recordedAt: NOV }, next, OCT).outcome).toBe('baseline')
  })
  it('gives no marker for a page that came back in another language', () => {
    expect(fingerprint({ url: 'u', html: PAGE().replace('<html>', '<html lang="zh-Hans">') })).toBeUndefined()
    expect(fingerprint({ url: 'u', html: PAGE().replace('<html>', '<html class="x" lang="en-GB">') })).toBeDefined()
  })
  it('ignores a long-form "Updated on" stamp', () => {
    expect(stableText('<main>Updated on Wed Dec 16 19:48:42 PST 2026 Focus Home</main>')).toBe('focus home')
  })
  it('gives no marker for a page with no readable text', () => {
    expect(fingerprint({ url: 'u', html: '<main><div id="app"></div>Loading…</main>' })).toBeUndefined()
  })
  it('collects the labels and commands the steps use', () => {
    expect(citedTerms([{ portal: { breadcrumb: [{ item: 'Resource groups' }], settings: [{ setting: 'Region', value: 'x' }] }, cli: { tool: 'az', code: 'az group create --name {{rg}} --location uksouth' }, powershell: 'New-AzResourceGroup -Name x' }]))
      .toEqual(['--location', '--name', 'create', 'new-azresourcegroup', 'region', 'resource groups'])
  })
  it('normalises dates', () => {
    expect(normaliseDate('1/9/2027')).toBe('2027-01-09')
    expect(normaliseDate('2026-12-03T10:00:00Z')).toBe('2026-12-03')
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
  it("doesn't flag an option because DEPRECATED is one of the values it accepts (oci secrets, 21 Dec 2026)", () => {
    const text = 'Usage: oci secrets secret-bundle get [OPTIONS]\n\nOptions:\n  --secret-id TEXT  The OCID. [required]\n  --stage [CURRENT|DEPRECATED|LATEST|PENDING|PREVIOUS]\n  --stage [text] Accepted values are: CURRENT, DEPRECATED, LATEST, PENDING, PREVIOUS\n'
    expect(checkCliCall({ tool: 'oci', words: ['secrets', 'secret-bundle', 'get'], flags: ['--secret-id', '--stage'], line: 1 }, help({ 'secrets secret-bundle get': text }))).toBeNull()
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
  const U = 'https://docs.example.com/a', V = 'https://docs.example.com/b'
  const changed = (step: string, pageUrl: string, severity: 'low' | 'medium' = 'low') => ({ stepKey: step, signal: 'sourceChanged' as const, severity, detail: '', at: '', pageUrl })
  const missing = (step: string) => ({ stepKey: step, signal: 'cliMissing' as const, severity: 'high' as const, detail: '', at: '' })
  const ran = ['sourceChanged', 'brokenLink'] as const

  it('keeps one open task per guide + page, listing its steps, and per step for the rest', () => {
    const plan = planTasks('g', [changed('a', U), changed('b', U, 'medium'), changed('a', V), missing('a'), missing('b')], [{ id: 99, dedupeKey: `guide:g:sourceChanged:${U}`, signal: 'sourceChanged' }], { ran: [...ran] })
    expect(plan.update).toMatchObject([{ id: 99, steps: ['a', 'b'], signal: { severity: 'medium' } }])
    expect(plan.create.map((c) => c.dedupeKey)).toEqual([`guide:g:sourceChanged:${V}`, 'guide:g:a:cliMissing', 'guide:g:b:cliMissing'])
    expect(plan.close).toEqual([])
  })
  it('closes a task when the page reads the same again, but not one it couldn’t check', () => {
    const open = [{ id: 1, dedupeKey: `guide:g:sourceChanged:${U}`, signal: 'sourceChanged' }, { id: 2, dedupeKey: `guide:g:brokenLink:${V}`, signal: 'brokenLink' }]
    expect(planTasks('g', [], open, { ran: [...ran], unchecked: [V] }).close.map((c) => c.id)).toEqual([1])
    expect(planTasks('g', [], open, { ran: [...ran] }).close.map((c) => c.id)).toEqual([1, 2])
  })
  it('closes the older one-per-step tasks', () => {
    expect(planTasks('g', [], [{ id: 5, dedupeKey: 'guide:g:step-one:sourceChanged', signal: 'sourceChanged' }], { ran: [...ran] }).close).toMatchObject([{ id: 5, why: expect.stringMatching(/older check/) }])
  })
  it('leaves review-due tasks, and CLI tasks when a CLI was missing, alone', () => {
    const open = [{ id: 6, dedupeKey: 'guide:g:-:reviewDue', signal: 'reviewDue' }, { id: 7, dedupeKey: 'guide:g:a:cliMissing', signal: 'cliMissing' }]
    expect(planTasks('g', [], open, { ran: [...ran] }).close).toEqual([])
    expect(planTasks('g', [], open, { ran: [...ran, 'cliMissing'] }).close.map((c) => c.id)).toEqual([7])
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
