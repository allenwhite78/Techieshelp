import type { Scene } from '../../walkthroughs/types'

/** G2 SharePoint/OneDrive sharing: org ceiling, OneDrive and sites narrower, signed-in guests only. Azure icons. */
export const sharepointExternalSharingScene: Scene = {
  slug: 'guide-sharepoint-external-sharing',
  title: 'SharePoint and OneDrive external sharing lockdown',
  summary: 'The organisation sharing level is the ceiling; OneDrive and each site can only be the same or stricter. Anonymous Anyone links are off, guests sign in, and sensitive sites stay internal.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 560 },
  groups: [{ id: 'org', kind: 'zone', label: 'Organisation: New and existing guests', x: 20, y: 40, w: 700, h: 480 }],
  nodes: [
    { id: 'users', kind: 'azure:users', label: '{{sharingGroup}}', sublabel: 'may share externally', x: 60, y: 90, w: 220, h: 104 },
    { id: 'onedrive', kind: 'azure:storage-account', label: 'OneDrive', sublabel: 'same or stricter', x: 60, y: 330, w: 200, h: 104 },
    { id: 'sensitive', kind: 'azure:storage-account', label: 'HR site', sublabel: 'internal only', x: 420, y: 330, w: 200, h: 104 },
    { id: 'guest', kind: 'azure:users', label: 'Partner guest', sublabel: 'signs in · expires in {{guestDays}} days', x: 860, y: 90, w: 240, h: 104 },
    { id: 'anon', kind: 'net:user', label: 'Anyone with the link', sublabel: 'no sign-in', x: 860, y: 330, w: 240, h: 104 },
  ],
  edges: [
    { id: 'share', from: 'users', to: 'guest', kind: 'net:flow', route: 'straight', text: 'Specific people link' },
    { id: 'anyone', from: 'onedrive', to: 'anon', kind: 'net:flow', route: 'straight', text: 'Anyone link' },
    { id: 'hr-out', from: 'sensitive', to: 'guest', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', hidden: true },
  ],
  steps: [
    { id: 'before', title: 'Before: anonymous links everywhere', caption: 'With the organisation at Anyone, a link can be forwarded to anybody and opened without signing in.', actions: [{ do: 'packet', edge: 'anyone', label: 'forwarded', colour: 'rose' }] },
    { id: 'ceiling', title: 'The organisation sets the ceiling', caption: 'SharePoint moves to New and existing guests and OneDrive matches or goes stricter. Anyone links stop working.', actions: [{ do: 'badge', target: 'anon', text: 'blocked', tone: 'fail', sticky: true }, { do: 'hide', target: 'anyone' }] },
    { id: 'guests', title: 'Signed-in guests, from approved people', caption: 'Only {{sharingGroup}} can share outside, links default to Specific people, and guest access expires.', actions: [{ do: 'packet', edge: 'share', label: 'sign in' }, { do: 'badge', target: 'guest', text: 'in directory', tone: 'ok', at: 1200 }] },
    { id: 'sensitive', title: 'Sensitive sites stay internal', caption: 'HR and finance sites are set to Only people in your organization, so they can’t be shared outside even by mistake.', actions: [{ do: 'show', target: 'hr-out' }, { do: 'packet', edge: 'hr-out', label: 'share', colour: 'rose' }, { do: 'badge', target: 'sensitive', text: 'internal only', tone: 'ok', sticky: true, at: 1000 }] },
  ],
  related: { walkthroughs: ['conditional-access-evaluation'] },
}
