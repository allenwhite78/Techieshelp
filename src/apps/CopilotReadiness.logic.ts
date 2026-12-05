/** Microsoft 365 Copilot readiness assessment. Pure data and scoring. */

export type Answer = 'yes' | 'partial' | 'no' | 'unknown' | ''
export type Priority = 'blocker' | 'high' | 'medium'
export type Item = { id: string; section: string; q: string; why: string; fix: string; priority: Priority }

export const SECTIONS = ['Licensing & prerequisites', 'Identity & access', 'Oversharing & permissions', 'Data protection', 'Adoption & governance'] as const

export const ITEMS: Item[] = [
  // Licensing & prerequisites
  { id: 'base', section: SECTIONS[0], priority: 'blocker', q: 'Users who will get Copilot have an eligible base licence (for example Microsoft 365 E3/E5, A3/A5, Business Standard or Business Premium, or Office 365 E1/E3/E5).', why: 'The Microsoft 365 Copilot licence is an add-on to a qualifying plan.', fix: 'Check each pilot user’s licences in the Microsoft 365 admin centre and fix any gaps before assigning Copilot.' },
  { id: 'entra', section: SECTIONS[0], priority: 'blocker', q: 'Users have Microsoft Entra ID accounts (cloud or synced), not only on-premises accounts.', why: 'Copilot works with Entra identities and Microsoft Graph.', fix: 'Sync on-premises users with Entra Connect or Cloud Sync.' },
  { id: 'onedrive', section: SECTIONS[0], priority: 'high', q: 'Users have OneDrive, and their working files live in OneDrive or SharePoint rather than local drives or file shares.', why: 'Copilot can only ground answers on content in Microsoft 365, and some features need OneDrive.', fix: 'Roll out OneDrive Known Folder Move and plan file share migrations for active data.' },
  { id: 'apps', section: SECTIONS[0], priority: 'high', q: 'Microsoft 365 Apps are on Current Channel or Monthly Enterprise Channel.', why: 'Copilot in Word, Excel, PowerPoint and Outlook arrives on these channels; Semi-Annual Channel gets it later.', fix: 'Move pilot users to Current or Monthly Enterprise Channel with Cloud Update or Intune.' },
  { id: 'clients', section: SECTIONS[0], priority: 'medium', q: 'Users are on the new Teams and new Outlook (or Outlook on the web).', why: 'Copilot features land first, and sometimes only, in the new clients.', fix: 'Retire classic Teams and plan the move to new Outlook.' },
  { id: 'network', section: SECTIONS[0], priority: 'medium', q: 'Firewalls and proxies allow the Microsoft 365 endpoints, including WebSockets (WSS) used by Copilot.', why: 'Blocked endpoints cause Copilot to fail or hang in the apps.', fix: 'Compare proxy rules with Microsoft’s published Microsoft 365 URL and IP list and allow WebSocket traffic.' },
  // Identity & access
  { id: 'mfa', section: SECTIONS[1], priority: 'blocker', q: 'Everyone is required to use MFA, ideally with Conditional Access and phishing-resistant methods for admins.', why: 'A compromised account with Copilot can find and summarise everything that user can reach, very quickly.', fix: 'Require MFA for all users with Conditional Access before rollout (see the Conditional Access planner).' },
  { id: 'devices', section: SECTIONS[1], priority: 'high', q: 'Access to Microsoft 365 from unmanaged devices is limited or controlled.', why: 'Copilot output can be copied out like any other data.', fix: 'Require compliant devices, or use app protection policies and SharePoint unmanaged-device restrictions.' },
  { id: 'guests', section: SECTIONS[1], priority: 'medium', q: 'Guest access is reviewed regularly and stale guests are removed.', why: 'Content shared with old guests is a sign of wider oversharing, and guests keep access you may have forgotten.', fix: 'Set up access reviews for guests in Teams and groups.' },
  { id: 'admins', section: SECTIONS[1], priority: 'medium', q: 'Admin roles use Privileged Identity Management or separate admin accounts without Copilot licences.', why: 'Admins can often reach far more data than they need day to day.', fix: 'Use PIM for admin roles and keep admin accounts separate.' },
  // Oversharing
  { id: 'everyone', section: SECTIONS[2], priority: 'blocker', q: 'You have checked for sites, libraries and files shared with “Everyone” or “Everyone except external users”.', why: 'Copilot respects permissions, so anything shared with everyone can appear in anyone’s answers. This is the most common Copilot risk.', fix: 'Run the SharePoint Advanced Management data access governance reports and remove broad groups from sensitive sites.' },
  { id: 'links', section: SECTIONS[2], priority: 'high', q: 'The default sharing link is “Specific people” or “Only people in your organisation”, not “Anyone”.', why: 'Organisation-wide links quietly make content findable by everyone who has the link.', fix: 'Set the default link type in the SharePoint admin centre (Set-SPOTenant -DefaultSharingLinkType Direct).' },
  { id: 'sam', section: SECTIONS[2], priority: 'high', q: 'SharePoint Advanced Management is set up, including site access reviews and restricted access control where needed.', why: 'It is included with Microsoft 365 Copilot licences and is the main tool for finding and fixing oversharing.', fix: 'Turn on SharePoint Advanced Management and run the oversharing baseline report.' },
  { id: 'rcd', section: SECTIONS[2], priority: 'medium', q: 'Sensitive sites that can’t be cleaned up yet are hidden from Copilot with Restricted Content Discovery.', why: 'It stops a site’s content appearing in Copilot and organisation-wide search while you fix permissions.', fix: 'Turn on Restricted Content Discovery for HR, finance, legal and board sites until reviewed.' },
  { id: 'owners', section: SECTIONS[2], priority: 'medium', q: 'Every Team, group and site has at least two active owners.', why: 'Ownerless sites can’t be reviewed, and nobody notices when they are overshared.', fix: 'Apply the Entra ownerless group policy and site ownership policies.' },
  { id: 'lifecycle', section: SECTIONS[2], priority: 'medium', q: 'Old, inactive sites and Teams are archived or deleted.', why: 'Out-of-date content gives Copilot wrong answers as well as adding risk.', fix: 'Set a group expiration policy and SharePoint inactive site policies.' },
  // Data protection
  { id: 'labels', section: SECTIONS[3], priority: 'high', q: 'Sensitivity labels are published and used for confidential content.', why: 'Copilot honours labels: encrypted content needs the user to have usage rights, and new content inherits the label of its sources.', fix: 'Publish a simple label set (Public, General, Confidential, Highly Confidential) with default labelling.' },
  { id: 'autolabel', section: SECTIONS[3], priority: 'medium', q: 'Sensitive data is auto-labelled (or at least found) with Purview.', why: 'Users rarely label existing files by hand.', fix: 'Start with auto-labelling simulations for your most sensitive information types.' },
  { id: 'dlp', section: SECTIONS[3], priority: 'medium', q: 'There is a DLP policy for the Microsoft 365 Copilot location that stops it processing your most sensitive labels.', why: 'It keeps Highly Confidential content out of Copilot summaries.', fix: 'Create a Purview DLP policy scoped to Microsoft 365 Copilot and Copilot Chat.' },
  { id: 'audit', section: SECTIONS[3], priority: 'medium', q: 'Auditing is on and you know how to search Copilot interactions.', why: 'You will be asked what Copilot showed someone.', fix: 'Check unified audit is on and test a search for Copilot activity in Purview.' },
  { id: 'retention', section: SECTIONS[3], priority: 'medium', q: 'Retention policies cover Copilot interactions in line with your records policy.', why: 'Prompts and responses are kept, and may be disclosable, unless you set retention.', fix: 'Add a retention policy for Microsoft Copilot experiences.' },
  // Adoption
  { id: 'aup', section: SECTIONS[4], priority: 'high', q: 'There is an AI acceptable use policy users have seen.', why: 'Users need to know they must check Copilot output and what they shouldn’t use it for.', fix: 'Publish a short AI use policy covering accuracy, sensitive data and approved tools.' },
  { id: 'pilot', section: SECTIONS[4], priority: 'medium', q: 'A pilot group with clear scenarios and success measures has been chosen.', why: 'A targeted pilot shows value and finds problems before a wide rollout.', fix: 'Pick 20–50 users across roles, with three to five scenarios each, and measure time saved.' },
  { id: 'training', section: SECTIONS[4], priority: 'medium', q: 'Training and champions are lined up.', why: 'Usage drops quickly without prompting skills and peer support.', fix: 'Run short scenario-based sessions and set up a champions channel.' },
  { id: 'agents', section: SECTIONS[4], priority: 'medium', q: 'You have decided who can build and share Copilot agents, and which web and plugin access is allowed.', why: 'Agents and web grounding change what data Copilot can reach and share.', fix: 'Review Copilot settings, agent access and web search in the Microsoft 365 admin centre.' },
]

