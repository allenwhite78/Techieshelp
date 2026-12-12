import type { Scene } from '../types'

/**
 * No. 124 (handoff part 2 §3.8): a SIEM → SOAR pipeline. Log sources, ingestion and normalisation, a detection rule,
 * alerts grouped into an incident, enrichment, an automated playbook with an approval step, and tuning. Vendor-
 * neutral; names and addresses are fictional.
 */
export const siemSoarPipeline: Scene = {
  slug: 'siem-soar-pipeline',
  title: 'SIEM to SOAR pipeline',
  summary: 'How security logs become action: sources feeding a SIEM, a detection rule firing, alerts grouped into an incident, enrichment, a SOAR playbook that disables the account with an analyst’s approval, and tuning afterwards.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'idp', kind: 'archimate:application-component', label: 'Sign-in logs', x: 20, y: 60, w: 180, h: 80 },
    { id: 'fw', kind: 'archimate:application-component', label: 'Firewall logs', x: 20, y: 270, w: 180, h: 80 },
    { id: 'edr', kind: 'archimate:application-component', label: 'EDR alerts', x: 20, y: 480, w: 180, h: 80 },
    { id: 'siem', kind: 'archimate:application-component', label: 'SIEM', sublabel: 'collect, normalise, store', x: 300, y: 260, w: 200, h: 100 },
    { id: 'rule', kind: 'archimate:application-function', label: 'Detection rule', sublabel: '20 failures then success, new country', x: 590, y: 60, w: 220, h: 100, hidden: true },
    { id: 'inc', kind: 'archimate:data-object', label: 'Incident', sublabel: 'priya@contoso.com, high', x: 590, y: 270, w: 220, h: 90, hidden: true },
    { id: 'soar', kind: 'archimate:application-process', label: 'SOAR playbook', sublabel: 'enrich, contain, ticket', x: 900, y: 260, w: 260, h: 100, hidden: true },
    { id: 'analyst', kind: 'archimate:business-role', label: 'Analyst approves', x: 900, y: 470, w: 260, h: 90, hidden: true },
  ],
  edges: [
    { id: 'i-s', from: 'idp', to: 'siem', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, -30] },
    { id: 'f-s', from: 'fw', to: 'siem', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e-s', from: 'edr', to: 'siem', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 30] },
    { id: 's-r', from: 'siem', to: 'rule', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 'r-i', from: 'rule', to: 'inc', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'i-p', from: 'inc', to: 'soar', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'p-a', from: 'soar', to: 'analyst', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'approve?', hidden: true },
  ],
  steps: [
    {
      id: 'collect', title: 'Collect logs in one place',
      caption: 'A SIEM (security information and event management) collects logs from identity, network and endpoint sources, turns them into common fields such as user, IP and time, and keeps them searchable.',
      actions: [{ do: 'packet', edge: 'i-s', label: 'sign-ins' }, { do: 'packet', edge: 'f-s', label: 'flows' }, { do: 'packet', edge: 'e-s', label: 'alerts' }],
    },
    {
      id: 'rule', title: 'A detection rule runs',
      caption: 'Rules run over the incoming data on a schedule or as it arrives. This one looks for many failed sign-ins followed by a success from a country the user has never signed in from.',
      actions: [{ do: 'show', target: ['rule', 's-r'] }, { do: 'packet', edge: 's-r', label: 'query', at: 400 }, { do: 'badge', target: 'rule', text: 'Match', tone: 'fail', at: 1200 }],
    },
    {
      id: 'incident', title: 'Alerts become an incident',
      caption: 'The match raises an alert, grouped with related ones, such as an EDR alert on Priya’s laptop, into a single incident with a severity and an owner.',
      actions: [{ do: 'show', target: ['inc', 'r-i'] }, { do: 'packet', edge: 'r-i', label: 'alert', colour: 'amber', at: 300 }],
    },
    {
      id: 'enrich', title: 'Enrich it automatically',
      caption: 'A SOAR (security orchestration, automation and response) playbook starts. It adds context: the IP’s reputation, Priya’s role and manager, and her device’s state, so the analyst doesn’t have to look them up.',
      actions: [{ do: 'show', target: ['soar', 'i-p'] }, { do: 'packet', edge: 'i-p', label: 'trigger', at: 300 }, { do: 'badge', target: 'soar', text: 'IP: known bad', tone: 'fail', at: 1100 }],
    },
    {
      id: 'approve', title: 'A human approves the big step',
      caption: 'Disabling an account interrupts someone’s work, so the playbook asks an analyst to approve it in chat or by email. Lower-impact steps, like opening a ticket, run without asking.',
      actions: [{ do: 'show', target: ['analyst', 'p-a'] }, { do: 'packet', edge: 'p-a', label: 'disable account?', at: 300 }, { do: 'packet', edge: 'p-a', label: 'approved', reverse: true, colour: 'lime', at: 1200 }],
    },
    {
      id: 'act', title: 'Contain in seconds',
      caption: 'The playbook disables the account, revokes sessions, opens a ticket and notifies Priya’s manager. Steps that took an analyst half an hour now happen in seconds, the same way every time.',
      actions: [{ do: 'badge', target: 'inc', text: 'Contained', tone: 'ok' }],
    },
    {
      id: 'tune', title: 'Tune and measure',
      caption: 'Analysts mark the incident true or false positive. Rules that fire on harmless activity are tuned, and time to detect and time to contain are tracked to show whether the pipeline is improving.',
      actions: [{ do: 'highlight', target: ['rule', 'soar'], colour: 'cyan' }],
    },
  ],
  transcript: 'A vendor-neutral SIEM and SOAR workflow: log collection and normalisation, scheduled and near-real-time detection rules, alert grouping into incidents, enrichment, automated playbooks with human approval for high-impact actions, and tuning with metrics such as mean time to detect and contain. Explained in our own words; names are fictional.',
  related: { tools: ['log-query-translator', 'log-sanitizer', 'incident-response-playbooks', 'ioc-extractor'], articles: ['log-query-languages-kql-spl-logql', 'incident-response-first-hour-m365-phishing-ransomware'], walkthroughs: ['edr-detect-contain-remediate', 'incident-lifecycle', 'aitm-phishing-token-theft'] },
}
