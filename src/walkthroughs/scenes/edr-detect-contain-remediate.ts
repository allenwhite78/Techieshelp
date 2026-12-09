import type { Scene } from '../types'

/**
 * No. 123 (handoff part 2 §3.8): EDR, detect → contain → remediate. A sensor records process, file, network and
 * registry activity; cloud analytics detect suspicious behaviour; alerts are grouped into an incident; an analyst
 * reads the process tree; the device is isolated while staying connected to the EDR service; then remediation and
 * hunting. Vendor-neutral; names are fictional.
 */
export const edrDetectContainRemediate: Scene = {
  slug: 'edr-detect-contain-remediate',
  title: 'EDR: detect, contain, remediate',
  summary: 'How endpoint detection and response handles an attack: a sensor recording what happens on the device, a behaviour-based detection, the process tree an analyst reads, isolating the device, and cleaning up so it doesn’t return.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'pc', kind: 'archimate:grouping', label: 'Laptop LT-0412', x: 20, y: 30, w: 440, h: 560 }],
  nodes: [
    { id: 'word', kind: 'archimate:application-component', label: 'WINWORD.EXE', sublabel: 'opens invoice.docm', x: 50, y: 80, w: 200, h: 80 },
    { id: 'ps', kind: 'archimate:application-component', label: 'powershell.exe', sublabel: 'encoded command', x: 50, y: 220, w: 200, h: 80, hidden: true },
    { id: 'net', kind: 'archimate:communication-network', label: 'Outbound to 203.0.113.50', x: 50, y: 360, w: 200, h: 80, hidden: true },
    { id: 'sensor', kind: 'archimate:system-software', label: 'EDR sensor', sublabel: 'records processes, files, network', x: 270, y: 480, w: 170, h: 90 },
    { id: 'cloud', kind: 'archimate:application-component', label: 'EDR cloud analytics', sublabel: 'behaviour detections', x: 580, y: 250, w: 240, h: 100 },
    { id: 'analyst', kind: 'archimate:business-role', label: 'SOC analyst', x: 960, y: 250, w: 200, h: 100, hidden: true },
  ],
  edges: [
    { id: 'w-p', from: 'word', to: 'ps', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'spawns' },
    { id: 'p-n', from: 'ps', to: 'net', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'connects' },
    { id: 's-c', from: 'sensor', to: 'cloud', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', text: 'telemetry' },
    { id: 'c-a', from: 'cloud', to: 'analyst', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'incident', hidden: true },
    { id: 'c-s', from: 'cloud', to: 'sensor', kind: 'archimate:flow', fromSide: 'left', toSide: 'top', text: 'isolate', hidden: true },
  ],
  steps: [
    {
      id: 'record', title: 'The sensor records everything',
      caption: 'An EDR sensor on each device records activity: which processes start and what started them, files written, network connections and registry changes. It streams this telemetry to the EDR service.',
      actions: [{ do: 'packet', edge: 's-c', label: 'telemetry' }, { do: 'highlight', target: 'sensor', colour: 'violet', at: 600 }],
    },
    {
      id: 'chain', title: 'A suspicious chain of events',
      caption: 'Priya opens a macro-enabled invoice. Word starts PowerShell with an encoded command, which connects to an unfamiliar address. Each step alone may be harmless; together they look like an attack.',
      actions: [{ do: 'show', target: 'ps' }, { do: 'show', target: 'net', at: 700 }, { do: 'packet', edge: 's-c', label: 'events', at: 1000 }],
    },
    {
      id: 'detect', title: 'A behaviour-based detection',
      caption: 'Analytics match the pattern of an Office app spawning a script interpreter, rather than looking only for a known bad file. That catches new malware that signature checks would miss.',
      actions: [{ do: 'badge', target: 'cloud', text: 'Office → PowerShell → C2', tone: 'fail' }, { do: 'highlight', target: 'cloud', colour: 'rose', pulse: true, at: 600 }],
    },
    {
      id: 'incident', title: 'Alerts become an incident',
      caption: 'Related alerts from this device, the user and the email are grouped into one incident, with a severity, so the analyst sees the story rather than dozens of separate alerts.',
      actions: [{ do: 'show', target: ['analyst', 'c-a'] }, { do: 'packet', edge: 'c-a', label: 'high severity', colour: 'amber', at: 300 }],
    },
    {
      id: 'tree', title: 'Read the process tree',
      caption: 'The analyst opens the process tree: what ran, in what order, with what command lines, and what it touched. It confirms the macro launched the script and shows nothing else has spread yet.',
      actions: [{ do: 'highlight', target: ['word', 'ps', 'net'], colour: 'amber' }],
    },
    {
      id: 'contain', title: 'Isolate the device',
      caption: 'The analyst isolates the laptop. It is cut off from the network except for its connection to the EDR service, so the attacker loses access but the analyst can still investigate and act.',
      actions: [{ do: 'draw', edge: 'c-s' }, { do: 'packet', edge: 'c-s', label: 'isolate', colour: 'violet', at: 300 }, { do: 'badge', target: 'net', text: 'Blocked', tone: 'ok', at: 1000 }],
    },
    {
      id: 'remediate', title: 'Remediate',
      caption: 'The malicious process is stopped, the file quarantined and any persistence removed. Priya’s password is reset and her sessions revoked, in case credentials were taken. The device is released from isolation.',
      actions: [{ do: 'hide', target: ['ps', 'net'] }, { do: 'badge', target: 'word', text: 'Cleaned', tone: 'ok', at: 500 }],
    },
    {
      id: 'hunt', title: 'Hunt for the rest',
      caption: 'The analyst searches all devices for the same file, command line or address, blocks the indicators, and feeds what was learned into detections and email filtering.',
      actions: [{ do: 'highlight', target: 'cloud', colour: 'cyan', pulse: true }],
    },
  ],
  transcript: 'Endpoint detection and response as described by vendors and in MITRE ATT&CK (for example T1059.001 PowerShell and T1204 user execution): endpoint telemetry, behaviour-based detection, incident correlation, process tree investigation, device isolation that keeps the EDR connection, remediation and threat hunting. Vendor-neutral explanation in our own words; names and the 203.0.113.0/24 address are illustrative.',
  related: { tools: ['incident-response-playbooks', 'incident-priority-matrix', 'local-log-explainer'], articles: ['incident-response-first-hour-m365-phishing-ransomware'], walkthroughs: ['siem-soar-pipeline', 'aitm-phishing-token-theft', 'incident-lifecycle'] },
}