const POINTS: Record<Answer, number> = { yes: 1, partial: 0.5, no: 0, unknown: 0, '': 0 }
const WEIGHT: Record<Priority, number> = { blocker: 3, high: 2, medium: 1 }

export type Answers = Record<string, Answer>

export function score(a: Answers, items: Item[] = ITEMS) {
  let got = 0
  let max = 0
  for (const i of items) {
    max += WEIGHT[i.priority]
    got += WEIGHT[i.priority] * POINTS[a[i.id] ?? '']
  }
  return max ? Math.round((got / max) * 100) : 0
}

export const answered = (a: Answers) => ITEMS.filter((i) => a[i.id]).length

export function sectionScores(a: Answers) {
  return SECTIONS.map((s) => ({ section: s, score: score(a, ITEMS.filter((i) => i.section === s)) }))
}

/** Open blockers stop a rollout; everything else is a phase of work. */
export function verdict(a: Answers): { label: string; tone: 'tip' | 'warning' } {
  const blockers = ITEMS.filter((i) => i.priority === 'blocker' && a[i.id] !== 'yes')
  const s = score(a)
  if (answered(a) === 0) return { label: 'Answer the questions to see how ready you are.', tone: 'tip' }
  if (blockers.length) return { label: `Not ready: ${blockers.length} blocker${blockers.length > 1 ? 's' : ''} to fix before any rollout.`, tone: 'warning' }
  if (s >= 80) return { label: 'Ready for a wider rollout. Keep working through the remaining actions.', tone: 'tip' }
  if (s >= 55) return { label: 'Ready for a limited pilot while you work on the remaining actions.', tone: 'tip' }
  return { label: 'Fix the high-priority actions before a pilot.', tone: 'warning' }
}

