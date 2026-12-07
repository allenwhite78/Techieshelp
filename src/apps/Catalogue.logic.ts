/**
 * Service catalogue entry: a plain-English description of what people can
 * request, who can, what it costs and how long it takes, plus the request form
 * as fields, JSON Schema and a ServiceNow-style variable list.
 */
export type FieldType = 'text' | 'textarea' | 'select' | 'checkbox' | 'date' | 'user' | 'number'
export const FIELD_TYPES: FieldType[] = ['text', 'textarea', 'select', 'checkbox', 'date', 'user', 'number']
export type FormField = { label: string; type: FieldType; required: boolean; options: string; help: string }
export type Approval = 'none' | 'manager' | 'budget' | 'security' | 'owner'
export const APPROVALS: Record<Approval, string> = { none: 'No approval', manager: 'Line manager', budget: 'Budget holder', security: 'Information security', owner: 'Service or data owner' }

export type Entry = {
  name: string; category: string; summary: string; description: string
  who: string; included: string; excluded: string
  approvals: Approval[]; fulfilDays: number; costOneOff: number; costMonthly: number; chargeback: boolean
  supportHours: string; owner: string; fulfiller: string; keywords: string
  fields: FormField[]
}

export const EMPTY: Entry = { name: '', category: '', summary: '', description: '', who: '', included: '', excluded: '', approvals: [], fulfilDays: 3, costOneOff: 0, costMonthly: 0, chargeback: false, supportHours: 'Monday to Friday, 08:00–18:00', owner: '', fulfiller: '', keywords: '', fields: [] }

export const SAMPLE: Entry = {
  name: 'Request a new laptop', category: 'Hardware',
  summary: 'A standard Windows or Mac laptop for a new starter or to replace a broken or old one.',
  description: 'You get a laptop set up with your apps, email and files, ready to use on day one. Choose Standard for most roles or Performance for design, development and data work.',
  who: 'Line managers, for their team members. Staff can request a replacement for their own laptop.',
  included: 'Laptop, charger and sleeve\nSet up with standard apps and your account\nData moved from your old laptop\nOld laptop wiped and recycled',
  excluded: 'Monitors, docks and headsets (request separately)\nPersonal software licences\nMobile phones',
  approvals: ['manager', 'budget'], fulfilDays: 5, costOneOff: 950, costMonthly: 0, chargeback: true,
  supportHours: 'Monday to Friday, 08:00–18:00', owner: 'End User Services Manager', fulfiller: 'Desktop Support', keywords: 'computer, notebook, PC, MacBook, new starter, replacement',
  fields: [
    { label: 'Who is it for?', type: 'user', required: true, options: '', help: 'Start typing a name' },
    { label: 'Reason', type: 'select', required: true, options: 'New starter|Replacement (broken)|Replacement (over 4 years old)', help: '' },
    { label: 'Model', type: 'select', required: true, options: 'Standard Windows|Performance Windows|Standard Mac|Performance Mac', help: 'Performance is for design, development and data roles' },
    { label: 'Needed by', type: 'date', required: true, options: '', help: 'Allow 5 working days' },
    { label: 'Cost centre', type: 'text', required: true, options: '', help: '' },
    { label: 'Anything else we should know?', type: 'textarea', required: false, options: '', help: 'Accessibility needs, extra software' },
  ],
}

export const lines = (s: string) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
const opts = (s: string) => s.split('|').map((x) => x.trim()).filter(Boolean)
export const key = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'field'
const gbp = (n: number) => `£${n.toLocaleString('en-GB', { maximumFractionDigits: 2 })}`

