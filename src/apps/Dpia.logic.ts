/**
 * DPIA screening for UK GDPR: Article 35(3) mandatory cases, the ICO's list of high-risk processing,
 * and the EDPB criteria (two or more usually means a DPIA). Summarised from ICO and EDPB guidance, last checked Dec 2026.
 */

export type Criterion = { id: string; group: 'art35' | 'ico' | 'edpb'; q: string; example: string }

export const CRITERIA: Criterion[] = [
  { id: 'a1', group: 'art35', q: 'Systematic and extensive automated evaluation of people (including profiling) that leads to decisions with legal or similarly significant effects', example: 'Automatic loan or job application rejection' },
  { id: 'a2', group: 'art35', q: 'Large-scale processing of special category data or criminal offence data', example: 'Health records for a whole workforce or patient population' },
  { id: 'a3', group: 'art35', q: 'Large-scale, systematic monitoring of a publicly accessible area', example: 'CCTV or ANPR across a town centre or public site' },
  { id: 'i1', group: 'ico', q: 'Innovative technology (including AI) combined with any EDPB criterion below', example: 'AI-based analysis of customer calls' },
  { id: 'i2', group: 'ico', q: 'Decisions about access to a product, service, opportunity or benefit based on automated decision-making or special category data', example: 'Credit checks, insurance pricing, eligibility screening' },
  { id: 'i3', group: 'ico', q: 'Large-scale profiling of individuals', example: 'Behavioural profiles of all app users' },
  { id: 'i4', group: 'ico', q: 'Biometric data used to identify people', example: 'Fingerprint or facial recognition for access or time-keeping' },
  { id: 'i5', group: 'ico', q: 'Genetic data (other than by a GP or health professional for direct care)', example: 'DNA testing services' },
  { id: 'i6', group: 'ico', q: 'Combining, comparing or matching data from multiple sources', example: 'Matching HR, badge and network logs' },
  { id: 'i7', group: 'ico', q: 'Processing personal data that wasn’t obtained from the person, without giving them a privacy notice (invisible processing)', example: 'Data bought from brokers, web scraping' },
  { id: 'i8', group: 'ico', q: 'Tracking people’s location or behaviour online or offline', example: 'Vehicle telematics, employee location tracking, cross-site tracking' },
  { id: 'i9', group: 'ico', q: 'Using children’s personal data for profiling, marketing or online services offered directly to them', example: 'An app aimed at under-18s' },
  { id: 'i10', group: 'ico', q: 'Processing that could endanger someone’s physical health or safety if there were a breach', example: 'Whistleblower or domestic abuse refuge records' },
  { id: 'e1', group: 'edpb', q: 'Evaluation or scoring, including profiling and predicting', example: 'Performance scoring, fraud risk scores' },
  { id: 'e2', group: 'edpb', q: 'Automated decision-making with legal or similar significant effect', example: 'Automatic account suspension' },
  { id: 'e3', group: 'edpb', q: 'Systematic monitoring', example: 'Employee email or web monitoring' },
  { id: 'e4', group: 'edpb', q: 'Sensitive or highly personal data (special category, criminal, financial, location, private communications)', example: 'HR sickness records, bank details' },
  { id: 'e5', group: 'edpb', q: 'Large scale (many people, lots of data, long duration or wide geographic area)', example: 'All customers nationally' },
  { id: 'e6', group: 'edpb', q: 'Matching or combining data sets in ways people wouldn’t expect', example: 'Linking loyalty card and web browsing data' },
  { id: 'e7', group: 'edpb', q: 'Data about vulnerable people (children, employees, patients, elderly people, asylum seekers)', example: 'Employees count because of the power imbalance' },
  { id: 'e8', group: 'edpb', q: 'Innovative use or new technological or organisational solutions', example: 'Generative AI, IoT, facial recognition' },
  { id: 'e9', group: 'edpb', q: 'Processing that prevents people exercising a right or using a service or contract', example: 'Screening that blocks access to a service' },
]

export type Result = { verdict: 'required' | 'likely' | 'not-required'; reasons: string[] }

export function assess(ticked: string[]): Result {
  const has = (id: string) => ticked.includes(id)
  const art = CRITERIA.filter((c) => c.group === 'art35' && has(c.id))
  const edpb = CRITERIA.filter((c) => c.group === 'edpb' && has(c.id))
  const ico = CRITERIA.filter((c) => c.group === 'ico' && has(c.id) && (c.id !== 'i1' || edpb.length > 0))
  if (art.length) return { verdict: 'required', reasons: art.map((c) => `UK GDPR Article 35(3): ${c.q.toLowerCase()}.`) }
  if (ico.length) return { verdict: 'required', reasons: ico.map((c) => `On the ICO’s list of processing that needs a DPIA: ${c.q.toLowerCase()}.`) }
  if (edpb.length >= 2) return { verdict: 'likely', reasons: [`${edpb.length} EDPB high-risk criteria apply (${edpb.map((c) => c.q.split(/[(,]/)[0].trim().toLowerCase()).join('; ')}). Two or more usually means a DPIA is needed.`] }
  if (edpb.length === 1) return { verdict: 'not-required', reasons: [`Only one EDPB criterion applies (${edpb[0].q.split(/[(,]/)[0].trim().toLowerCase()}). A DPIA isn’t mandatory, but doing one is good practice and you should record this screening.`] }
  return { verdict: 'not-required', reasons: ['None of the high-risk indicators apply. Record this screening, and repeat it if the processing changes.'] }
}

export function record(project: string, owner: string, ticked: string[]): string {
  const r = assess(ticked)
  const date = new Date().toISOString().slice(0, 10)
  const verdict = { required: 'A DPIA is required', likely: 'A DPIA is likely to be required', 'not-required': 'A DPIA is not required' }[r.verdict]
  return [
    `# DPIA screening: ${project || 'Project'}`, '',
    `| | |`, '|---|---|', `| Project | ${project || '—'} |`, `| Screened by | ${owner || '—'} |`, `| Date | ${date} |`, `| Outcome | **${verdict}** |`, '',
    '## Reasons', '', ...r.reasons.map((x) => `- ${x}`), '',
    '## Criteria considered', '',
    ...CRITERIA.map((c) => `- [${ticked.includes(c.id) ? 'x' : ' '}] ${c.q}`), '',
    '## Next steps', '',
    ...(r.verdict === 'not-required'
      ? ['- Keep this record with the project documentation.', '- Update the record of processing activities (ROPA).', '- Re-screen if the purpose, data or technology changes.']
      : ['- Start the DPIA before processing begins, with the DPO involved.', '- Describe the processing, assess necessity and proportionality, identify risks and mitigations.', '- If high risk remains after mitigation, consult the ICO before starting (Article 36).']),
    '', '_Screening based on UK GDPR Article 35, ICO and EDPB guidance. Not legal advice._',
  ].join('\n')
}
