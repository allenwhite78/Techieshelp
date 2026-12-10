import type { Scene } from '../../walkthroughs/types'

/** G2 Defender for Office 365 presets: inbound mail is filtered by Strict, Standard, then custom and Built-in, in that order. Azure icons. */
export const defenderO365PresetsScene: Scene = {
  slug: 'guide-defender-o365-presets',
  title: 'Preset security policies',
  summary: 'Inbound email passes Exchange Online Protection (spam, malware, spoofing) and Defender for Office 365 (impersonation, Safe Links, Safe Attachments). Strict applies to priority users, Standard to everyone else, and Built-in protection catches anyone left over.',
  category: 'email',
  notation: 'azure',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'internet', kind: 'azure:public-ip', label: 'Inbound email', sublabel: 'from the internet', x: 40, y: 220, w: 200, h: 104 },
    { id: 'eop', kind: 'azure:defender', label: 'Exchange Online Protection', sublabel: 'spam, malware, spoofing', x: 330, y: 110, w: 230, h: 104 },
    { id: 'impersonation', kind: 'azure:defender', label: 'Defender for Office 365', sublabel: 'impersonation, Safe Links, Safe Attachments', x: 330, y: 330, w: 230, h: 104, hidden: true },
    { id: 'strict', kind: 'azure:users', label: '{{strictGroup}}', sublabel: 'Strict: quarantine', x: 680, y: 40, w: 210, h: 104, hidden: true },
    { id: 'standard', kind: 'azure:users', label: 'Everyone else', sublabel: 'Standard: Junk Email', x: 680, y: 220, w: 210, h: 104 },
    { id: 'custom', kind: 'azure:policy', label: 'Custom policies', sublabel: 'only if no preset applies', x: 930, y: 220, w: 190, h: 104, hidden: true },
    { id: 'builtin', kind: 'azure:users', label: 'Anyone left over', sublabel: 'Built-in protection', x: 680, y: 400, w: 210, h: 104, hidden: true },
  ],
  edges: [
    { id: 'in', from: 'internet', to: 'eop', kind: 'net:flow', route: 'straight', text: 'filter' },
    { id: 'mdo', from: 'eop', to: 'impersonation', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'toStrict', from: 'eop', to: 'strict', kind: 'net:flow', route: 'straight', text: '1st', hidden: true },
    { id: 'toStandard', from: 'eop', to: 'standard', kind: 'net:flow', route: 'straight', text: '2nd' },
    { id: 'toCustom', from: 'standard', to: 'custom', kind: 'net:link', route: 'straight', text: 'overridden', hidden: true },
    { id: 'toBuiltin', from: 'impersonation', to: 'builtin', kind: 'net:flow', route: 'straight', text: 'last', hidden: true },
  ],
  steps: [
    { id: 'standard', title: 'Standard for everyone', caption: 'Standard applies Microsoft’s recommended spam, malware and phishing settings to all recipients. Spam goes to Junk Email.', actions: [{ do: 'packet', edge: 'toStandard', label: 'spam → Junk' }, { do: 'badge', target: 'standard', text: 'Standard', tone: 'ok', sticky: true }] },
    { id: 'mdo', title: 'Defender adds links, attachments and impersonation', caption: 'With a Defender for Office 365 licence, the same preset also checks links and attachments and flags look-alike senders.', actions: [{ do: 'show', target: ['impersonation', 'mdo'] }, { do: 'packet', edge: 'mdo', label: 'check' }] },
    { id: 'strict', title: 'Strict for priority users', caption: '{{strictGroup}} get Strict, which wins over Standard: spam, spoofing and bulk mail are quarantined instead of sent to Junk.', actions: [{ do: 'show', target: ['strict', 'toStrict'] }, { do: 'packet', edge: 'toStrict', label: 'spam → quarantine', colour: 'lime' }, { do: 'badge', target: 'strict', text: 'Strict', tone: 'warn', sticky: true }] },
    { id: 'precedence', title: 'Presets beat custom policies', caption: 'A custom policy no longer applies to anyone a preset covers. Built-in protection gives basic Safe Links and Safe Attachments to anyone left over.', actions: [{ do: 'show', target: ['custom', 'toCustom', 'builtin', 'toBuiltin'] }, { do: 'badge', target: 'custom', text: 'skipped', tone: 'fail', at: 600 }] },
  ],
  related: { walkthroughs: ['mail-flow-spf-dkim-dmarc'] },
}
