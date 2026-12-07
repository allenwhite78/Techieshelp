// Incident communications: one set of facts → consistent updates for each audience and stage,
// with an update cadence by severity and checks for jargon, blame, speculation and missing commitments.

export type Stage = 'investigating' | 'identified' | 'monitoring' | 'resolved'
export type Audience = 'status' | 'email' | 'internal' | 'exec' | 'desk' | 'sms'
export const STAGES: { key: Stage; label: string }[] = [
  { key: 'investigating', label: 'Investigating' }, { key: 'identified', label: 'Identified' }, { key: 'monitoring', label: 'Monitoring a fix' }, { key: 'resolved', label: 'Resolved' },
]
export const AUDIENCES: { key: Audience; label: string; customer: boolean }[] = [
  { key: 'status', label: 'Status page', customer: true }, { key: 'email', label: 'Customer email', customer: true }, { key: 'sms', label: 'SMS / push', customer: true },
  { key: 'desk', label: 'Service desk script', customer: true }, { key: 'internal', label: 'Internal (Teams / Slack)', customer: false }, { key: 'exec', label: 'Executive update', customer: false },
]
export const CADENCE: Record<string, { mins: number; label: string; who: string }> = {
  SEV1: { mins: 30, label: 'every 30 minutes', who: 'Customers, all staff, executives' },
  SEV2: { mins: 60, label: 'every hour', who: 'Affected customers, IT, service owners, executive sponsor' },
  SEV3: { mins: 240, label: 'every 4 hours, or at each change', who: 'Affected users, service desk' },
  SEV4: { mins: 0, label: 'when resolved', who: 'Ticket updates only' },
}

export type Spec = {
  service: string; org: string; severity: keyof typeof CADENCE; stage: Stage; ref: string
  started: string; resolvedAt: string; impact: string; affected: string; workaround: string; cause: string; fix: string; eta: string
  nextMins: number; statusUrl: string; contact: string; owner: string; business: string; decisions: string; tz: string
}
export const EMPTY: Spec = { service: '', org: '', severity: 'SEV2', stage: 'investigating', ref: '', started: '', resolvedAt: '', impact: '', affected: '', workaround: '', cause: '', fix: '', eta: '', nextMins: 60, statusUrl: '', contact: '', owner: '', business: '', decisions: '', tz: 'UK time' }
export const SAMPLE: Spec = {
  service: 'online checkout', org: 'Contoso', severity: 'SEV1', stage: 'identified', ref: 'INC-20481',
  started: '2026-11-18T09:00', resolvedAt: '2026-11-18T09:47', impact: 'Some card payments on the website and app fail with an error at the final step', affected: 'About 6 in 10 online card payments; in-store payments are not affected',
  workaround: 'Customers can pay with PayPal or try again in a few minutes. Store tills are working normally.', cause: 'An expired security certificate used to connect to our payment provider', fix: 'We are installing a renewed certificate', eta: '10:00',
  nextMins: 30, statusUrl: 'https://status.contoso.example.com', contact: 'help@contoso.example.com', owner: 'Jordan Lee (incident manager)',
  business: 'Estimated £15,000 an hour of delayed online orders; no data exposed', decisions: 'None needed now. If not fixed by 10:30 we will switch the website to the backup payment provider.', tz: 'UK time',
}

