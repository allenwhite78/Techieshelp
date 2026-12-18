/**
 * Every built-in rule has positive and negative fixtures, including near-misses (handoff §2.2). All values are
 * fictional or published test values; secrets are assembled at run time so the repo holds nothing that looks real.
 */
import { describe, expect, it } from 'vitest'
import { RULES, RULE_BY_ID, DEFAULT_RULES, cardValid, checkPattern, customRule, ibanValid, licenceValid, nhsValid, ssnValid, vatValid } from './rules'
import { RULES as SECRET_RULES } from '../apps/SecretsScanner.logic'

const values = (id: string, text: string) => RULE_BY_ID.get(id)!.find(text).map((m) => m.value)

/** A deterministic string of `n` characters from `alphabet`, with no runs that look like placeholders. */
function fill(n: number, seed: number, alphabet = 'AbCdEfGhJkMnPqRsTuVwXyZ2345679'): string {
  let s = ''
  let x = seed
  for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) % 2147483648; s += alphabet[x % alphabet.length] }
  return s
}
const UP = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Positive (must be found, exactly this value) and negative (must not be found) text for each non-secret rule. */
const FIXTURES: Record<string, { yes: [string, string][]; no: string[] }> = {
  email: {
    yes: [['Contact jo.smith@contoso.com today', 'jo.smith@contoso.com'], ['<a.b+tag@mail.fabrikam.co.uk>', 'a.b+tag@mail.fabrikam.co.uk']],
    no: ['jo.smith@', '@contoso.com', 'jo.smith@contoso', 'user at contoso dot com'],
  },
  'uk-phone': {
    yes: [['Call 020 7946 0018 now', '020 7946 0018'], ['Mobile: 07700 900123', '07700 900123'], ['Ring +44 7700 900123.', '+44 7700 900123'], ['Tel 01632 960001', '01632 960001']],
    no: ['Order 0123', 'Ref 01234 56', 'Total 1207700900123 items', 'Version 0.7.700'],
  },
  'intl-phone': {
    yes: [['US office +1 202 555 0143', '+1 202 555 0143'], ['Paris: +33 1 70 36 39 50', '+33 1 70 36 39 50']],
    no: ['Score +5', 'Delta +12.5', '+44 20 7946 0018 is UK'],
  },
  'uk-postcode': {
    yes: [['London SW1A 1AA', 'SW1A 1AA'], ['Leeds LS1 4AP.', 'LS1 4AP']],
    no: ['Room SW1A', 'QA1 1AA', 'Code AB12 3CI', 'ISBN 1234 5AA'],
  },
  'ni-number': {
    yes: [['NI: AB 12 34 56 C', 'AB 12 34 56 C'], ['ref JX123456A.', 'JX123456A']],
    no: ['BG 12 34 56 C', 'GB123456A', 'DA123456A', 'AB123456E', 'QQ 12 34 56 C', 'AO123456B'],
  },
  'nhs-number': {
    yes: [['NHS no. 943 476 5919', '943 476 5919'], ['nhs 9434765919', '9434765919']],
    no: ['943 476 5918', '1111111111', 'Order 9434765919123', 'Phone 943-476-5919-2'],
  },
  'uk-driving-licence': {
    yes: [['Licence MORGA657054SM9IJ', 'MORGA657054SM9IJ'], ['licence: SMITH712319JS8AB', 'SMITH712319JS8AB']],
    no: ['MORGA613054SM9IJ', 'MORGA657354SM9IJ', '99999657054SM9IJ', 'MORGA657054SM9I'],
  },
  'uk-vat': {
    yes: [['VAT: GB 980 7806 84', 'GB 980 7806 84'], ['VAT number 562 2359 45', '562 2359 45'], ['GB980780684', 'GB980780684']],
    no: ['GB 123 4567 89', 'VAT number 123 4567 89', 'Invoice 980 7806 84'],
  },
  'uk-passport': {
    yes: [['Passport no: 925076473', '925076473'], ['PASSPORT 107185703', '107185703']],
    no: ['Order 925076473', 'Passport no: 9250764731', 'The passport office called. Ten pages later, after a long wait in the queue and lunch, ref 925076473'],
  },
  'card-number': {
    yes: [['Card 4111 1111 1111 1111 exp 12/29', '4111 1111 1111 1111'], ['MC 5555555555554444', '5555555555554444'], ['Amex 3782-822463-10005', '3782-822463-10005'], ['2-series 2223003122003222', '2223003122003222']],
    no: ['4111 1111 1111 1112', '1200000000000006', 'ID 4111111111111111111111', '4111-1111'],
  },
  iban: {
    yes: [['IBAN GB82 WEST 1234 5698 7654 32', 'GB82 WEST 1234 5698 7654 32'], ['DE89370400440532013000', 'DE89370400440532013000']],
    no: ['GB83 WEST 1234 5698 7654 32', 'DE89370400440532013001', 'GB82 WEST'],
  },
  'swift-bic': {
    yes: [['SWIFT: NWBKGB2L', 'NWBKGB2L'], ['BIC code DEUTDEFF500', 'DEUTDEFF500']],
    no: ['NWBKGB2L', 'Please see CONTRACT section', 'BIC NWBKGB'],
  },
  'uk-bank-account': {
    yes: [['Sort code 12-34-56', '12-34-56'], ['Account number: 31926819', '31926819'], ['Pay 20-00-00 / 55779911', '20-00-00 / 55779911']],
    no: ['Meeting 12-03-24', 'Ref 31926819', 'Sort the 12 items'],
  },
  'date-of-birth': {
    yes: [['DOB: 14/03/1985', '14/03/1985'], ['born on 3 March 1990', '3 March 1990'], ['Date of birth 1979-11-02', '1979-11-02'], ['D.O.B. Jan 5, 1962', 'Jan 5, 1962']],
    no: ['Meeting on 14/03/1985', 'Born in Leeds', 'Reborn 2020-01-01 release', 'Due date 3 March 1990'],
  },
  ipv4: {
    yes: [['Host 192.0.2.10 is up', '192.0.2.10'], ['gw=10.0.0.1,', '10.0.0.1']],
    no: ['999.1.1.1', 'Version 1.2.3', 'v1.2.3.4.5', '0.0.0.0', '255.255.255.255'],
  },
  ipv6: {
    yes: [['Addr 2001:db8::1 ok', '2001:db8::1'], ['fe80::1ff:fe23:4567:890a', 'fe80::1ff:fe23:4567:890a'], ['2001:0db8:0000:0000:0000:ff00:0042:8329', '2001:0db8:0000:0000:0000:ff00:0042:8329']],
    no: ['Meet at 10:30', 'Time 10:30:15', '00:1a:2b:3c:4d:5e', 'std::vector'],
  },
  mac: {
    yes: [['MAC 00:1A:2B:3C:4D:5E', '00:1A:2B:3C:4D:5E'], ['00-1a-2b-3c-4d-5e', '00-1a-2b-3c-4d-5e'], ['Cisco 001a.2b3c.4d5e', '001a.2b3c.4d5e']],
    no: ['00:1A:2B:3C:4D', '00:1A-2B:3C:4D:5E', '0G:1A:2B:3C:4D:5E'],
  },
  'credential-url': {
    yes: [['Use https://admin:Pa55word@contoso.com/x', 'https://admin:Pa55word@contoso.com/x'], ['ftp://jo@files.fabrikam.com', 'ftp://jo@files.fabrikam.com']],
    no: ['https://contoso.com/path', 'https://contoso.com/@user', 'mailto:jo@contoso.com'],
  },
  url: {
    yes: [['See https://contoso.com/a?b=1.', 'https://contoso.com/a?b=1'], ['(http://fabrikam.com)', 'http://fabrikam.com']],
    no: ['contoso.com/a', 'ftp://files.contoso.com', 'https://'],
  },
  hostname: {
    yes: [['Server srv01.contoso.com rebooted', 'srv01.contoso.com'], ['ping mail.fabrikam.co.uk', 'mail.fabrikam.co.uk']],
    no: ['report.pdf', 'jo@contoso.com', 'config.json', 'Version 1.2'],
  },
  'windows-account': {
    yes: [['Run as CONTOSO\\jsmith now', 'CONTOSO\\jsmith'], ['by FABRIKAM-HQ\\svc_backup', 'FABRIKAM-HQ\\svc_backup']],
    no: ['NT AUTHORITY\\SYSTEM', 'BUILTIN\\Administrators', 'C:\\Users\\jo', 'HKLM\\Software', 'D:\\data'],
  },
  'windows-sid': {
    yes: [['SID S-1-5-21-3623811015-3361044348-30300820-1013', 'S-1-5-21-3623811015-3361044348-30300820-1013']],
    no: ['S-1-5-18', 'S-1-5-32-544', 'S-1-5-21-123'],
  },
  guid: {
    yes: [['Tenant 72f988bf-86f1-41af-91ab-2d7cd011db47', '72f988bf-86f1-41af-91ab-2d7cd011db47']],
    no: ['00000000-0000-0000-0000-000000000000', '72f988bf-86f1-41af-91ab-2d7cd011db4', '72f988bf86f141af91ab2d7cd011db47'],
  },
  money: {
    yes: [['Budget £1,250.00 approved', '£1,250.00'], ['Cost $3.5m', '$3.5m'], ['Total 1,200 GBP', '1,200 GBP'], ['EUR 450', 'EUR 450']],
    no: ['1,250 items', 'Room 42', 'GBP rate'],
  },
  'us-ssn': {
    yes: [['SSN 123-45-6789', '123-45-6789']],
    no: ['666-12-3456', '000-12-3456', '912-12-3456', '123-00-6789', '123-45-0000', '1123-45-6789'],
  },
}

