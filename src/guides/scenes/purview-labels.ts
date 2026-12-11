import type { Scene } from '../../walkthroughs/types'

/** G2 sensitivity labels: labels are created in Purview, a label policy publishes them to a pilot group, and Office apps plus SharePoint/OneDrive use them. Generic nodes (no Purview icon). */
export const purviewLabelsScene: Scene = {
  slug: 'guide-purview-labels',
  title: 'Sensitivity labels',
  summary: 'Labels are defined once in Microsoft Purview. A label policy publishes them to a group, whose Office apps then offer them, and SharePoint and OneDrive can read the labels on files.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'labels', kind: 'net:server', label: 'Sensitivity labels', sublabel: 'Public → Highly Confidential', x: 40, y: 200, w: 250, h: 104 },
    { id: 'policy', kind: 'net:server', label: '{{policyName}}', sublabel: 'label policy', x: 450, y: 200, w: 250, h: 104 },
    { id: 'users', kind: 'azure:users', label: '{{pilotGroup}}', sublabel: 'Word · Excel · PowerPoint · Outlook', x: 860, y: 200, w: 250, h: 104 },
    { id: 'spo', kind: 'net:database', label: 'SharePoint and OneDrive', sublabel: 'labels turned on', x: 860, y: 380, w: 250, h: 104, hidden: true },
  ],
  edges: [
    { id: 'include', from: 'labels', to: 'policy', kind: 'net:flow', route: 'straight', text: 'publish' },
    { id: 'reach', from: 'policy', to: 'users', kind: 'net:flow', route: 'straight', text: 'up to 24 h' },
    { id: 'save', from: 'users', to: 'spo', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'labelled files', hidden: true },
  ],
  steps: [
    { id: 'define', title: 'A short set of labels', caption: 'Labels are created and ordered in the Purview portal, least sensitive first.', actions: [{ do: 'badge', target: 'labels', text: '4 labels', tone: 'ok' }] },
    { id: 'publish', title: 'A policy publishes them', caption: 'The label policy offers the labels to {{pilotGroup}}; allow up to 24 hours.', actions: [{ do: 'packet', edge: 'include', label: 'labels' }, { do: 'packet', edge: 'reach', label: 'policy', at: 700 }] },
    { id: 'use', title: 'Office and SharePoint use them', caption: 'People label files and emails, and SharePoint and OneDrive can process labelled Office files.', actions: [{ do: 'show', target: ['spo', 'save'] }, { do: 'packet', edge: 'save', label: 'Confidential', colour: 'lime' }, { do: 'badge', target: 'spo', text: 'label read', tone: 'ok', sticky: true, at: 900 }] },
  ],
  related: { walkthroughs: ['sensitivity-labels-dlp'] },
}
