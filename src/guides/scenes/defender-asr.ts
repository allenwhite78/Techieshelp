import type { Scene } from '../../walkthroughs/types'

/** G2 Defender ASR: Intune policy blocks the standard rules, audits the rest, the report decides what moves to Block. Azure icons + generic nodes. */
export const defenderAsrScene: Scene = {
  slug: 'guide-defender-asr',
  title: 'ASR rules: audit, then block',
  summary: 'Intune sends the ASR policy to the pilot devices. The three standard protection rules block straight away; the others run in Audit and report to the Defender portal. Rules with no legitimate hits move to Block, ring by ring.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 540 },
  nodes: [
    { id: 'policy', kind: 'azure:intune', label: '{{policyName}}', sublabel: 'Endpoint security · ASR', x: 40, y: 200, w: 230, h: 104 },
    { id: 'devices', kind: 'azure:devices', label: '{{pilotGroup}}', sublabel: 'Defender Antivirus active', x: 440, y: 200, w: 230, h: 104 },
    { id: 'block', kind: 'net:firewall', label: 'Standard rules', sublabel: 'Block', x: 440, y: 30, w: 230, h: 104 },
    { id: 'audit', kind: 'net:firewall', label: 'Other rules', sublabel: 'Audit → Block', x: 440, y: 400, w: 230, h: 104 },
    { id: 'report', kind: 'net:server', label: 'ASR report', sublabel: 'Microsoft Defender portal', x: 860, y: 200, w: 230, h: 104, hidden: true },
  ],
  edges: [
    { id: 'push', from: 'policy', to: 'devices', kind: 'net:flow', route: 'straight', text: 'policy' },
    { id: 'events', from: 'devices', to: 'report', kind: 'net:flow', route: 'straight', text: 'detections', hidden: true },
  ],
  steps: [
    { id: 'policy', title: 'One policy, assigned to devices', caption: 'Intune sends {{policyName}} to {{pilotGroup}}. Defender Antivirus must be active for the rules to apply.', actions: [{ do: 'packet', edge: 'push', label: 'ASR' }] },
    { id: 'standard', title: 'Standard rules block now', caption: 'Vulnerable drivers, LSASS credential theft and WMI persistence are blocked from day one.', actions: [{ do: 'badge', target: 'block', text: 'Block', tone: 'ok', sticky: true }] },
    { id: 'audit', title: 'Others audit first', caption: 'Office, script and email rules log what they would block, so you can see the impact.', actions: [{ do: 'badge', target: 'audit', text: 'Audit', tone: 'warn', sticky: true }, { do: 'show', target: ['report', 'events'] }, { do: 'packet', edge: 'events', label: 'would block' }] },
    { id: 'enforce', title: 'Then block, ring by ring', caption: 'Rules with no legitimate hits move to Block, with narrow exclusions where the report justified them.', actions: [{ do: 'badge', target: 'audit', text: 'Block', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['intune-compliance-conditional-access'] },
}