const JARGON = /\b(dns|bgp|tls|ssl|5\d\d|4\d\d|latency|db|database|sql|pods?|k8s|kubernetes|node|cluster|deploy(?:ment|ed)?|rollback|rolled back|api|endpoint|load balancer|lb|cdn|cache|packet loss|failover|mtu|vpc|vnet|nsg|ddos|config(?:uration)?|regression|hotfix|p[0-9]|sev[0-9]|root cause|rca|upstream|downstream|503|504|502|500|timeouts?|throttl\w*)\b/gi
const BLAME = /\b(human error|their fault|vendor'?s? fault|supplier failed|(?:an|the) engineer (?:made|caused)|mistake by|blame|incompetent|careless)\b/gi
const SPECULATE = /\b(hopefully|should be fixed|we think|we believe it might|probably|fingers crossed|any minute|shortly)\b/gi

export function nextTime(s: Spec, from = new Date()): string {
  if (!s.nextMins) return ''
  const d = new Date(from.getTime() + s.nextMins * 60000)
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}
const time = (iso: string) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '')
const dateTime = (iso: string) => (iso ? new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '')
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const dur = (a: string, b: string) => {
  if (!a || !b) return ''
  const m = Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000)
  return m < 60 ? `${m} minutes` : `${Math.floor(m / 60)} hour${m >= 120 ? 's' : ''}${m % 60 ? ` ${m % 60} minutes` : ''}`
}
const svc = (s: Spec) => s.service || 'the service'
const end = (t: string) => (t && !/[.!?]$/.test(t.trim()) ? t.trim() + '.' : t.trim())

function headline(s: Spec, stage: Stage): string {
  switch (stage) {
    case 'investigating': return `We’re investigating problems with ${svc(s)}`
    case 'identified': return `We’ve found the cause of the problems with ${svc(s)}`
    case 'monitoring': return `A fix is in place for ${svc(s)} and we’re monitoring it`
    case 'resolved': return `${cap(svc(s))} is working normally again`
  }
}

