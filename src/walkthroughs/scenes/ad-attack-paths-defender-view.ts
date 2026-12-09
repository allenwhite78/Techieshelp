import type { Scene } from '../types'

/**
 * No. 120 (handoff part 2 §3.8): Active Directory attack paths from the defender's view. Concept level only, with
 * no commands or tooling: Kerberoasting (MITRE ATT&CK T1558.003), pass-the-hash (T1550.002) and Golden Tickets
 * (T1558.001), each with the control that breaks it. Names are fictional.
 */
export const adAttackPathsDefenderView: Scene = {
  slug: 'ad-attack-paths-defender-view',
  title: 'Active Directory attack paths: the defender’s view',
  summary: 'Three classic ways attackers move through Active Directory, Kerberoasting, pass-the-hash and Golden Tickets, explained at concept level from the defender’s side, with the control that breaks each one.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'pc', kind: 'archimate:device', label: 'Phished workstation', sublabel: 'ordinary user signed in', x: 20, y: 270, w: 210, h: 90 },
    { id: 'svc', kind: 'archimate:business-role', label: 'svc-reporting', sublabel: 'service account with an SPN', x: 330, y: 60, w: 220, h: 90 },
    { id: 'srv', kind: 'archimate:device', label: 'File servers', sublabel: 'same local admin password', x: 330, y: 270, w: 220, h: 90 },
    { id: 'dc', kind: 'archimate:node', label: 'Domain controllers', sublabel: 'Tier 0', x: 680, y: 270, w: 220, h: 90 },
    { id: 'krbtgt', kind: 'archimate:data-object', label: 'KRBTGT account key', sublabel: 'signs every ticket', x: 680, y: 480, w: 220, h: 90, hidden: true },
    { id: 'ctl', kind: 'archimate:constraint', label: 'Control', x: 980, y: 260, w: 200, h: 110 },
  ],
  edges: [
    { id: 'pc-svc', from: 'pc', to: 'svc', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', text: 'ticket request', hidden: true },
    { id: 'pc-srv', from: 'pc', to: 'srv', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'srv-dc', from: 'srv', to: 'dc', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'dc-k', from: 'dc', to: 'krbtgt', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'start', title: 'Assume one machine is compromised',
      caption: 'Defenders plan for a foothold: one user’s workstation taken over by phishing. The question is how far an attacker can get from there, and which controls stop each step.',
      actions: [{ do: 'highlight', target: 'pc', colour: 'rose' }],
    },
    {
      id: 'kerberoast', title: 'Kerberoasting',
      caption: 'Any domain user can ask for a Kerberos service ticket for an account with a service principal name. Part of that ticket is encrypted with the service account’s password, so a weak password can be guessed offline.',
      actions: [{ do: 'draw', edge: 'pc-svc' }, { do: 'packet', edge: 'pc-svc', label: 'service ticket', colour: 'rose', at: 300 }, { do: 'badge', target: 'svc', text: 'Weak password at risk', tone: 'fail', at: 1100 }],
    },
    {
      id: 'kerb-fix', title: 'Break it: strong service account secrets',
      caption: 'Use group managed service accounts, whose 120-character passwords rotate automatically, or long random passwords; prefer AES encryption; and alert on unusual service ticket requests, such as many RC4 requests.',
      actions: [{ do: 'morph', target: 'ctl', to: { label: 'Control: gMSA, AES, monitoring' } }, { do: 'badge', target: 'svc', text: 'gMSA: not guessable', tone: 'ok', at: 600 }],
    },
    {
      id: 'pth', title: 'Pass-the-hash',
      caption: 'Windows can authenticate with a password hash instead of the password. If the same local administrator password is used on many machines, one stolen hash unlocks them all.',
      actions: [{ do: 'draw', edge: 'pc-srv' }, { do: 'packet', edge: 'pc-srv', label: 'reused hash', colour: 'rose', at: 300 }, { do: 'badge', target: 'srv', text: 'All share one password', tone: 'fail', at: 1100 }],
    },
    {
      id: 'pth-fix', title: 'Break it: unique passwords and protected credentials',
      caption: 'Windows LAPS gives every machine its own rotating local admin password. Credential Guard protects stored credentials, and admins never sign in with privileged accounts on ordinary machines.',
      actions: [{ do: 'morph', target: 'ctl', to: { label: 'Control: LAPS, Credential Guard, tiering' } }, { do: 'badge', target: 'srv', text: 'LAPS: unique per machine', tone: 'ok', at: 600 }],
    },
    {
      id: 'golden', title: 'Golden Tickets',
      caption: 'If an attacker reaches a domain controller and takes the KRBTGT account’s key, they can forge Kerberos tickets for any user. By then the domain is fully compromised.',
      actions: [{ do: 'draw', edge: 'srv-dc' }, { do: 'show', target: ['krbtgt', 'dc-k'], at: 300 }, { do: 'packet', edge: 'srv-dc', colour: 'rose', at: 500 }, { do: 'badge', target: 'krbtgt', text: 'Forged tickets possible', tone: 'fail', at: 1200 }],
    },
    {
      id: 'golden-fix', title: 'Break it: protect Tier 0',
      caption: 'Treat domain controllers and the accounts that manage them as Tier 0, reachable only from privileged access workstations. After a compromise, reset the KRBTGT password twice, as Microsoft advises, to invalidate forged tickets.',
      actions: [{ do: 'morph', target: 'ctl', to: { label: 'Control: Tier 0, PAWs, KRBTGT reset' } }, { do: 'highlight', target: 'dc', colour: 'lime', at: 600 }],
    },
    {
      id: 'detect', title: 'Watch the paths, not just the doors',
      caption: 'Each technique leaves traces in domain controller and endpoint logs. Identity threat detection tools and regular reviews of who can reach Tier 0 find attack paths before an attacker does.',
      actions: [{ do: 'highlight', target: ['svc', 'srv', 'dc'], colour: 'cyan' }],
    },
  ],
  transcript: 'Kerberoasting (MITRE ATT&CK T1558.003), pass-the-hash (T1550.002) and Golden Tickets (T1558.001), with mitigations from Microsoft guidance: group managed service accounts, AES Kerberos encryption, monitoring, Windows LAPS, Credential Guard, the tiered administration model with privileged access workstations, and resetting the KRBTGT password twice after compromise. Concept-level, defensive explanation only, in our own words; names are fictional.',
  related: { tools: ['windows-event-id-lookup', 'entra-role-finder'], articles: ['windows-event-ids-every-admin-should-know'], walkthroughs: ['kerberos-authentication', 'tiered-admin-paws', 'windows-laps'] },
}
