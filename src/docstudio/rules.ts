/**
 * Document Studio's built-in rules (handoff §2.2 A). No AI: patterns, checksums and context words only. Every rule
 * has a name, a category, an on-or-off default, a validator where one exists, and a short reason shown in review.
 * Secrets reuse the site's secrets scanner patterns; IP, MAC, phone, postcode and card patterns follow the
 * AI paste redactor's, so there's one set of each.
 */
import { RULES as SECRET_RULES, isPlaceholder } from '../apps/SecretsScanner.logic'
import { IPV4, luhn, TLDS } from '../apps/Redactor.logic'

export type Category = 'contact' | 'uk-ids' | 'finance' | 'dob' | 'it' | 'secrets' | 'other'

export const CATEGORIES: { id: Category; name: string }[] = [
  { id: 'contact', name: 'Contact details' },
  { id: 'uk-ids', name: 'UK identifiers' },
  { id: 'finance', name: 'Finance' },
  { id: 'dob', name: 'Dates of birth' },
  { id: 'it', name: 'IT and network' },
  { id: 'secrets', name: 'Secrets' },
  { id: 'other', name: 'Other' },
]

/** One thing a rule found: where, what, and why. `start`/`end` are offsets in the text the rule ran on. */
export type RuleMatch = { ruleId: string; start: number; end: number; value: string; reason: string }

export type Rule = {
  id: string
  name: string
  category: Category
  defaultOn: boolean
  /** Shown on the rules list and, with the match, in review. */
  reason: string
  /** Where the rule's pattern or check comes from, if it's a published standard. */
  source?: string
  find: (text: string) => RuleMatch[]
}

/* ---------- validators ---------- */

/** NHS number: 10 digits, weights 10 to 2 on the first nine, check digit 11 − (sum mod 11); 11 means 0, 10 is invalid. */
export function nhsValid(digits: string): boolean {
  const d = digits.replace(/\D/g, '')
  if (d.length !== 10 || /^(\d)\1{9}$/.test(d)) return false
  let sum = 0
  for (let i = 0; i < 9; i++) sum += Number(d[i]) * (10 - i)
  const check = 11 - (sum % 11)
  if (check === 10) return false
  return (check === 11 ? 0 : check) === Number(d[9])
}

/** IBAN: move the first four characters to the end, letters to 10–35, and the number mod 97 must be 1 (ISO 13616). */
export function ibanValid(raw: string): boolean {
  const s = raw.replace(/\s/g, '').toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false
  const moved = s.slice(4) + s.slice(0, 4)
  let rem = 0
  for (const ch of moved) {
    const v = ch >= 'A' ? String(ch.charCodeAt(0) - 55) : ch
    for (const c of v) rem = (rem * 10 + Number(c)) % 97
  }
  return rem === 1
}

/** UK VAT number (9 digits): weights 8 to 2 on the first seven plus the last two; valid if the total mod 97 is 0, or is 0 after adding 55. */
export function vatValid(raw: string): boolean {
  const d = raw.replace(/\D/g, '').slice(0, 9)
  if (d.length !== 9) return false
  let sum = 0
  for (let i = 0; i < 7; i++) sum += Number(d[i]) * (8 - i)
  sum += Number(d.slice(7))
  return sum % 97 === 0 || (sum + 55) % 97 === 0
}

/** Card number: Luhn, and a known issuer prefix (Visa, Mastercard, American Express, Discover, Diners, JCB, Maestro, UnionPay). */
export function cardValid(raw: string): boolean {
  const d = raw.replace(/\D/g, '')
  if (!luhn(d)) return false
  return /^4\d{12}(?:\d{3}){0,2}$/.test(d) // Visa
    || /^(?:5[1-5]\d{14}|2(?:2[2-9][1-9]|2[3-9]\d|[3-6]\d\d|7[01]\d|720)\d{12})$/.test(d) // Mastercard
    || /^3[47]\d{13}$/.test(d) // American Express
    || /^6(?:011|5\d\d|4[4-9]\d)\d{12,15}$/.test(d) // Discover
    || /^3(?:0[0-5]|[68]\d)\d{11,16}$/.test(d) // Diners
    || /^35(?:2[89]|[3-8]\d)\d{12,15}$/.test(d) // JCB
    || /^(?:5[06-9]|6\d)\d{10,17}$/.test(d) // Maestro
    || /^62\d{14,17}$/.test(d) // UnionPay
}

