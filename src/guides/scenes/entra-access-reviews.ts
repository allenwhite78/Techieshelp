import type { Scene } from '../../walkthroughs/types'

/** G2 access reviews: a recurring review asks group owners about their guests; results apply automatically. Azure icons. */
export const entraAccessReviewsScene: Scene = {
  slug: 'guide-entra-access-reviews',
  title: 'Guest access reviews',
  summary: 'A recurring access review covers every Microsoft 365 group with guests. Group owners approve or deny each guest, with sign-in-based recommendations. Results apply automatically: denied guests are blocked for 30 days, then removed from the tenant.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 500 },
  nodes: [
    { id: 'review', kind: 'azure:entra-id', label: '{{reviewName}}', sublabel: 'ID Governance', x: 40, y: 190, w: 240, h: 104 },
    { id: 'owners', kind: 'azure:users', label: 'Group owners', sublabel: 'fallback: {{fallbackReviewer}}', x: 440, y: 190, w: 250, h: 104 },
    { id: 'guests', kind: 'azure:groups', label: 'Groups with guests', sublabel: 'guest users only', x: 880, y: 190, w: 230, h: 104 },
  ],
  edges: [
    { id: 'ask', from: 'review', to: 'owners', kind: 'net:flow', route: 'straight', text: 'review email' },
    { id: 'apply', from: 'owners', to: 'guests', kind: 'net:flow', route: 'straight', text: 'approve / deny' },
  ],
  steps: [
    { id: 'ask', title: 'Owners are asked', caption: 'Each recurrence emails group owners a list of their guests, with recommendations from recent sign-ins.', actions: [{ do: 'packet', edge: 'ask', label: 'review' }] },
    { id: 'decide', title: 'Owners decide', caption: 'Owners approve guests they still work with and deny the rest, giving a reason.', actions: [{ do: 'packet', edge: 'apply', label: 'decisions', colour: 'lime' }] },
    { id: 'apply', title: 'Results apply themselves', caption: 'Denied guests are blocked from signing in for 30 days, then removed from the tenant.', actions: [{ do: 'badge', target: 'guests', text: 'tidied', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['conditional-access-evaluation'] },
}
