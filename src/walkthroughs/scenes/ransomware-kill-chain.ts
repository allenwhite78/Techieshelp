import type { Scene } from '../types'

/**
 * A typical human-operated ransomware intrusion as a chain of stages, with a control under each.
 * Based on common patterns in CISA's #StopRansomware guidance and MITRE ATT&CK: initial access by phishing,
 * exposed remote access or unpatched edge devices; credential theft; lateral movement; data theft for
 * double extortion; deleting backups and shadow copies (T1490 Inhibit System Recovery); then encryption.
 */
const STAGE = { w: 165, h: 90, y: 230 }
const CTRL = { w: 165, h: 100, y: 440 }
const xs = [40, 227, 414, 601, 788, 975]

export const ransomwareKillChain: Scene = {
  slug: 'ransomware-kill-chain',
  title: 'Ransomware kill chain and where each control stops it',
  summary: 'The stages of a human-operated ransomware attack, from first foothold to encryption, and the control that breaks the chain at each one.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'attack', kind: 'archimate:grouping', label: 'Attack stages', x: 25, y: 170, w: 1135, h: 170 },
    { id: 'defence', kind: 'archimate:grouping', label: 'Controls', x: 25, y: 395, w: 1135, h: 175 },
  ],
  nodes: [
    { id: 'attacker', kind: 'archimate:business-actor', label: 'Attacker', x: 240, y: 40, w: 200, h: 70 },
    ...([
      ['s1', 'Initial access'], ['s2', 'Execution + persistence'], ['s3', 'Credential theft + privilege'],
      ['s4', 'Lateral movement'], ['s5', 'Data theft + backup sabotage'], ['s6', 'Encryption + extortion'],
    ] as const).map(([id, label], i) => ({ id, kind: 'archimate:technology-process' as const, label, x: xs[i], y: STAGE.y, w: STAGE.w, h: STAGE.h })),
    ...([
      ['c1', 'MFA everywhere, patch edge devices, filter email'], ['c2', 'EDR, attack surface reduction, app control'], ['c3', 'Tiered admin, LAPS, Credential Guard'],
      ['c4', 'Segmentation, host firewalls, block admin shares'], ['c5', 'Immutable or offline backups, egress alerts'], ['c6', 'Tested restore + incident plan'],
    ] as const).map(([id, label], i) => ({ id, kind: 'archimate:requirement' as const, label, x: xs[i], y: CTRL.y, w: CTRL.w, h: CTRL.h, hidden: true })),
  ],
  edges: [
    { id: 'in', from: 'attacker', to: 's1', kind: 'archimate:triggering', fromSide: 'left', toSide: 'top', offset: [0, 40], route: [[162.5, 75]] },
    ...[1, 2, 3, 4, 5].map((i) => ({ id: `t${i}`, from: `s${i}`, to: `s${i + 1}`, kind: 'archimate:triggering' as const, fromSide: 'right' as const, toSide: 'left' as const, route: 'straight' as const, hidden: true })),
    ...[1, 2, 3, 4, 5, 6].map((i) => ({ id: `b${i}`, from: `c${i}`, to: `s${i}`, kind: 'archimate:influence' as const, fromSide: 'top' as const, toSide: 'bottom' as const, offset: 40, route: 'straight' as const, hidden: true })),
  ],
  steps: [
    {
      id: 'overview', title: 'Ransomware is a chain, not a moment',
      caption: 'Encryption is the last step of an intrusion that often runs for days. A human operator has to get in, stay in, gain admin rights, spread, steal data and kill backups first. Each stage is a chance to stop them.',
      actions: [{ do: 'highlight', target: 'attacker', colour: 'rose' }, { do: 'highlight', target: 's1', colour: 'rose', at: 500 }],
    },
    {
      id: 'initial', title: '1. Initial access',
      caption: 'Common ways in: a phishing email, a stolen password for remote access without MFA, or an unpatched VPN or firewall. MFA on all remote access, fast patching of internet-facing devices and email filtering close most doors.',
      actions: [{ do: 'packet', edge: 'in', label: 'phish', colour: 'rose' }, { do: 'show', target: 'c1', at: 1200 }, { do: 'draw', edge: 'b1', at: 1300 }, { do: 'highlight', target: 'c1', colour: 'lime', at: 2000 }],
    },
    {
      id: 'execution', title: '2. Execution and persistence',
      caption: 'The attacker runs tools, often legitimate admin tools or scripts, and sets up a way back in such as a scheduled task or remote access software. EDR, attack surface reduction rules and app control catch or block this activity.',
      actions: [{ do: 'draw', edge: 't1' }, { do: 'packet', edge: 't1', label: 'foothold', colour: 'rose', at: 300 }, { do: 'show', target: 'c2', at: 1400 }, { do: 'draw', edge: 'b2', at: 1500 }, { do: 'highlight', target: 'c2', colour: 'lime', at: 2200 }],
    },
    {
      id: 'credentials', title: '3. Credential theft and privilege escalation',
      caption: 'Next they harvest passwords and hashes from memory or the network to become a domain admin. Separate admin accounts by tier, unique local admin passwords (LAPS) and Credential Guard leave little worth stealing.',
      actions: [{ do: 'draw', edge: 't2' }, { do: 'packet', edge: 't2', label: 'dump creds', colour: 'rose', at: 300 }, { do: 'show', target: 'c3', at: 1400 }, { do: 'draw', edge: 'b3', at: 1500 }, { do: 'highlight', target: 'c3', colour: 'lime', at: 2200 }],
    },
    {
      id: 'lateral', title: '4. Lateral movement',
      caption: 'With admin rights they spread over RDP, SMB and remote management to as many servers as they can, mapping the network as they go. Segmentation and host firewalls that block workstation-to-workstation admin traffic slow this badly.',
      actions: [{ do: 'draw', edge: 't3' }, { do: 'packet', edge: 't3', label: 'RDP / SMB', colour: 'rose', count: 3, at: 300 }, { do: 'show', target: 'c4', at: 1700 }, { do: 'draw', edge: 'b4', at: 1800 }, { do: 'highlight', target: 'c4', colour: 'lime', at: 2500 }],
    },
    {
      id: 'exfil', title: '5. Data theft and backup sabotage',
      caption: 'Before encrypting, most groups copy data out to threaten a leak, then delete shadow copies and attack backup servers so you can’t recover. Immutable or offline backup copies and alerts on unusual uploads defeat this.',
      actions: [{ do: 'draw', edge: 't4' }, { do: 'packet', edge: 't4', label: 'exfiltrate', colour: 'rose', at: 300 }, { do: 'show', target: 'c5', at: 1400 }, { do: 'draw', edge: 'b5', at: 1500 }, { do: 'highlight', target: 'c5', colour: 'lime', at: 2200 }],
    },
    {
      id: 'encrypt', title: '6. Encryption and extortion',
      caption: 'Finally they push the encryptor to every reachable machine at once, often out of hours, and leave a ransom note. At this point the only good answer is a tested restore from clean backups and a rehearsed incident plan.',
      actions: [{ do: 'draw', edge: 't5' }, { do: 'packet', edge: 't5', label: 'encrypt', colour: 'rose', locked: true, at: 300 }, { do: 'badge', target: 's6', text: 'Ransom note', tone: 'fail', at: 1500 }, { do: 'show', target: 'c6', at: 1800 }, { do: 'draw', edge: 'b6', at: 1900 }, { do: 'highlight', target: 'c6', colour: 'lime', at: 2600 }],
    },
    {
      id: 'early', title: 'Break it early',
      caption: 'Every control helps, but the earlier one bites, the less damage there is to undo. Defence in depth means an attacker who gets past one control meets the next, and each stage gives defenders something to detect.',
      actions: [{ do: 'highlight', target: ['c1', 'c2', 'c3'], colour: 'lime', pulse: true }, { do: 'badge', target: 'attacker', text: 'Stop it at the door', tone: 'ok' }],
    },
  ],
  related: { tools: ['backup-retention-calculator', 'windows-event-id-lookup'], articles: ['incident-response-first-hour-m365-phishing-ransomware', 'backup-storage-retention-gfs-3-2-1'], walkthroughs: ['backup-3-2-1-restore', 'zero-trust-request-path', 'incident-lifecycle'] },
}