export function message(s: Spec, a: Audience, stage: Stage = s.stage, now = new Date()): { subject?: string; body: string } {
  const next = nextTime(s, now)
  const nextLine = stage === 'resolved' ? '' : next ? `We’ll update you by ${next} ${s.tz}${s.statusUrl ? ` at ${s.statusUrl}` : ''}.` : ''
  const since = s.started ? ` since ${time(s.started)} ${s.tz}` : ''
  const impact = end(s.impact ? `${cap(s.impact)}${since}` : `Some people may have problems using ${svc(s)}${since}`)
  const aff = s.affected.replace(/^this affects /i, '')
  const affected = aff ? end(`This affects ${/^[A-Z][a-z]/.test(aff) ? aff.charAt(0).toLowerCase() + aff.slice(1) : aff}`) : ''
  const work = s.workaround ? end(s.workaround) : ''
  const cause = s.cause && stage !== 'investigating' ? end(`The cause is ${s.cause.charAt(0).toLowerCase() + s.cause.slice(1)}`) : ''
  const fix = s.fix && (stage === 'identified') ? end(`${cap(s.fix)}${s.eta ? ` and expect it to be fixed by ${s.eta} ${s.tz}, but we’ll confirm this in our next update` : ''}`) : ''
  const sorry = s.severity === 'SEV1' || s.severity === 'SEV2' ? 'We’re sorry for the disruption.' : ''
  const resolvedLine = end(`${cap(svc(s))} has been working normally since ${time(s.resolvedAt) || '[time]'} ${s.tz}${s.started && s.resolvedAt ? `. The problem lasted ${dur(s.started, s.resolvedAt)}` : ''}`)

  switch (a) {
    case 'status': {
      const P = [`**${headline(s, stage)}**`]
      if (stage === 'resolved') P.push([resolvedLine, cause, 'If you still have problems, please try again; you don’t need to do anything else.', sorry].filter(Boolean).join(' '))
      else if (stage === 'monitoring') P.push([`We’ve put a fix in place and ${svc(s)} is recovering. We’re watching closely to make sure it stays stable.`, work, nextLine].filter(Boolean).join(' '))
      else P.push([impact, affected, cause, fix, work, nextLine].filter(Boolean).join(' '))
      return { body: P.join('\n\n') }
    }
    case 'email': {
      const subject = stage === 'resolved' ? `Resolved: problems with ${svc(s)}${s.ref ? ` (${s.ref})` : ''}` : `${stage === 'investigating' ? 'We’re aware of' : 'Update:'} problems with ${svc(s)}${s.ref ? ` (${s.ref})` : ''}`
      const P = ['Hello,']
      if (stage === 'resolved') P.push(resolvedLine, [cause, 'We’re reviewing what happened so we can stop it happening again.'].filter(Boolean).join(' '), sorry || 'Thank you for your patience.')
      else {
        P.push([impact, affected].filter(Boolean).join(' '))
        if (cause || fix) P.push([cause, fix].filter(Boolean).join(' '))
        if (work) P.push(`**What you can do:** ${work}`)
        P.push([sorry, nextLine].filter(Boolean).join(' '))
      }
      if (s.contact) P.push(`If you need help, contact ${s.contact}.`)
      P.push(`${s.org || 'The'} ${s.org ? 'team' : 'service team'}`)
      return { subject, body: P.filter(Boolean).join('\n\n') }
    }
    case 'sms': {
      const base = stage === 'resolved' ? `${s.org ? s.org + ': ' : ''}${cap(svc(s))} is working normally again. Sorry for the disruption.` : `${s.org ? s.org + ': ' : ''}We know ${svc(s)} isn’t working properly and are fixing it.${s.workaround ? ' ' + end(s.workaround.split(/(?<=\.)\s/)[0]) : ''}${s.statusUrl ? ` Updates: ${s.statusUrl}` : ''}`
      return { body: base }
    }
    case 'desk': {
      const P = [`**Script: ${svc(s)} (${s.ref || 'incident'}, ${stage})**`, '', `“Thanks for calling. ${stage === 'resolved' ? `${cap(svc(s))} had a problem earlier but it’s working normally again now.` : `We know about a problem with ${svc(s)} and our teams are working on it.`}${s.workaround && stage !== 'resolved' ? ` In the meantime, ${s.workaround.charAt(0).toLowerCase() + s.workaround.slice(1)}` : ''}${stage !== 'resolved' && next ? ` We expect our next update by ${next}.` : ''}”`, '', '**Log the call** against ' + (s.ref || 'the incident') + ' rather than raising a new ticket.', '**Don’t** give a cause or a fix time beyond what’s on the status page.']
      if (s.affected) P.push(`**Who’s affected:** ${s.affected}`)
      return { body: P.join('\n') }
    }
    case 'internal': {
      const icon = stage === 'resolved' ? '✅' : s.severity === 'SEV1' ? '🔴' : s.severity === 'SEV2' ? '🟠' : '🟡'
      const P = [`${icon} **${s.severity} ${s.ref || ''} – ${svc(s)} – ${STAGES.find((x) => x.key === stage)!.label}**`.replace(/\s+–/g, ' –')]
      P.push(`**Impact:** ${s.impact || '–'}${s.affected ? ` (${s.affected})` : ''}`)
      if (s.started) P.push(`**Started:** ${time(s.started)}${stage === 'resolved' && s.resolvedAt ? ` · **Resolved:** ${time(s.resolvedAt)} (${dur(s.started, s.resolvedAt)})` : ''}`)
      if (s.cause && stage !== 'investigating') P.push(`**Cause:** ${s.cause}`)
      if (s.fix && stage !== 'resolved') P.push(`**Fix:** ${s.fix}${s.eta ? ` (ETA ${s.eta})` : ''}`)
      if (s.workaround && stage !== 'resolved') P.push(`**Workaround:** ${s.workaround}`)
      if (s.owner) P.push(`**Incident manager:** ${s.owner}`)
      P.push(stage === 'resolved' ? '**Next:** postmortem to be scheduled; please add notes to the incident channel.' : `**Next update:** ${next || 'at each change'}. Please keep discussion in the incident channel and don’t contact the responders directly.`)
      return { body: P.join('\n') }
    }
    case 'exec': {
      const subject = `${s.severity} ${stage === 'resolved' ? 'resolved' : 'update'}: ${svc(s)}${s.ref ? ` (${s.ref})` : ''}`
      const P = [`**Status:** ${STAGES.find((x) => x.key === stage)!.label}${stage === 'resolved' && s.started && s.resolvedAt ? `, after ${dur(s.started, s.resolvedAt)}` : s.started ? `, since ${dateTime(s.started)}` : ''}`]
      P.push(`**Customer impact:** ${s.impact || '–'}${s.affected ? `; ${s.affected}` : ''}`)
      if (s.business) P.push(`**Business impact:** ${s.business}`)
      if (s.cause && stage !== 'investigating') P.push(`**Cause:** ${s.cause}`)
      if (stage !== 'resolved') P.push(`**Plan:** ${s.fix || 'Investigating'}${s.eta ? `; expected by ${s.eta}` : ''}`)
      P.push(`**Decisions needed:** ${s.decisions || 'None'}`)
      P.push(stage === 'resolved' ? '**Next:** blameless postmortem with actions within five working days.' : `**Next update:** ${next || '–'}`)
      return { subject, body: P.join('\n') }
    }
  }
}

