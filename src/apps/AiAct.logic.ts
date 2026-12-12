import type { Source } from './kit/sources'
// EU AI Act risk classifier, reflecting Regulation (EU) 2024/1689 as amended by the Digital Omnibus
// on AI (Regulation (EU) 2026/1744, in force 27 July 2026). A structured first assessment, not legal advice.

export const LAST_CHECKED = 'December 2026'

/** Official sources for the figures (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Regulation (EU) 2024/1689, the AI Act (EUR-Lex)', url: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj' },
]

export type Role = 'provider' | 'deployer' | 'importer' | 'distributor'
export const ROLES: { key: Role; label: string; hint: string }[] = [
  { key: 'provider', label: 'Provider', hint: 'You develop it, or have it developed, and put it on the market or into service under your name' },
  { key: 'deployer', label: 'Deployer', hint: 'You use it under your authority in a professional activity' },
  { key: 'importer', label: 'Importer', hint: 'You bring a non-EU provider’s system onto the EU market' },
  { key: 'distributor', label: 'Distributor', hint: 'You make it available in the supply chain, but aren’t the provider or importer' },
]

export const PROHIBITED = [
  { key: 'manipulate', label: 'Uses subliminal, manipulative or deceptive techniques that distort behaviour and cause significant harm' },
  { key: 'exploit', label: 'Exploits vulnerabilities due to age, disability or social or economic situation, causing significant harm' },
  { key: 'social', label: 'Social scoring that leads to unjustified or disproportionate detrimental treatment' },
  { key: 'crime', label: 'Predicts the risk of someone committing a crime based solely on profiling or personality traits' },
  { key: 'scrape', label: 'Builds facial recognition databases by untargeted scraping of images from the internet or CCTV' },
  { key: 'emotion-work', label: 'Infers emotions of people at work or in education (except for medical or safety reasons)' },
  { key: 'biocat', label: 'Biometric categorisation to infer race, political opinions, union membership, religion, sex life or sexual orientation' },
  { key: 'rbi', label: 'Real-time remote biometric identification in public spaces for law enforcement (outside narrow exceptions)' },
  { key: 'ncii', label: 'Generates or manipulates non-consensual intimate imagery or child sexual abuse material (added by the 2026 Omnibus)' },
] as const

export const ANNEX_III = [
  { key: 'biometrics', label: 'Biometrics: remote identification, categorisation by sensitive traits, emotion recognition' },
  { key: 'infra', label: 'Safety component in critical infrastructure (digital infrastructure, road traffic, water, gas, heating, electricity)' },
  { key: 'education', label: 'Education: admissions, assessing learning outcomes, steering learning, detecting cheating in tests' },
  { key: 'employment', label: 'Employment: recruiting, filtering CVs, evaluating candidates, promotion, termination, task allocation, monitoring performance' },
  { key: 'services', label: 'Essential services: public benefits eligibility, credit scoring, life and health insurance pricing, emergency call triage' },
  { key: 'law', label: 'Law enforcement uses (risk assessment, evidence reliability, profiling)' },
  { key: 'migration', label: 'Migration, asylum and border control' },
  { key: 'justice', label: 'Administration of justice, or influencing elections and voting behaviour' },
] as const

export const DEROGATION = [
  { key: 'narrow', label: 'It performs a narrow procedural task' },
  { key: 'improve', label: 'It improves the result of an activity a person has already completed' },
  { key: 'patterns', label: 'It detects decision patterns or deviations, without replacing or influencing a person’s assessment without review' },
  { key: 'prep', label: 'It performs a preparatory task for an assessment' },
] as const

export const TRANSPARENCY = [
  { key: 'chat', label: 'It interacts directly with people (chatbot, voice assistant, agent)' },
  { key: 'synthetic', label: 'It generates synthetic audio, images, video or text' },
  { key: 'emotion', label: 'It recognises emotions or categorises people biometrically (where not prohibited)' },
  { key: 'deepfake', label: 'It produces deepfakes: realistic content of real people, places or events' },
  { key: 'public-text', label: 'It publishes AI-generated text to inform the public on matters of public interest, without human editorial review' },
] as const

export type Answers = {
  role: Role; isAi: boolean; eu: boolean; excluded: 'none' | 'military' | 'research' | 'personal'
  prohibited: string[]; annexI: boolean; annexIII: string[]; derogation: string[]; profiling: boolean
  transparency: string[]; gpai: 'no' | 'gpai' | 'systemic'; name: string; purpose: string
}
export const EMPTY: Answers = { role: 'deployer', isAi: true, eu: true, excluded: 'none', prohibited: [], annexI: false, annexIII: [], derogation: [], profiling: false, transparency: [], gpai: 'no', name: '', purpose: '' }
export const SAMPLE: Answers = { role: 'deployer', isAi: true, eu: true, excluded: 'none', prohibited: [], annexI: false, annexIII: ['employment'], derogation: [], profiling: true, transparency: ['chat'], gpai: 'no', name: 'Contoso candidate screening assistant', purpose: 'Ranks applications for graduate roles and answers candidates’ questions through a chat widget on the careers site.' }

export type Tier = 'out' | 'prohibited' | 'high' | 'limited' | 'minimal'
export type Ob = { text: string; when: string; ref: string }

export function classify(a: Answers) {
  const reasons: string[] = []
  if (!a.isAi) return { tiers: ['out'] as Tier[], reasons: ['Not an AI system as defined in Article 3(1): rule-based software that doesn’t infer its outputs is outside the Act.'], highRoute: '' as '' | 'annexI' | 'annexIII', derogates: false }
  if (!a.eu) return { tiers: ['out'] as Tier[], reasons: ['No EU link: it isn’t placed on the EU market, used in the EU, or producing output used in the EU.'], highRoute: '' as const, derogates: false }
  if (a.excluded !== 'none') return { tiers: ['out'] as Tier[], reasons: [{ military: 'Used exclusively for military, defence or national security purposes (Article 2(3)).', research: 'Developed and used solely for scientific research and development (Article 2(6)).', personal: 'Used by an individual for purely personal, non-professional purposes (Article 2(10)).' }[a.excluded]], highRoute: '' as const, derogates: false }
  const tiers: Tier[] = []
  if (a.prohibited.length) { tiers.push('prohibited'); reasons.push(`Matches a prohibited practice in Article 5: ${PROHIBITED.filter((p) => a.prohibited.includes(p.key)).map((p) => p.label.toLowerCase()).join('; ')}.`) }
  let highRoute: '' | 'annexI' | 'annexIII' = ''
  let derogates = false
  if (a.annexI) { highRoute = 'annexI'; reasons.push('It is a safety component of, or is itself, a product covered by EU product legislation in Annex I that needs third-party conformity assessment (Article 6(1)).') }
  else if (a.annexIII.length) {
    derogates = a.derogation.length > 0 && !a.profiling
    if (derogates) reasons.push(`It falls in an Annex III area but meets the Article 6(3) exception (${DEROGATION.filter((d) => a.derogation.includes(d.key)).map((d) => d.label.toLowerCase()).join('; ')}). Document this assessment before placing it on the market; providers must register it in the EU database.`)
    else {
      highRoute = 'annexIII'
      reasons.push(`It is used in an Annex III area: ${ANNEX_III.filter((x) => a.annexIII.includes(x.key)).map((x) => x.label.split(':')[0]).join(', ')}.${a.profiling && a.derogation.length ? ' It profiles people, so the Article 6(3) exception can’t apply.' : ''}`)
    }
  }
  if (highRoute) tiers.push('high')
  if (a.transparency.length) { tiers.push('limited'); reasons.push(`Transparency duties under Article 50 apply: ${TRANSPARENCY.filter((t) => a.transparency.includes(t.key)).map((t) => t.label.toLowerCase()).join('; ')}.`) }
  if (!tiers.length) { tiers.push('minimal'); reasons.push('No prohibited, high-risk or transparency triggers: minimal risk. Voluntary codes of conduct apply, plus AI literacy.') }
  return { tiers, reasons, highRoute, derogates }
}

/** The intimate-imagery and CSAM ban was added by the 2026 Omnibus and applies from 2 December 2026; the rest of Article 5 since 2 February 2025. */
export function prohibitedSince(keys: string[]): string {
  const ncii = keys.includes('ncii')
  const other = keys.some((k) => k !== 'ncii')
  if (ncii && !other) return 'Since 2 December 2026 (added by the 2026 Omnibus)'
  if (ncii) return 'Since 2 February 2025; the intimate-imagery and child sexual abuse material ban since 2 December 2026'
  return 'Since 2 February 2025'
}