export function costText(e: Entry): string {
  if (!e.costOneOff && !e.costMonthly) return 'No charge'
  const parts = [e.costOneOff ? `${gbp(e.costOneOff)} one-off` : '', e.costMonthly ? `${gbp(e.costMonthly)} a month` : ''].filter(Boolean)
  return `${parts.join(' plus ')}${e.chargeback ? ', charged to your cost centre' : ''}`
}

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }
const KNOWN = /\b(your name|full name|email( address)?|phone( number)?|department|job title|employee (id|number)|manager('s)? name|location|office)\b/i
const JARGON = /\b(provision(ing)?|SLA|OLA|CMDB|CI|SKU|imag(e|ing)|AD group|entitlement|onboard(ing)? workflow|ticket)\b/i

export function checks(e: Entry): Advice[] {
  const out: Advice[] = []
  if (!e.name.trim()) return [{ level: 'info', text: 'Name the service the way people ask for it, starting with a verb: “Request a new laptop”, “Get access to a shared mailbox”.' }]
  if (!/^(request|get|order|report|book|change|add|remove|reset|join|leave|set up|cancel|apply|access)\b/i.test(e.name)) out.push({ level: 'info', text: 'Start the name with what people want to do (“Request…”, “Get access to…”). Portal search and browsing work better with verbs.' })
  if (!e.summary.trim()) out.push({ level: 'warn', text: 'No summary. One sentence of what people get shows on catalogue tiles and search results.' })
  else if (e.summary.length > 160) out.push({ level: 'info', text: `Summary is ${e.summary.length} characters; keep it under 160 so it isn’t cut off on tiles.` })
  const jar = [e.summary, e.description, e.included].join(' ').match(JARGON)
  if (jar) out.push({ level: 'info', text: `“${jar[0]}” is IT language. Describe what the person gets, not how IT delivers it.` })
  if (!e.who.trim()) out.push({ level: 'warn', text: 'Say who can request it. Requests from people who aren’t eligible waste everyone’s time.' })
  if (!lines(e.excluded).length) out.push({ level: 'info', text: 'List what isn’t included. It prevents the most common follow-up questions and disputes.' })
  if (e.approvals.length > 2) out.push({ level: 'warn', text: `${e.approvals.length} approval steps. Each one adds days; combine them or approve by policy (for example, pre-approved for certain roles).` })
  if ((e.costOneOff > 0 || e.costMonthly > 0) && e.chargeback && !e.approvals.includes('budget') && !e.approvals.includes('manager')) out.push({ level: 'warn', text: 'It costs money and is charged back, but nobody with budget approves it.' })
  if (!e.costOneOff && !e.costMonthly && e.approvals.includes('budget')) out.push({ level: 'info', text: 'Budget approval on a free service adds delay for nothing.' })
  const approvalDays = e.approvals.length * 1.5
  if (e.fulfilDays > 0 && e.fulfilDays <= approvalDays) out.push({ level: 'warn', text: `${e.fulfilDays} day${e.fulfilDays === 1 ? '' : 's'} to fulfil with ${e.approvals.length} approval${e.approvals.length === 1 ? '' : 's'}: approvals typically take a day or two each. Say whether the clock starts after approval.` })
  const named = e.fields.filter((f) => f.label.trim())
  const req = named.filter((f) => f.required)
  if (!named.length) out.push({ level: 'info', text: 'No form fields. Add only what the fulfilling team needs to do the work.' })
  if (req.length > 7) out.push({ level: 'warn', text: `${req.length} required fields. Each extra field lowers completion; most requests need 3 to 6.` })
  const known = named.filter((f) => KNOWN.test(f.label))
  if (known.length) out.push({ level: 'warn', text: `Don’t ask for what you already know: ${known.map((f) => `“${f.label}”`).join(', ')}. Pull it from the requester’s profile.` })
  const badSel = named.filter((f) => f.type === 'select' && opts(f.options).length < 2)
  if (badSel.length) out.push({ level: 'warn', text: `${badSel.map((f) => `“${f.label}”`).join(', ')} ${badSel.length === 1 ? 'is a list' : 'are lists'} with fewer than two options. Add options separated by |.` })
  const longSel = named.filter((f) => f.type === 'select' && opts(f.options).length > 15)
  if (longSel.length) out.push({ level: 'info', text: `${longSel[0].label}: ${opts(longSel[0].options).length} options. Long lists suit a lookup or reference field instead.` })
  if (named.some((f) => /password|pin\b|secret/i.test(f.label))) out.push({ level: 'warn', text: 'Never collect passwords or secrets in a request form.' })
  if (!e.owner.trim()) out.push({ level: 'warn', text: 'No service owner. Someone must own the description, cost and targets.' })
  if (!e.fulfiller.trim()) out.push({ level: 'info', text: 'Name the team that fulfils the request so it routes automatically.' })
  if (!lines(e.keywords.replace(/,/g, '\n')).length) out.push({ level: 'info', text: 'Add keywords: synonyms and product names people search with (“PC”, “MacBook”, “notebook”).' })
  if (!out.some((x) => x.level === 'warn')) out.unshift({ level: 'ok', text: `Clear entry with ${named.length} form field${named.length === 1 ? '' : 's'} (${req.length} required).` })
  return out
}

// ---------- Outputs ----------

export function markdown(e: Entry): string {
  const L = [`# ${e.name || 'Untitled service'}`, '']
  if (e.summary) L.push(`_${e.summary}_`, '')
  if (e.description) L.push(e.description, '')
  const list = (h: string, s: string) => { if (lines(s).length) L.push(`## ${h}`, '', ...lines(s).map((x) => `- ${x}`), '') }
  if (e.who) L.push('## Who can ask', '', e.who, '')
  list('What you get', e.included)
  list('Not included', e.excluded)
  L.push('## How long it takes', '', `${e.fulfilDays} working day${e.fulfilDays === 1 ? '' : 's'}${e.approvals.length ? ' after approval' : ''}.`, '')
  L.push('## Approval', '', e.approvals.length ? e.approvals.map((a) => APPROVALS[a]).join(', then ') : 'None needed.', '')
  L.push('## Cost', '', `${costText(e)}.`, '')
  L.push('## Support', '', `${e.supportHours || 'Service desk hours'}.`, '')
  const named = e.fields.filter((f) => f.label.trim())
  if (named.length) L.push('## What we’ll ask you', '', ...named.map((f) => `- ${f.label}${f.required ? '' : ' (optional)'}${f.type === 'select' ? `: ${opts(f.options).join(', ')}` : ''}`), '')
  L.push('---', '', `Category: ${e.category || '—'} · Owner: ${e.owner || '—'} · Fulfilled by: ${e.fulfiller || '—'}  `, `Keywords: ${e.keywords || '—'}`, '')
  return L.join('\n')
}

export function jsonSchema(e: Entry): string {
  const props: Record<string, unknown> = {}
  const required: string[] = []
  for (const f of e.fields.filter((x) => x.label.trim())) {
    const k = key(f.label)
    const base: Record<string, unknown> = { title: f.label, ...(f.help ? { description: f.help } : {}) }
    switch (f.type) {
      case 'select': props[k] = { ...base, type: 'string', enum: opts(f.options) }; break
      case 'checkbox': props[k] = { ...base, type: 'boolean' }; break
      case 'date': props[k] = { ...base, type: 'string', format: 'date' }; break
      case 'number': props[k] = { ...base, type: 'number' }; break
      case 'user': props[k] = { ...base, type: 'string', format: 'email', 'x-lookup': 'directory-user' }; break
      case 'textarea': props[k] = { ...base, type: 'string', maxLength: 4000 }; break
      default: props[k] = { ...base, type: 'string', maxLength: 255 }
    }
    if (f.required) required.push(k)
  }
  return JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', title: e.name || 'Request', description: e.summary, type: 'object', properties: props, required, additionalProperties: false }, null, 2) + '\n'
}

const SN_TYPE: Record<FieldType, string> = { text: 'Single Line Text', textarea: 'Multi Line Text', select: 'Select Box', checkbox: 'CheckBox', date: 'Date', user: 'Reference (sys_user)', number: 'Single Line Text (numeric validation)' }

/** A variable list to recreate the form in ServiceNow (or any portal with similar field types). */
export function serviceNow(e: Entry): string {
  const L = [`Catalog item: ${e.name || 'Request'}`, `Short description: ${e.summary}`, `Category: ${e.category}`, `Fulfilment group: ${e.fulfiller}`, `Approvals: ${e.approvals.map((a) => APPROVALS[a]).join(' → ') || 'none'}`, `Delivery time: ${e.fulfilDays} days`, '', 'Order | Variable name | Question | Type | Mandatory | Choices | Help text']
  e.fields.filter((f) => f.label.trim()).forEach((f, i) => L.push([(i + 1) * 100, key(f.label), f.label, SN_TYPE[f.type], f.required ? 'Yes' : 'No', f.type === 'select' ? opts(f.options).join('; ') : '', f.help].join(' | ')))
  L.push('', 'Requested for and contact details come from the requester’s profile: use the built-in Requested for variable rather than asking.')
  return L.join('\n') + '\n'
}