export type Finding = { level: 'warn' | 'info'; text: string }
export function checks(s: Spec, now = new Date()): Finding[] {
  const out: Finding[] = []
  const customerText = [s.impact, s.affected, s.workaround, s.stage !== 'investigating' ? s.cause : '', s.fix].join(' ')
  const jargon = [...new Set((customerText.match(JARGON) || []).map((x) => x.toLowerCase()))]
  if (jargon.length) out.push({ level: 'warn', text: `Customer messages contain technical terms: ${jargon.join(', ')}. Describe what people see (“payments fail at the last step”) rather than the system.` })
  const blame = customerText.match(BLAME) || []
  if (blame.length) out.push({ level: 'warn', text: `Avoid blame in public updates (“${blame[0]}”). Say what happened, not who did it.` })
  const spec = customerText.match(SPECULATE) || []
  if (spec.length) out.push({ level: 'warn', text: `“${spec[0]}” sounds uncertain or promises too much. Give a time for the next update instead.` })
  if (!s.impact) out.push({ level: 'warn', text: 'Describe the impact in the customer’s terms: what they can’t do.' })
  if (s.stage !== 'resolved' && !s.nextMins) out.push({ level: 'warn', text: 'No next update time. Always commit to when people will hear from you next, even if nothing has changed.' })
  const cad = CADENCE[s.severity]
  if (s.stage !== 'resolved' && cad.mins && s.nextMins > cad.mins) out.push({ level: 'info', text: `For ${s.severity}, update ${cad.label}; you’ve set ${s.nextMins} minutes.` })
  if (s.eta && s.stage === 'investigating') out.push({ level: 'warn', text: 'An ETA while still investigating is usually missed. Share it once the cause is known.' })
  if (s.stage === 'resolved' && !s.resolvedAt) out.push({ level: 'warn', text: 'Add the time it was resolved.' })
  if (!s.workaround && s.stage !== 'resolved') out.push({ level: 'info', text: 'Is there anything customers can do meanwhile? A workaround cuts calls to the service desk.' })
  const sms = message(s, 'sms', s.stage, now).body
  if (sms.length > 160) out.push({ level: 'info', text: `The SMS is ${sms.length} characters, so it will be sent as ${Math.ceil(sms.length / 153)} messages. Shorten the workaround to fit in 160.` })
  if (s.started && new Date(s.started).getTime() > now.getTime() + 60000) out.push({ level: 'info', text: 'The start time is in the future.' })
  return out
}

/** All stages for one audience, in order, for preparing templates in advance. */
export function pack(s: Spec, a: Audience): string {
  return STAGES.map((st) => { const m = message(s, a, st.key); return `## ${st.label}\n\n${m.subject ? `Subject: ${m.subject}\n\n` : ''}${m.body}` }).join('\n\n---\n\n')
}