/** UK driving licence: surname (5, padded with 9), decade, month (+5 for women), day, year, initials (2), a digit, 2 check characters. */
export function licenceValid(s: string): boolean {
  const m = /^[A-Z9]{5}(\d)(\d{2})(\d{2})(\d)[A-Z9]{2}\d[A-Z0-9]{2}$/.exec(s.toUpperCase())
  if (!m) return false
  const month = Number(m[2]) > 50 ? Number(m[2]) - 50 : Number(m[2])
  const day = Number(m[3])
  return month >= 1 && month <= 12 && day >= 1 && day <= 31 && /[A-Z]/.test(s.slice(0, 5))
}

/** US Social Security number rules: area not 000, 666 or 900–999; group not 00; serial not 0000. */
export function ssnValid(s: string): boolean {
  const m = /^(\d{3})-(\d{2})-(\d{4})$/.exec(s)
  return !!m && m[1] !== '000' && m[1] !== '666' && m[1][0] !== '9' && m[2] !== '00' && m[3] !== '0000'
}

/* ---------- helpers ---------- */

type Spec = { re: RegExp; group?: number; test?: (value: string, m: RegExpExecArray, text: string) => boolean }

/** Run patterns and return each match (or its capture group) with offsets. Uses the `d` flag for exact group positions. */
function matcher(id: string, reason: string, specs: Spec[]): (text: string) => RuleMatch[] {
  const compiled = specs.map((s) => ({ ...s, re: new RegExp(s.re.source, s.re.flags.includes('d') ? s.re.flags : `${s.re.flags}d`) }))
  return (text) => {
    const out: RuleMatch[] = []
    for (const s of compiled) {
      s.re.lastIndex = 0
      let m: RegExpExecArray | null
      let guard = 0
      while ((m = s.re.exec(text)) && guard++ < 20000) {
        if (m[0] === '') { s.re.lastIndex++; continue }
        const g = s.group ?? 0
        const value = m[g]
        const span = m.indices?.[g]
        if (value === undefined || !span) continue
        if (s.test && !s.test(value, m, text)) continue
        out.push({ ruleId: id, start: span[0], end: span[1], value, reason })
      }
    }
    return out
  }
}

/** The text up to `n` characters before a match, for context words. */
const before = (text: string, m: RegExpExecArray, n: number) => text.slice(Math.max(0, m.index - n), m.index)

const MONTHS = 'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?'
const DATE = String.raw`(?:\d{1,2}[/.-]\d{1,2}[/.-](?:\d{4}|\d{2})|\d{4}-\d{2}-\d{2}|\d{1,2}(?:st|nd|rd|th)?\s+(?:${MONTHS})\.?,?\s+\d{4}|(?:${MONTHS})\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4})`

/* ---------- the rules ---------- */