/** Secret fixtures: a positive built from parts, and a negative near-miss. */
function secretFixtures(): Record<string, { yes: string; value: string; no: string[] }> {
  const ak = 'AKIA' + fill(16, 3, UP)
  const awsSecret = fill(40, 4, 'AbCdEfGhJkMnPqRsTuVwXyZ2345679/+')
  const azKey = fill(86, 5, 'AbCdEfGhJkMnPqRsTuVwXyZ2345679+/') + '=='
  const sig = fill(43, 6, 'AbCdEfGhJkMnPqRsTuVwXyZ2345679%')
  const client = fill(3, 7) + '8Q~' + fill(32, 8)
  const ghp = 'gh' + 'p_' + fill(36, 9)
  const glpat = 'gl' + 'pat-' + fill(20, 10)
  const slack = 'xo' + 'xb-' + fill(24, 11)
  const slackHook = 'https://hooks.' + 'slack.com/services/T' + fill(8, 12, UP) + '/B' + fill(8, 13, UP) + '/' + fill(24, 14)
  const teams = 'https://contoso.webhook.' + 'office.com/webhookb2/' + fill(12, 15) + '/IncomingWebhook/' + fill(20, 16)
  const google = 'AI' + 'za' + fill(35, 17)
  const stripe = 'sk_' + 'live_' + fill(24, 18)
  const sendgrid = 'SG.' + fill(22, 19) + '.' + fill(43, 20)
  const npm = 'np' + 'm_' + fill(36, 21)
  const openai = 'sk-' + 'proj-' + fill(20, 22) + 'T3Blbk' + 'FJ' + fill(20, 23)
  const anthropic = 'sk-' + 'ant-api03-' + fill(84, 24)
  const jwt = 'ey' + 'J' + fill(16, 25) + '.ey' + 'J' + fill(20, 26) + '.' + fill(24, 27)
  const pem = '-----BEGIN RSA PRIVATE KEY-----\n' + fill(64, 28) + '\n-----END RSA PRIVATE KEY-----'
  return {
    'private-key': { yes: `key:\n${pem}\n`, value: pem, no: ['-----BEGIN PUBLIC KEY-----', '-----BEGIN CERTIFICATE-----'] },
    'aws-access-key': { yes: `id ${ak} here`, value: ak, no: ['AKIA' + 'IOSFODNN7EXAMPLE', 'AKIA' + fill(15, 3, UP)] },
    'aws-secret': { yes: `aws_secret_access_key = ${awsSecret}`, value: awsSecret, no: [`aws_secret_access_key = ${awsSecret.slice(0, 39)}`, `colour = ${awsSecret}`] },
    'azure-storage': { yes: `DefaultEndpointsProtocol=https;AccountName=contoso;AccountKey=${azKey};`, value: azKey, no: [`AccountKey=${azKey.slice(0, 60)}==`] },
    'azure-sas': { yes: `https://contoso.blob.core.windows.net/c?sv=2024&sig=${sig}`, value: sig, no: ['?sig=short', `?signature=${sig}`] },
    'azure-client-secret': { yes: `secret ${client} end`, value: client, no: [`${fill(3, 7)}8Q-${fill(32, 8)}`, `${fill(3, 7)}8Q~${fill(10, 8)}`] },
    'github-token': { yes: `token ${ghp}`, value: ghp, no: ['gh' + 'p_' + fill(20, 9), 'ghx_' + fill(36, 9)] },
    'gitlab-token': { yes: `t=${glpat}`, value: glpat, no: ['gl' + 'pat-' + fill(10, 10)] },
    'slack-token': { yes: `SLACK ${slack}`, value: slack, no: ['xo' + 'xz-' + fill(24, 11), 'xo' + 'xb-short'] },
    'slack-webhook': { yes: `hook ${slackHook}`, value: slackHook, no: ['https://hooks.' + 'slack.com/services/'] },
    'teams-webhook': { yes: `post ${teams}`, value: teams, no: ['https://contoso.webhook.' + 'office.com/'] },
    'google-api-key': { yes: `key=${google}`, value: google, no: ['AI' + 'za' + fill(20, 17)] },
    'stripe-key': { yes: `STRIPE ${stripe}`, value: stripe, no: ['sk_' + 'test_' + fill(24, 18)] },
    'sendgrid-key': { yes: `SG ${sendgrid}`, value: sendgrid, no: ['SG.' + fill(10, 19) + '.' + fill(10, 20)] },
    'npm-token': { yes: `//registry/:_authToken=${npm}`, value: npm, no: ['np' + 'm_' + fill(20, 21)] },
    'openai-key': { yes: `OPENAI ${openai}`, value: openai, no: ['sk-' + fill(40, 22)] },
    'anthropic-key': { yes: `key ${anthropic}`, value: anthropic, no: ['sk-' + 'ant-api03-' + fill(20, 24)] },
    jwt: { yes: `Bearer ${jwt}`, value: jwt, no: ['eyJhbGciOi.notatoken', 'ey' + 'J' + fill(16, 25)] },
    'url-credentials': { yes: 'https://admin:Kx7wPq2m@contoso.com/', value: 'Kx7wPq2m', no: ['https://admin:changeme@contoso.com/', 'https://contoso.com/'] },
    'conn-password': { yes: 'Server=sql01;User Id=app;Password=Kx7wPq2mZ;', value: 'Kx7wPq2mZ', no: ['Password=changeme;', 'Password=${DB_PASSWORD};'] },
    assignment: { yes: 'client_secret: "Kx7wPq2mZr8t"', value: 'Kx7wPq2mZr8t', no: ['client_secret: "<your-secret>"', 'client_secret: "short"'] },
  }
}