export function obligations(a: Answers): { group: string; items: Ob[] }[] {
  const c = classify(a)
  if (c.tiers.includes('out')) return []
  const out: { group: string; items: Ob[] }[] = []
  out.push({ group: 'Everyone', items: [{ text: 'Take measures to support sufficient AI literacy among staff and others operating AI on your behalf', when: 'Since 2 February 2025 (wording softened by the 2026 Omnibus)', ref: 'Art. 4' }] })
  if (c.tiers.includes('prohibited')) out.push({ group: 'Prohibited practice', items: [{ text: 'Stop: this use is banned in the EU. Fines up to €35 million or 7% of worldwide annual turnover', when: prohibitedSince(a.prohibited), ref: 'Art. 5, 99' }] })
  if (c.tiers.includes('high')) {
    const when = c.highRoute === 'annexI' ? 'From 2 August 2028 (Annex I products, as amended by the Omnibus)' : 'From 2 December 2027 (Annex III, as amended by the Omnibus)'
    if (a.role === 'provider') out.push({ group: 'High-risk: provider', items: [
      { text: 'Risk management system across the life cycle', when, ref: 'Art. 9' },
      { text: 'Data governance: relevant, representative training, validation and test data; bias examination', when, ref: 'Art. 10' },
      { text: 'Technical documentation and automatic logging', when, ref: 'Art. 11, 12' },
      { text: 'Instructions for use and design for effective human oversight', when, ref: 'Art. 13, 14' },
      { text: 'Accuracy, robustness and cybersecurity', when, ref: 'Art. 15' },
      { text: 'Quality management system, conformity assessment, EU declaration and CE marking', when, ref: 'Art. 16–17, 43, 47–48' },
      { text: 'Register in the EU database before placing on the market', when, ref: 'Art. 49' },
      { text: 'Post-market monitoring and serious incident reporting', when, ref: 'Art. 72–73' },
    ] })
    if (a.role === 'deployer') out.push({ group: 'High-risk: deployer', items: [
      { text: 'Use it according to the provider’s instructions, with competent people assigned to human oversight', when, ref: 'Art. 26' },
      { text: 'Make sure input data you control is relevant and representative', when, ref: 'Art. 26(4)' },
      { text: 'Monitor operation, report serious incidents and risks to the provider, and keep logs for at least six months', when, ref: 'Art. 26(5)–(6)' },
      ...(a.annexIII.includes('employment') ? [{ text: 'Tell workers and their representatives before using it in the workplace', when, ref: 'Art. 26(7)' }] : []),
      { text: 'Tell people when a high-risk system makes or assists decisions about them, and explain decisions on request', when, ref: 'Art. 26(11), 86' },
      ...(a.annexIII.includes('services') ? [{ text: 'Carry out a fundamental rights impact assessment (public bodies, and credit scoring or life and health insurance pricing)', when, ref: 'Art. 27' }] : []),
    ] })
    if (a.role === 'importer' || a.role === 'distributor') out.push({ group: `High-risk: ${a.role}`, items: [
      { text: a.role === 'importer' ? 'Check the provider completed conformity assessment, documentation and CE marking, and that an authorised representative exists' : 'Check the CE marking, EU declaration and instructions are present before supplying', when, ref: a.role === 'importer' ? 'Art. 23' : 'Art. 24' },
      { text: 'Don’t supply it if you believe it doesn’t comply, and inform the provider and authorities of risks', when, ref: a.role === 'importer' ? 'Art. 23' : 'Art. 24' },
    ] })
  }
  if (c.tiers.includes('limited')) {
    const items: Ob[] = []
    if (a.transparency.includes('chat')) items.push({ text: 'Design it so people are told they are interacting with an AI, unless obvious', when: 'From 2 August 2026', ref: 'Art. 50(1) (provider)' })
    if (a.transparency.includes('synthetic')) items.push({ text: 'Mark outputs in a machine-readable way as AI-generated or manipulated', when: 'From 2 August 2026; systems already on the market before then by 2 December 2026', ref: 'Art. 50(2) (provider)' })
    if (a.transparency.includes('emotion')) items.push({ text: 'Inform the people exposed to emotion recognition or biometric categorisation', when: 'From 2 August 2026', ref: 'Art. 50(3) (deployer)' })
    if (a.transparency.includes('deepfake')) items.push({ text: 'Disclose that deepfake content has been artificially generated or manipulated', when: 'From 2 August 2026', ref: 'Art. 50(4) (deployer)' })
    if (a.transparency.includes('public-text')) items.push({ text: 'Disclose that text published on matters of public interest was AI-generated, unless a person reviewed and is responsible for it', when: 'From 2 August 2026', ref: 'Art. 50(4) (deployer)' })
    out.push({ group: 'Transparency', items })
  }
  if (a.gpai !== 'no') out.push({ group: a.gpai === 'systemic' ? 'General-purpose AI model with systemic risk' : 'General-purpose AI model provider', items: [
    { text: 'Technical documentation, information for downstream providers, a copyright policy and a public summary of training content', when: 'Since 2 August 2025 (models already on the market: by 2 August 2027)', ref: 'Art. 53' },
    ...(a.gpai === 'systemic' ? [{ text: 'Model evaluation, adversarial testing, serious incident reporting and cybersecurity protection', when: 'Since 2 August 2025', ref: 'Art. 55' }] : []),
  ] })
  return out
}