export const RULES: Rule[] = [
  // Contact
  {
    id: 'email', name: 'Email addresses', category: 'contact', defaultOn: true, reason: 'Looks like an email address',
    find: matcher('email', 'Looks like an email address', [{ re: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g }]),
  },
  {
    id: 'uk-phone', name: 'UK phone numbers', category: 'contact', defaultOn: true, reason: 'A UK landline or mobile number (0… or +44…)',
    find: matcher('uk-phone', 'A UK landline or mobile number (0… or +44…)', [{ re: /(?<![\d+])(?:\+44\s?\(?0?\)?\s?|0)(?:\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}|7\d{3}[\s-]?\d{6})(?![\d])/g, test: (v) => { const n = v.replace(/\D/g, '').replace(/^440?/, '0'); return n.length >= 10 && n.length <= 11 } }]),
  },
  {
    id: 'intl-phone', name: 'International phone numbers (E.164)', category: 'contact', defaultOn: true, reason: 'A phone number in international form (+ country code)',
    source: 'ITU-T E.164',
    find: matcher('intl-phone', 'A phone number in international form (+ country code)', [{ re: /(?<![\w+])\+(?!44)[1-9]\d{0,3}[\s.-]?(?:\(?\d{1,4}\)?[\s.-]?){2,5}\d{2,4}(?![\d])/g, test: (v) => { const n = v.replace(/\D/g, ''); return n.length >= 8 && n.length <= 15 } }]),
  },
  {
    id: 'uk-postcode', name: 'UK postcodes', category: 'contact', defaultOn: true, reason: 'A UK postcode',
    find: matcher('uk-postcode', 'A UK postcode', [{ re: /\b(?:GIR ?0AA|(?:[A-PR-UWYZ][A-HK-Y]?\d[A-Z\d]?) ?\d[ABD-HJLNP-UW-Z]{2})\b/g }]),
  },

  // UK identifiers
  {
    id: 'ni-number', name: 'National Insurance numbers', category: 'uk-ids', defaultOn: true, reason: 'A National Insurance number (format and prefix rules)',
    source: 'HMRC National Insurance Manual NIM39110',
    find: matcher('ni-number', 'A National Insurance number (format and prefix rules)', [{ re: /\b(?!BG|GB|KN|NK|NT|TN|ZZ)[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z] ?\d{2} ?\d{2} ?\d{2} ?[A-D]\b/g }]),
  },
  {
    id: 'nhs-number', name: 'NHS numbers', category: 'uk-ids', defaultOn: true, reason: 'A 10-digit number whose check digit is valid for an NHS number',
    source: 'NHS Data Dictionary: NHS Number (Modulus 11)',
    find: matcher('nhs-number', 'A 10-digit number whose check digit is valid for an NHS number', [{ re: /(?<![\d-])\d{3}[ -]?\d{3}[ -]?\d{4}(?![\d-])/g, test: (v) => nhsValid(v) }]),
  },
  {
    id: 'uk-driving-licence', name: 'UK driving licence numbers', category: 'uk-ids', defaultOn: true, reason: 'Matches the UK driving licence number format',
    source: 'DVLA driving licence number format',
    find: matcher('uk-driving-licence', 'Matches the UK driving licence number format', [{ re: /\b[A-Z9]{5}\d{6}[A-Z9]{2}\d[A-Z0-9]{2}\b/g, test: (v) => licenceValid(v) }]),
  },
  {
    id: 'uk-vat', name: 'UK VAT numbers', category: 'uk-ids', defaultOn: true, reason: 'A GB VAT number with a valid check',
    source: 'HMRC VAT registration number check (mod 97 and 9755)',
    find: matcher('uk-vat', 'A GB VAT number with a valid check', [
      { re: /\bGB ?\d{3} ?\d{4} ?\d{2}(?: ?\d{3})?\b/g, test: (v) => vatValid(v.slice(2)) },
      { re: /\bVAT(?: (?:reg(?:istration)?\.? )?(?:no\.?|number))?[\s:#]*(\d{3} ?\d{4} ?\d{2})\b/gi, group: 1, test: (v) => vatValid(v) },
    ]),
  },
  {
    id: 'uk-passport', name: 'UK passport numbers (next to “passport”)', category: 'uk-ids', defaultOn: true, reason: 'Nine digits next to the word “passport”',
    find: matcher('uk-passport', 'Nine digits next to the word “passport”', [{ re: /(?<![\d])\d{9}(?![\d])/g, test: (_v, m, t) => /passport/i.test(before(t, m, 40)) }]),
  },

  // Finance
  {
    id: 'card-number', name: 'Payment card numbers', category: 'finance', defaultOn: true, reason: 'A card number with a valid Luhn check and a known card prefix',
    source: 'ISO/IEC 7812 (Luhn check)',
    find: matcher('card-number', 'A card number with a valid Luhn check and a known card prefix', [{ re: /(?<![\d-])(?:\d[ -]?){12,18}\d(?![\d-])/g, test: (v) => cardValid(v) }]),
  },
  {
    id: 'iban', name: 'IBANs', category: 'finance', defaultOn: true, reason: 'An IBAN whose check digits are valid (mod 97)',
    source: 'ISO 13616',
    find: matcher('iban', 'An IBAN whose check digits are valid (mod 97)', [{ re: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?\b/g, test: (v) => ibanValid(v) }]),
  },
  {
    id: 'swift-bic', name: 'SWIFT/BIC codes', category: 'finance', defaultOn: true, reason: 'A bank identifier code next to “SWIFT” or “BIC”',
    source: 'ISO 9362',
    find: matcher('swift-bic', 'A bank identifier code next to “SWIFT” or “BIC”', [{ re: /\b[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}(?:[A-Z0-9]{3})?\b/g, test: (_v, m, t) => /\b(?:SWIFT|BIC)\b/i.test(before(t, m, 30)) }]),
  },
  {
    id: 'uk-bank-account', name: 'UK sort codes and account numbers', category: 'finance', defaultOn: true, reason: 'A sort code with an account number, or next to “sort code” or “account number”',
    find: matcher('uk-bank-account', 'A sort code with an account number, or next to “sort code” or “account number”', [
      { re: /\b\d{2}[- ]\d{2}[- ]\d{2}[\s,;/]{1,4}(?:(?:a\/?c|acc(?:oun)?t)(?: (?:no\.?|number))?[\s:]*)?\d{8}\b/gi },
      { re: /sort[ -]?code[\s:#]*(\d{2}[- ]?\d{2}[- ]?\d{2})\b/gi, group: 1 },
      { re: /acc(?:oun)?t\.? (?:no\.?|number)[\s:#]*(\d{8})\b/gi, group: 1 },
    ]),
  },

  // Dates of birth
  {
    id: 'date-of-birth', name: 'Dates of birth', category: 'dob', defaultOn: true, reason: 'A date next to “DOB”, “date of birth” or “born”',
    find: matcher('date-of-birth', 'A date next to “DOB”, “date of birth” or “born”', [{ re: new RegExp(String.raw`(?:\bD\.?O\.?B\b|date of birth|\bborn(?: on)?)[\s:.\-]{0,5}(${DATE})`, 'gi'), group: 1 }]),
  },

  // IT and network
  {
    id: 'ipv4', name: 'IPv4 addresses', category: 'it', defaultOn: true, reason: 'An IPv4 address',
    find: matcher('ipv4', 'An IPv4 address', [{ re: new RegExp(String.raw`(?<![\d.])${IPV4}(?![\d]|\.\d)`, 'g'), test: (v) => !/^(?:0\.0\.0\.0|255\.255\.255\.255)$/.test(v) }]),
  },
  {
    id: 'ipv6', name: 'IPv6 addresses', category: 'it', defaultOn: true, reason: 'An IPv6 address',
    find: matcher('ipv6', 'An IPv6 address', [{ re: /(?<![\w:.])(?:[0-9a-fA-F]{1,4}:){1,7}(?::|(?::[0-9a-fA-F]{1,4}){1,7}|[0-9a-fA-F]{1,4})(?![\w:])/g, test: (v) => {
      if (/^[0-9a-f]{2}(?::[0-9a-f]{2}){5}$/i.test(v)) return false // a MAC address
      if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(v)) return false // a time of day
      const groups = v.split(':').filter(Boolean).length
      return v.includes('::') ? groups >= 2 || /[a-f]/i.test(v) : groups >= 8 || (groups >= 3 && /[a-f]/i.test(v))
    } }]),
  },
  {
    id: 'mac', name: 'MAC addresses', category: 'it', defaultOn: true, reason: 'A MAC (hardware) address',
    find: matcher('mac', 'A MAC (hardware) address', [{ re: /\b[0-9A-Fa-f]{2}([:-])[0-9A-Fa-f]{2}(?:\1[0-9A-Fa-f]{2}){4}\b|\b[0-9a-fA-F]{4}\.[0-9a-fA-F]{4}\.[0-9a-fA-F]{4}\b/g }]),
  },
  {
    id: 'credential-url', name: 'URLs with a username or password', category: 'it', defaultOn: true, reason: 'A web address with a username or password in it',
    find: matcher('credential-url', 'A web address with a username or password in it', [{ re: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@'"<>]+(?::[^\s/@'"<>]*)?@[^\s'"<>]+/gi }]),
  },
  {
    id: 'url', name: 'Web addresses (URLs)', category: 'it', defaultOn: false, reason: 'A web address',
    find: matcher('url', 'A web address', [{ re: /\bhttps?:\/\/[^\s<>"'()]+[^\s<>"'().,;:!?]/gi }]),
  },
  {
    id: 'hostname', name: 'Hostnames and FQDNs', category: 'it', defaultOn: false, reason: 'A host or domain name ending in a known suffix',
    find: matcher('hostname', 'A host or domain name ending in a known suffix', [{ re: new RegExp(String.raw`(?<![@\w.-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:${TLDS})\b(?![.-]?\w)`, 'gi'), test: (v) => !/\.(?:json|ya?ml|xml|txt|log|csv|md|ps1|sh|py|js|ts|exe|dll|zip|png|jpe?g|pdf|docx?|xlsx?|html?)$/i.test(v) }]),
  },
  {
    id: 'windows-account', name: 'DOMAIN\\user accounts and UPNs', category: 'it', defaultOn: false, reason: 'A Windows account (DOMAIN\\user) or sign-in name',
    find: matcher('windows-account', 'A Windows account (DOMAIN\\user) or sign-in name', [{ re: /\b[A-Z][A-Z0-9-]{1,14}\\[A-Za-z][A-Za-z0-9._$-]{1,30}\b/g, test: (v) => !/^(?:NT AUTHORITY|AUTHORITY|BUILTIN|HKLM|HKCU|HKCR|HKU|HKEY_[A-Z_]+)\\/i.test(v) && !/\\(?:Users|Windows|System32|Program)/i.test(v) }]),
  },
  {
    id: 'windows-sid', name: 'Windows SIDs', category: 'it', defaultOn: false, reason: 'A Windows security identifier',
    find: matcher('windows-sid', 'A Windows security identifier', [{ re: /\bS-1-5-21(?:-\d+){3,4}\b/g }]),
  },
  {
    id: 'guid', name: 'GUIDs', category: 'it', defaultOn: false, reason: 'A GUID (often a tenant, user or device ID)',
    find: matcher('guid', 'A GUID (often a tenant, user or device ID)', [{ re: /\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g, test: (v) => !/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(v) }]),
  },

  // Secrets: the secrets scanner's own patterns.
  ...SECRET_RULES.map((r): Rule => ({
    id: `secret-${r.id}`, name: r.name, category: 'secrets', defaultOn: true, reason: `${r.name} (secrets scanner pattern)`,
    find: matcher(`secret-${r.id}`, `${r.name} (secrets scanner pattern)`, [{ re: r.id === 'private-key' ? /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----[\s\S]*?-----END (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----/g : r.re, group: r.group, test: (v) => !isPlaceholder(v) }]),
  })),

  // Other (off by default)
  {
    id: 'money', name: 'Money amounts', category: 'other', defaultOn: false, reason: 'An amount of money',
    find: matcher('money', 'An amount of money', [{ re: /(?:[£$€]\s?\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?(?:\s?(?:k|m|bn|million|billion)\b)?|\b\d{1,3}(?:,\d{3})*(?:\.\d{2})?\s?(?:GBP|USD|EUR)\b|\b(?:GBP|USD|EUR)\s?\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/gi }]),
  },
  {
    id: 'us-ssn', name: 'US Social Security numbers', category: 'other', defaultOn: false, reason: 'A US Social Security number (area, group and serial rules)',
    find: matcher('us-ssn', 'A US Social Security number (area, group and serial rules)', [{ re: /(?<![\d-])\d{3}-\d{2}-\d{4}(?![\d-])/g, test: (v) => ssnValid(v) }]),
  },
]

export const RULE_BY_ID = new Map(RULES.map((r) => [r.id, r]))
export const DEFAULT_RULES = RULES.filter((r) => r.defaultOn).map((r) => r.id)

/* ---------- the reader's own patterns ---------- */

export type CustomPattern = { id: string; name: string; pattern: string; flags: 'i' | '' }

/** Check a pattern before saving it: it must compile, and must not match an empty string (which would match everywhere). */
export function checkPattern(pattern: string, flags: 'i' | '' = 'i'): { ok: true; re: RegExp } | { ok: false; reason: string } {
  if (!pattern.trim()) return { ok: false, reason: 'Enter a pattern.' }
  let re: RegExp
  try { re = new RegExp(pattern, `g${flags}`) } catch (e) { return { ok: false, reason: `Not a valid regular expression: ${(e as Error).message}` } }
  if (re.test('')) return { ok: false, reason: 'This pattern matches empty text, so it would match everywhere.' }
  return { ok: true, re }
}

export function customRule(c: CustomPattern): Rule | null {
  const r = checkPattern(c.pattern, c.flags)
  if (!r.ok) return null
  const reason = `Matches your pattern “${c.name}”`
  return { id: `custom-${c.id}`, name: c.name, category: 'other', defaultOn: true, reason, find: matcher(`custom-${c.id}`, reason, [{ re: r.re }]) }
}
