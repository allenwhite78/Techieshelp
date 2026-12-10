import type { Scene } from '../types'

/**
 * No. 185 (handoff part 2 §3.12, no. 176): ITIL problem management: a cluster of incidents, a problem record,
 * root cause analysis, a workaround published as a known error, a change that removes the cause, and closure.
 * Service names and numbers are fictional.
 */
const B = { w: 180, h: 80 }
export const problemManagement: Scene = {
  slug: 'problem-management',
  title: 'Problem management: from incidents to known error',
  summary: 'How repeated incidents become a fix: spotting a cluster, raising a problem record, finding the root cause, publishing a workaround as a known error so the service desk can resolve faster, and a change that removes the cause for good.',
  category: 'itsm-sre',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'i1', kind: 'archimate:business-event', label: 'INC-20411', sublabel: 'VPN drops, Leeds', x: 20, y: 40, w: 170, h: 70 },
    { id: 'i2', kind: 'archimate:business-event', label: 'INC-20437', sublabel: 'VPN drops, York', x: 20, y: 130, w: 170, h: 70 },
    { id: 'i3', kind: 'archimate:business-event', label: 'INC-20452', sublabel: 'VPN drops, Leeds', x: 20, y: 220, w: 170, h: 70 },
    { id: 'i4', kind: 'archimate:business-event', label: 'INC-20498', sublabel: 'VPN drops, Hull', x: 20, y: 310, w: 170, h: 70, hidden: true },
    { id: 'trend', kind: 'archimate:business-process', label: 'Trend analysis', sublabel: 'same symptom, 14 days', x: 260, y: 140, ...B },
    { id: 'prb', kind: 'archimate:business-object', label: 'Problem PRB-0912', sublabel: 'owner: network team', x: 500, y: 140, ...B, hidden: true },
    { id: 'rca', kind: 'archimate:business-process', label: 'Root cause analysis', sublabel: '5 whys · timeline', x: 740, y: 140, ...B, hidden: true },
    { id: 'kedb', kind: 'archimate:business-object', label: 'Known error KE-0233', sublabel: 'cause + workaround', x: 500, y: 330, ...B, hidden: true },
    { id: 'desk', kind: 'archimate:business-role', label: 'Service desk', x: 260, y: 470, ...B, hidden: true },
    { id: 'chg', kind: 'archimate:business-process', label: 'Change CHG-7710', sublabel: 'firmware 9.3 + MTU', x: 740, y: 330, ...B, hidden: true },
    { id: 'close', kind: 'archimate:business-event', label: 'Problem closed', sublabel: 'no repeats in 30 days', x: 980, y: 330, w: 190, h: 80, hidden: true },
  ],
  edges: [
    { id: 'i1-t', from: 'i1', to: 'trend', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[225, 75], [225, 165]] },
    { id: 'i2-t', from: 'i2', to: 'trend', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'i3-t', from: 'i3', to: 'trend', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[225, 255], [225, 195]] },
    { id: 't-p', from: 'trend', to: 'prb', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'p-r', from: 'prb', to: 'rca', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'r-k', from: 'rca', to: 'kedb', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'right', offset: [-50, 0], route: [[780, 300], [700, 300], [700, 370]], text: 'cause found', hidden: true },
    { id: 'k-d', from: 'kedb', to: 'desk', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'right', route: [[590, 510]], text: 'workaround', hidden: true },
    { id: 'i4-d', from: 'i4', to: 'desk', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', route: [[105, 510]], hidden: true },
    { id: 'r-c', from: 'rca', to: 'chg', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'c-x', from: 'chg', to: 'close', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'incidents', title: 'Incidents get fixed, the cause stays',
      caption: 'Three sites report VPN drops in two weeks. Each incident is resolved by reconnecting, which restores service quickly. Incident management did its job; nobody has asked why yet.',
      actions: [{ do: 'badge', target: 'i1', text: 'Resolved', tone: 'ok' }, { do: 'badge', target: 'i2', text: 'Resolved', tone: 'ok', at: 300 }, { do: 'badge', target: 'i3', text: 'Resolved', tone: 'ok', at: 600 }],
    },
    {
      id: 'trend', title: 'Spot the pattern',
      caption: 'Reviewing incident data, or a major incident review, shows the same symptom again and again. Problem management starts when someone asks what is causing them.',
      actions: [{ do: 'packet', edge: 'i1-t' }, { do: 'packet', edge: 'i2-t', at: 200 }, { do: 'packet', edge: 'i3-t', at: 400 }, { do: 'highlight', target: 'trend', colour: 'amber', at: 800 }],
    },
    {
      id: 'problem', title: 'Raise a problem record',
      caption: 'A problem record is opened, linked to all three incidents, with an owner in the network team and a priority based on how much the drops are costing the business.',
      actions: [{ do: 'show', target: ['prb', 't-p'] }, { do: 'packet', edge: 't-p' }],
    },
    {
      id: 'rca', title: 'Find the root cause',
      caption: 'Using a timeline, logs and the 5 whys, the team finds that the drops follow a firewall firmware update: large packets are being fragmented and dropped on one tunnel type.',
      actions: [{ do: 'show', target: ['rca', 'p-r'] }, { do: 'packet', edge: 'p-r' }, { do: 'badge', target: 'rca', text: 'Firmware 9.2 + MTU', tone: 'warn', at: 800 }],
    },
    {
      id: 'known', title: 'Record a known error',
      caption: 'Until it is fixed, the cause and a workaround, lowering the client MTU to 1380, go into the known error database. A problem with a documented cause and workaround is a known error.',
      actions: [{ do: 'show', target: ['kedb', 'r-k'] }, { do: 'packet', edge: 'r-k' }],
    },
    {
      id: 'faster', title: 'The service desk resolves faster',
      caption: 'When Hull reports the same drops, the service desk matches it to the known error and applies the workaround in minutes, linking the new incident to the problem instead of investigating again.',
      actions: [{ do: 'show', target: ['desk', 'i4', 'k-d', 'i4-d'] }, { do: 'packet', edge: 'i4-d' }, { do: 'packet', edge: 'k-d', label: 'MTU 1380', at: 600 }, { do: 'badge', target: 'i4', text: 'Fixed in 9 min', tone: 'ok', at: 1100 }],
    },
    {
      id: 'change', title: 'Remove the cause',
      caption: 'The permanent fix goes through change management: firmware 9.3 and a corrected MTU on the tunnels, tested and scheduled. Once incidents stop recurring, the problem and known error are closed.',
      actions: [{ do: 'show', target: ['chg', 'close', 'r-c', 'c-x'] }, { do: 'packet', edge: 'r-c' }, { do: 'packet', edge: 'c-x', at: 700 }],
    },
  ],
  transcript: 'Problem management as described in ITIL 4 (problem identification, problem control, error control, known errors and workarounds) and its links to incident and change enablement, explained in our own words. Record numbers, sites and the technical cause are fictional.',
  related: { tools: ['root-cause-worksheet', 'kb-article-builder', 'change-risk-assessment'], articles: ['root-cause-analysis-5-whys-fishbone', 'writing-knowledge-base-articles', 'change-risk-assessment-cab'], walkthroughs: ['alert-on-call-postmortem', 'change-advisory-board', 'chaos-engineering-experiment'] },
}