describe('Document Studio rules: coverage', () => {
  it('every built-in rule has fixtures', () => {
    const secretIds = Object.keys(secretFixtures()).map((id) => `secret-${id}`)
    const missing = RULES.map((r) => r.id).filter((id) => !(id in FIXTURES) && !secretIds.includes(id))
    expect(missing).toEqual([])
    expect(SECRET_RULES.every((r) => RULE_BY_ID.has(`secret-${r.id}`))).toBe(true)
  })
  it('rule ids are unique and every rule has a reason and category', () => {
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length)
    for (const r of RULES) { expect(r.reason.length).toBeGreaterThan(5); expect(r.name).toBeTruthy() }
  })
  it('defaults follow the handoff: contact, UK IDs, finance, DOB, IP/MAC/credential URLs and secrets on; the rest off', () => {
    const on = new Set(DEFAULT_RULES)
    for (const id of ['email', 'uk-phone', 'intl-phone', 'uk-postcode', 'ni-number', 'nhs-number', 'uk-driving-licence', 'uk-vat', 'uk-passport', 'card-number', 'iban', 'swift-bic', 'uk-bank-account', 'date-of-birth', 'ipv4', 'ipv6', 'mac', 'credential-url', 'secret-jwt']) expect(on.has(id), id).toBe(true)
    for (const id of ['url', 'hostname', 'windows-account', 'windows-sid', 'guid', 'money', 'us-ssn']) expect(on.has(id), id).toBe(false)
  })
})