export const TIER_TEXT: Record<Tier, { label: string; colour: string }> = {
  out: { label: 'Outside the AI Act', colour: 'var(--muted)' },
  prohibited: { label: 'Prohibited', colour: 'var(--rose)' },
  high: { label: 'High-risk', colour: 'var(--amber)' },
  limited: { label: 'Transparency obligations', colour: 'var(--cyan)' },
  minimal: { label: 'Minimal risk', colour: 'var(--lime)' },
}

export function record(a: Answers): string {
  const c = classify(a)
  const L = [`# EU AI Act assessment: ${a.name || 'AI system'}`, '', `**Date:** ${new Date().toISOString().slice(0, 10)}  `, `**Role:** ${ROLES.find((r) => r.key === a.role)!.label}  `, `**Result:** ${c.tiers.map((t) => TIER_TEXT[t].label).join(' + ')}`, '']
  if (a.purpose) L.push('## Intended purpose', '', a.purpose, '')
  L.push('## Reasoning', '', ...c.reasons.map((r) => `- ${r}`), '')
  const obs = obligations(a)
  if (obs.length) { L.push('## Obligations', ''); for (const g of obs) { L.push(`### ${g.group}`, ''); for (const o of g.items) L.push(`- ${o.text} (${o.ref}; ${o.when})`); L.push('') } }
  L.push('## Review', '', 'Reassess if the intended purpose, users, data or your role changes. This is a first assessment based on the answers given, not legal advice.')
  return L.join('\n')
}
