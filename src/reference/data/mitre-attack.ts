import type { FrameworkNode, FrameworkRef, RefLinks } from '../engine/types'
import { ATTACK_TACTICS, ATTACK_TECHNIQUES, ATTACK_VERSION, type AttackTechnique } from './mitre-attack.generated'
import { TECHNIQUE_SUMMARIES } from './mitre-attack.summaries'

/**
 * Reference R5: MITRE ATT&CK Enterprise (claude/build-handoff-reference-guides.md §R5). Written by build chat 2.
 * IDs, names and placement come from MITRE's STIX data (mitre-attack.generated.ts, v20.1); every summary is ours
 * (mitre-attack.summaries.ts). MITRE's descriptions are not reproduced: each tactic, technique and sub-technique
 * links its page on attack.mitre.org. v20 has 15 Enterprise tactics: Defense Evasion became Stealth and
 * Defense Impairment (the handoff, written against v18, says 14). Checked 16 Dec 2026.
 *
 * A technique used in several tactics appears under each; its sub-techniques are listed once, under the first
 * tactic in matrix order, so anchors stay unique (t1078 is the main entry, t1078-in-persistence a cross-reference).
 */

const CHECKED = '2026-12-16'
const SITE = 'https://attack.mitre.org'

const SOURCES = {
  attack: { title: `MITRE ATT&CK Enterprise Matrix, v${ATTACK_VERSION} (The MITRE Corporation)`, url: `${SITE}/matrices/enterprise/` },
  stix: { title: `ATT&CK STIX data, enterprise-attack-${ATTACK_VERSION}.json (MITRE, GitHub)`, url: 'https://github.com/mitre-attack/attack-stix-data' },
  terms: { title: 'ATT&CK terms of use (MITRE)', url: `${SITE}/resources/legal-and-branding/terms-of-use/` },
}

const TACTIC_SUMMARIES: Record<string, string> = {
  TA0043: 'Finding out about the target before attacking: people, networks, systems and weak points.',
  TA0042: 'Setting up what the attack needs: infrastructure, accounts, tools and access.',
  TA0001: 'Getting a first foothold in the network or tenant.',
  TA0002: 'Getting malicious code or commands to run.',
  TA0003: 'Keeping access through restarts, password changes and clean-ups.',
  TA0004: 'Getting higher permissions, such as admin, root or SYSTEM.',
  TA0005: 'Staying hidden: disguising activity so defenders and tools don’t notice it.',
  TA0112: 'Weakening or switching off defences such as security tools, firewalls and logging.',
  TA0006: 'Stealing usernames, passwords, tokens, tickets and keys.',
  TA0007: 'Learning about the environment from the inside to decide what to do next.',
  TA0008: 'Moving from the first machine to others in the environment.',
  TA0009: 'Gathering the data they’re after.',
  TA0011: 'Talking to compromised systems to control them, usually disguised as normal traffic.',
  TA0010: 'Getting stolen data out.',
  TA0040: 'Disrupting, destroying or manipulating systems and data, or stealing money.',
}

const DETECT: RefLinks = { tools: ['log-query-translator', 'alert-rule-builder'] }
const TECH_LINKS: Record<string, RefLinks> = {
  T1566: { tools: ['phishing-triage-checklist', 'email-header-analyzer', 'ioc-extractor'], guides: ['defender-office-365-preset-policies'] },
  T1598: { tools: ['phishing-triage-checklist', 'email-header-analyzer'] },
  T1534: { tools: ['phishing-triage-checklist'] },
  T1078: { tools: ['conditional-access-planner', 'password-policy-checker'], guides: ['entra-access-reviews'] },
  T1110: { tools: ['password-policy-checker', 'conditional-access-planner'] },
  T1621: { tools: ['conditional-access-planner'] },
  T1539: { tools: ['conditional-access-planner'] },
  T1557: { tools: ['conditional-access-planner'] },
  T1098: { tools: ['entra-role-finder'], guides: ['entra-access-reviews'] },
  T1136: { tools: ['entra-role-finder', 'jml-access-checklist'] },
  T1528: { tools: ['graph-permission-finder'], guides: ['entra-app-secret-certificate-rotation'] },
  T1671: { tools: ['graph-permission-finder'] },
  T1552: { tools: ['secrets-scanner'] },
  T1190: { tools: ['cvss-calculator'] },
  T1133: { tools: ['conditional-access-planner'] },
  T1059: { ...DETECT, guides: ['defender-antivirus-asr-baseline'] },
  T1204: { guides: ['defender-antivirus-asr-baseline'] },
  T1218: { guides: ['defender-antivirus-asr-baseline'] },
  T1685: { guides: ['defender-endpoint-onboarding-intune'] },
  T1047: DETECT,
  T1053: DETECT,
  T1070: DETECT,
  T1071: { tools: ['ioc-extractor', 'packet-capture-filter-builder'] },
  T1105: { tools: ['ioc-extractor'] },
  T1572: { tools: ['packet-capture-filter-builder'] },
  T1486: { tools: ['incident-response-playbooks', 'backup-retention-calculator'], guides: ['aws-s3-object-lock-immutable-backups'] },
  T1490: { tools: ['backup-retention-calculator'], guides: ['aws-backup-plan-vault-lock'] },
  T1485: { tools: ['incident-response-playbooks'] },
  T1698: { tools: ['prompt-injection-tests'] },
  T1699: { tools: ['prompt-injection-tests'] },
  T1700: { tools: ['prompt-injection-tests'] },
}