/** Actions for anything not answered "yes", blockers first. */
export function actions(a: Answers) {
  const order: Priority[] = ['blocker', 'high', 'medium']
  return ITEMS.filter((i) => a[i.id] !== 'yes')
    .sort((x, y) => order.indexOf(x.priority) - order.indexOf(y.priority) || (a[x.id] === 'partial' ? 1 : 0) - (a[y.id] === 'partial' ? 1 : 0))
}

const LABEL: Record<Answer, string> = { yes: 'Yes', partial: 'Partly', no: 'No', unknown: 'Not sure', '': 'Not answered' }
export const PRIORITY_LABEL: Record<Priority, string> = { blocker: 'Blocker', high: 'High', medium: 'Medium' }

export function toMarkdown(a: Answers, org = ''): string {
  const out = [`# Microsoft 365 Copilot readiness${org.trim() ? `: ${org.trim()}` : ''}`, '', `Overall score: **${score(a)}%**. ${verdict(a).label}`, '', '| Area | Score |', '| --- | --- |']
  for (const s of sectionScores(a)) out.push(`| ${s.section} | ${s.score}% |`)
  out.push('', '## Action plan', '')
  const acts = actions(a)
  if (!acts.length) out.push('Nothing outstanding.')
  acts.forEach((i, n) => out.push(`${n + 1}. **[${PRIORITY_LABEL[i.priority]}]** ${i.fix} _(${LABEL[a[i.id] ?? '']}: ${i.q})_`))
  return out.join('\n') + '\n'
}