describe('Document Studio rules: fixtures', () => {
  for (const [id, f] of Object.entries(FIXTURES)) {
    describe(id, () => {
      for (const [text, value] of f.yes) {
        it(`finds ${JSON.stringify(text)}`, () => {
          const found = values(id, text)
          if (value) expect(found).toContain(value)
          else expect(found.length).toBeGreaterThan(0)
        })
      }
      for (const text of f.no) it(`ignores ${JSON.stringify(text)}`, () => expect(values(id, text)).toEqual([]))
    })
  }
  for (const [id, f] of Object.entries(secretFixtures())) {
    describe(`secret-${id}`, () => {
      it('finds the fixture', () => expect(values(`secret-${id}`, f.yes)).toContain(f.value))
      for (const text of f.no) it(`ignores ${JSON.stringify(text.slice(0, 40))}`, () => expect(values(`secret-${id}`, text)).toEqual([]))
    })
  }
  it('postcodes are matched in capitals only, so ordinary words are not caught', () => {
    expect(values('uk-postcode', 'M1 1AE')).toEqual(['M1 1AE'])
    expect(values('uk-postcode', 'm1 1ae')).toEqual([])
  })
  it('reports exact offsets', () => {
    const text = 'Email jo@contoso.com please'
    const [m] = RULE_BY_ID.get('email')!.find(text)
    expect(text.slice(m.start, m.end)).toBe('jo@contoso.com')
    const dob = 'DOB: 14/03/1985'
    const [d] = RULE_BY_ID.get('date-of-birth')!.find(dob)
    expect(dob.slice(d.start, d.end)).toBe('14/03/1985')
  })
})