const anchor = (id: string) => id.toLowerCase().replace('.', '-')
const techUrl = (id: string) => `${SITE}/techniques/${id.replace('.', '/')}/`
const tacticOrder = ATTACK_TACTICS.map((t) => t[2])
const primaryTactic = (t: AttackTechnique) => tacticOrder.find((s) => t.tactics.includes(s))!
const tacticName = (short: string) => ATTACK_TACTICS.find((t) => t[2] === short)![1]

function techniqueNode(t: AttackTechnique, tactic: string): FrameworkNode {
  const primary = primaryTactic(t) === tactic
  const others = t.tactics.filter((s) => s !== tactic).map(tacticName)
  const details: { label: string; text: string }[] = []
  if (others.length) details.push({ label: 'Also used for', text: others.join(', ') })
  if (!primary && t.subs.length) details.push({ label: 'Sub-techniques', text: `Listed under ${tacticName(primaryTactic(t))}.` })
  return {
    id: primary ? anchor(t.id) : `${anchor(t.id)}-in-${tactic}`,
    code: t.id,
    name: t.name,
    summary: TECHNIQUE_SUMMARIES[t.id]!,
    ...(details.length ? { details } : {}),
    ownerUrl: techUrl(t.id),
    ...(TECH_LINKS[t.id] ? { links: TECH_LINKS[t.id] } : {}),
    ...(primary && t.subs.length
      ? {
          children: t.subs.map(([id, name]) => ({
            id: anchor(id),
            code: id,
            name,
            summary: `One way of carrying out ${t.name}. MITRE’s page covers how it works, how to detect it and how to mitigate it.`,
            ownerUrl: techUrl(id),
          })),
        }
      : {}),
  }
}

const NODES: FrameworkNode[] = ATTACK_TACTICS.map(([id, name, short]) => ({
  id: short,
  code: id,
  name,
  summary: TACTIC_SUMMARIES[id]!,
  ownerUrl: `${SITE}/tactics/${id}/`,
  children: ATTACK_TECHNIQUES.filter((t) => t.tactics.includes(short)).map((t) => techniqueNode(t, short)),
}))

const techniqueCount = ATTACK_TECHNIQUES.length
const subCount = ATTACK_TECHNIQUES.reduce((n, t) => n + t.subs.length, 0)

export const mitreAttack: FrameworkRef = {
  kind: 'framework',
  id: 'mitre-attack',
  group: 'security',
  title: `MITRE ATT&CK Enterprise (v${ATTACK_VERSION}): every tactic and technique in plain English`,
  shortName: 'MITRE ATT&CK',
  tagline: `All ${ATTACK_TACTICS.length} Enterprise tactics, ${techniqueCount} techniques and ${subCount} sub-techniques, each summarised in a line and linked to MITRE.`,
  description: `MITRE ATT&CK Enterprise v${ATTACK_VERSION} in plain English: ${ATTACK_TACTICS.length} tactics and ${techniqueCount} techniques, one line each, with sub-techniques linked to attack.mitre.org.`,
  inShort: `MITRE ATT&CK is a knowledge base of how real attackers behave, grouped by what they’re trying to achieve (tactics) and how they do it (techniques). This page covers the Enterprise matrix at version ${ATTACK_VERSION}: every tactic and technique in one line of our own, every sub-technique listed, and a link to MITRE’s page for the detail, detections and mitigations.`,
  version: `Enterprise ATT&CK v${ATTACK_VERSION}`,
  updated: CHECKED,
  faqs: [
    {
      question: 'What’s the difference between a tactic, a technique and a sub-technique?',
      answer:
        'A tactic is the attacker’s goal at that stage, such as Initial Access or Exfiltration. A technique is how they achieve it, such as Phishing. A sub-technique is a more specific variant, such as Spearphishing Attachment.',
    },
    {
      question: 'Why are there 15 tactics, not 14?',
      answer:
        'ATT&CK v20 split the old Defense Evasion tactic in two: Stealth (staying hidden) and Defense Impairment (weakening or switching off defences).',
    },
    {
      question: 'Why does a technique appear under more than one tactic?',
      answer:
        'Some techniques serve several goals. Valid Accounts, for example, gives initial access, persistence, privilege escalation and stealth. We list it under each, with its sub-techniques under the first.',
    },
    {
      question: 'How do I use ATT&CK in practice?',
      answer:
        'Map your detections and controls to techniques to find gaps, use it to describe incidents consistently, and prioritise the techniques attackers use against organisations like yours. Our log query translator and alert rule builder help turn a technique into a detection.',
    },
    {
      question: 'Is this MITRE’s text?',
      answer: 'No. The IDs and names are MITRE’s; every summary is ours. MITRE’s page for each item has the full description, examples, detections and mitigations.',
    },
  ],
  sources: SOURCES,
  mainSources: ['attack', 'terms'],
  notice:
    '© 2026 The MITRE Corporation. This work is reproduced and distributed with the permission of The MITRE Corporation. ATT&CK IDs and names are MITRE’s, used under its terms of use; the summaries are our own. MITRE ATT&CK is a registered trademark of The MITRE Corporation, which doesn’t endorse this site.',
  termSetName: `MITRE ATT&CK Enterprise v${ATTACK_VERSION} tactics and techniques`,
  published: true,
  related: {
    tools: ['ioc-extractor', 'log-query-translator', 'alert-rule-builder', 'incident-response-playbooks'],
    guides: ['defender-endpoint-onboarding-intune', 'defender-antivirus-asr-baseline'],
  },
  levels: ['Tactic', 'Technique', 'Sub-technique'],
  nodes: NODES,
}
