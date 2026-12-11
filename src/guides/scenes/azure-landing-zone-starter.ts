import type { Scene } from '../../walkthroughs/types'

/** G2 landing zone starter: intermediate root under tenant root; Platform, Landing zones, Sandbox below; subscriptions placed; Allowed locations at the intermediate root. */
export const azureLandingZoneStarterScene: Scene = {
  slug: 'guide-azure-landing-zone',
  title: 'Landing zone management groups',
  summary: 'Your own intermediate root sits under the tenant root group, with Platform, Landing zones and Sandbox beneath it. New subscriptions land in Sandbox by default, existing ones are moved into place, and an Allowed locations policy at the intermediate root applies to them all.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 600 },
  nodes: [
    { id: 'tenant', kind: 'azure:management-group', label: 'Tenant root group', sublabel: 'no assignments here', x: 440, y: 20, w: 270, h: 100 },
    { id: 'root', kind: 'azure:management-group', label: '{{orgName}}', sublabel: 'intermediate root', x: 440, y: 170, w: 270, h: 100 },
    { id: 'policy', kind: 'azure:policy', label: 'Allowed locations', sublabel: '{{region1}}, {{region2}}', x: 860, y: 170, w: 250, h: 100 },
    { id: 'platform', kind: 'azure:management-group', label: 'Platform', sublabel: 'management · connectivity · identity', x: 40, y: 330, w: 290, h: 100 },
    { id: 'landing', kind: 'azure:management-group', label: 'Landing zones', sublabel: 'Corp · Online', x: 440, y: 330, w: 270, h: 100 },
    { id: 'sandbox', kind: 'azure:management-group', label: 'Sandbox', sublabel: 'default for new subscriptions', x: 820, y: 330, w: 290, h: 100 },
    { id: 'subs', kind: 'azure:subscription', label: 'Subscriptions', sublabel: 'moved into place', x: 440, y: 480, w: 270, h: 100 },
  ],
  edges: [
    { id: 't', from: 'tenant', to: 'root', kind: 'net:link', route: 'straight' },
    { id: 'p', from: 'root', to: 'platform', kind: 'net:link', route: 'straight' },
    { id: 'l', from: 'root', to: 'landing', kind: 'net:link', route: 'straight' },
    { id: 's', from: 'root', to: 'sandbox', kind: 'net:link', route: 'straight' },
    { id: 'assign', from: 'policy', to: 'root', kind: 'net:flow', route: 'straight', text: 'assigned' },
    { id: 'move', from: 'subs', to: 'landing', kind: 'net:flow', route: 'straight', text: 'move' },
  ],
  steps: [
    { id: 'tree', title: 'Your own root', caption: 'Everything you manage sits under a prefixed intermediate root, never the tenant root group.', actions: [{ do: 'badge', target: 'root', text: 'yours', tone: 'ok', sticky: true }] },
    { id: 'default', title: 'New subscriptions go to Sandbox', caption: 'Hierarchy settings send new subscriptions to Sandbox and require authorisation to create groups.', actions: [{ do: 'badge', target: 'sandbox', text: 'default', tone: 'ok', sticky: true }] },
    { id: 'move', title: 'Subscriptions placed', caption: 'Existing subscriptions move into Landing zones or Platform and inherit their governance.', actions: [{ do: 'packet', edge: 'move', label: 'subscription' }] },
    { id: 'policy', title: 'Policy, trialled first', caption: 'Allowed locations is assigned at the intermediate root in DoNotEnforce mode, then enforced.', actions: [{ do: 'packet', edge: 'assign', label: 'policy', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['azure-management-hierarchy'] },
}