describe('Document Studio rules: validators', () => {
  it('NHS numbers (mod 11)', () => {
    expect(nhsValid('943 476 5919')).toBe(true)
    expect(nhsValid('9434765918')).toBe(false)
    expect(nhsValid('0000000000')).toBe(false)
  })
  it('IBANs (mod 97)', () => {
    expect(ibanValid('GB82 WEST 1234 5698 7654 32')).toBe(true)
    expect(ibanValid('GB82WEST12345698765433')).toBe(false)
    expect(ibanValid('GB82')).toBe(false)
  })
  it('VAT numbers (mod 97 and 9755)', () => {
    expect(vatValid('980780684')).toBe(true)
    expect(vatValid('562235945')).toBe(true)
    expect(vatValid('123456789')).toBe(false)
  })
  it('cards need Luhn and a known prefix', () => {
    expect(cardValid('4111111111111111')).toBe(true)
    expect(cardValid('4111111111111112')).toBe(false)
    expect(cardValid('1200000000000006')).toBe(false)
  })
  it('driving licences check month and day', () => {
    expect(licenceValid('MORGA657054SM9IJ')).toBe(true)
    expect(licenceValid('MORGA613054SM9IJ')).toBe(false)
    expect(licenceValid('MORGA601004SM9IJ')).toBe(false)
  })
  it('US SSNs follow area, group and serial rules', () => {
    expect(ssnValid('123-45-6789')).toBe(true)
    for (const bad of ['000-45-6789', '666-45-6789', '900-45-6789', '123-00-6789', '123-45-0000']) expect(ssnValid(bad)).toBe(false)
  })
})

describe('Document Studio rules: custom patterns', () => {
  it('rejects invalid and empty-matching patterns', () => {
    expect(checkPattern('').ok).toBe(false)
    expect(checkPattern('(').ok).toBe(false)
    expect(checkPattern('a*').ok).toBe(false)
    expect(checkPattern('EMP-\\d{5}').ok).toBe(true)
  })
  it('a custom rule finds its matches', () => {
    const r = customRule({ id: 'emp', name: 'Employee IDs', pattern: 'EMP-\\d{5}', flags: 'i' })!
    expect(r.find('Staff emp-00412 and EMP-77120').map((m) => m.value)).toEqual(['emp-00412', 'EMP-77120'])
    expect(customRule({ id: 'x', name: 'Bad', pattern: '(', flags: '' })).toBeNull()
  })
})
