import type { Scene } from '../types'

/**
 * No. 130 (handoff part 2 §3.8): Microsoft Purview sensitivity labels and DLP following a document. A label applied
 * by the user or automatically, encryption and markings that travel with the file, a DLP policy checking an email to
 * an outside address with a policy tip and override, endpoint DLP blocking an upload, encryption stopping an
 * unauthorised reader, and activity reporting. Names are fictional.
 */
export const sensitivityLabelsDlp: Scene = {
  slug: 'sensitivity-labels-dlp',
  title: 'Sensitivity labels and DLP',
  summary: 'Follow a confidential spreadsheet through Microsoft Purview: a sensitivity label that encrypts and marks it, DLP stopping it being emailed outside, endpoint DLP blocking an upload, and encryption that protects it even after it leaks.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'file', kind: 'archimate:business-object', label: 'Salaries 2027.xlsx', sublabel: 'no label yet', x: 40, y: 250, w: 230, h: 100 },
    { id: 'label', kind: 'archimate:constraint', label: 'Label: Confidential – HR', sublabel: 'encrypt, watermark, HR only', x: 40, y: 60, w: 230, h: 100, hidden: true },
    { id: 'mail', kind: 'archimate:application-component', label: 'Outlook', sublabel: 'to a gmail.com address', x: 420, y: 60, w: 220, h: 90, hidden: true },
    { id: 'dlp', kind: 'archimate:application-function', label: 'DLP policy', sublabel: 'Confidential label or salary data', x: 700, y: 160, w: 240, h: 100, hidden: true },
    { id: 'web', kind: 'archimate:application-component', label: 'Personal cloud storage', sublabel: 'browser upload', x: 420, y: 440, w: 220, h: 90, hidden: true },
    { id: 'ext', kind: 'archimate:business-actor', label: 'Someone outside Contoso', x: 980, y: 440, w: 200, h: 90, hidden: true },
  ],
  edges: [
    { id: 'l-f', from: 'label', to: 'file', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'f-m', from: 'file', to: 'mail', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', text: 'attach', hidden: true },
    { id: 'm-d', from: 'mail', to: 'dlp', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'f-w', from: 'file', to: 'web', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', text: 'upload', hidden: true },
    { id: 'w-d', from: 'web', to: 'dlp', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', hidden: true },
    { id: 'f-e', from: 'file', to: 'ext', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', route: [[155, 590], [1080, 590]], text: 'copied to USB, given away', hidden: true },
  ],
  steps: [
    {
      id: 'label', title: 'Label the document',
      caption: 'An HR officer saves a salary spreadsheet. Purview’s auto-labelling spots salary data and recommends the Confidential – HR sensitivity label, which she applies. Labels can also be applied by default or by policy.',
      actions: [{ do: 'show', target: ['label', 'l-f'] }, { do: 'morph', target: 'file', to: { sublabel: 'Confidential – HR' }, at: 600 }],
    },
    {
      id: 'protect', title: 'Protection travels with the file',
      caption: 'The label encrypts the file so only the HR group can open it, and adds a watermark and header. Because the label and encryption are part of the file, they go wherever the file goes.',
      actions: [{ do: 'highlight', target: 'file', colour: 'violet', pulse: true }, { do: 'badge', target: 'file', text: 'Encrypted, HR only', tone: 'ok', at: 600 }],
    },
    {
      id: 'email', title: 'Emailing it outside',
      caption: 'She attaches it to an email to her personal address to work from home. A DLP policy for Exchange checks outgoing mail for the Confidential label or salary data going outside the organisation.',
      actions: [{ do: 'show', target: ['mail', 'dlp', 'f-m', 'm-d'] }, { do: 'packet', edge: 'f-m', label: 'attach', at: 300 }, { do: 'packet', edge: 'm-d', label: 'check', at: 900 }],
    },
    {
      id: 'tip', title: 'A policy tip, then a block',
      caption: 'Outlook shows a policy tip explaining the rule before she sends. The policy blocks the email; for lower-risk rules, it could allow an override with a business justification, which is recorded.',
      actions: [{ do: 'badge', target: 'mail', text: 'Blocked: policy tip shown', tone: 'ok' }],
    },
    {
      id: 'endpoint', title: 'Endpoint DLP on the laptop',
      caption: 'She tries uploading it to a personal cloud site in the browser instead. Endpoint DLP on her managed laptop recognises the label and blocks the upload, and copying to USB too if the policy says so.',
      actions: [{ do: 'show', target: ['web', 'f-w', 'w-d'] }, { do: 'packet', edge: 'f-w', label: 'upload', colour: 'rose', at: 300 }, { do: 'badge', target: 'web', text: 'Blocked', tone: 'ok', at: 1000 }],
    },
    {
      id: 'leak', title: 'Even if it leaks, it’s unreadable',
      caption: 'Suppose a copy gets out some other way. Someone outside Contoso can’t open it: the encryption needs an HR account to decrypt, wherever the file ends up.',
      actions: [{ do: 'show', target: ['ext', 'f-e'] }, { do: 'packet', edge: 'f-e', label: 'copy', colour: 'rose', at: 300 }, { do: 'badge', target: 'ext', text: 'Can’t open it', tone: 'ok', at: 1200 }],
    },
    {
      id: 'report', title: 'See what’s happening',
      caption: 'Activity explorer and DLP alerts show where labelled content is, who applied or removed labels and which rules fired, so the policy can be tuned and genuine risks followed up.',
      actions: [{ do: 'highlight', target: ['label', 'dlp'], colour: 'cyan' }],
    },
  ],
  transcript: 'Microsoft Purview Information Protection sensitivity labels (manual, recommended and automatic labelling, encryption, content markings that persist with the file) and Microsoft Purview Data Loss Prevention (Exchange and endpoint policies, policy tips, overrides with justification, activity explorer), as documented by Microsoft. Explained in our own words; names are fictional.',
  related: { tools: ['purview-label-planner', 'dpia-screening'], articles: ['sensitivity-and-retention-labels-plan'], walkthroughs: ['gdpr-subject-access-request', 'intune-compliance-conditional-access', 'zero-trust-request-path'] },
}
