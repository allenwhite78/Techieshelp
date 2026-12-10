import type { Scene } from '../../walkthroughs/types'

/** G2 Static Web Apps + Entra: every route needs sign-in; visitors are sent to the tenant's own registration; outsiders are refused. Azure icons. */
export const swaEntraScene: Scene = {
  slug: 'guide-swa-entra',
  title: 'Static Web Apps with Entra sign-in',
  summary: 'Every route on the static web app requires the authenticated role. A visitor who isn’t signed in is redirected to /.auth/login/aad, which uses your single-tenant app registration, so only accounts in your organisation get back in.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 500 },
  nodes: [
    { id: 'users', kind: 'azure:users', label: 'Your staff', sublabel: 'work accounts', x: 40, y: 60, w: 210, h: 104 },
    { id: 'outsider', kind: 'net:user', label: 'Anyone else', sublabel: 'personal or other tenant', x: 40, y: 320, w: 210, h: 104 },
    { id: 'swa', kind: 'azure:app-service', label: '{{swaName}}', sublabel: 'Standard · /* needs sign-in', x: 440, y: 190, w: 250, h: 104 },
    { id: 'entra', kind: 'azure:app-registrations', label: 'Single-tenant registration', sublabel: '{{tenantId}}', x: 880, y: 190, w: 240, h: 104 },
  ],
  edges: [
    { id: 'visit', from: 'users', to: 'swa', kind: 'net:flow', route: 'straight', text: 'open site' },
    { id: 'signin', from: 'swa', to: 'entra', kind: 'net:flow', route: 'straight', text: '/.auth/login/aad' },
    { id: 'try', from: 'outsider', to: 'swa', kind: 'net:flow', route: 'straight', text: 'open site' },
  ],
  steps: [
    { id: 'redirect', title: 'No session? Sign in first', caption: 'Every route requires the authenticated role, so a new visitor is redirected to /.auth/login/aad.', actions: [{ do: 'packet', edge: 'visit', label: 'GET /' }, { do: 'packet', edge: 'signin', label: '302', at: 700 }] },
    { id: 'staff', title: 'Staff get in', caption: 'Your single-tenant registration accepts work accounts from your organisation, and sends them back to the page they asked for.', actions: [{ do: 'badge', target: 'users', text: 'signed in', tone: 'ok', sticky: true }] },
    { id: 'outsider', title: 'Everyone else is refused', caption: 'Personal Microsoft accounts and other tenants can’t sign in, and the built-in GitHub provider is switched off.', actions: [{ do: 'packet', edge: 'try', label: 'GET /' }, { do: 'badge', target: 'outsider', text: 'refused', tone: 'fail', sticky: true, at: 800 }] },
  ],
  related: { walkthroughs: ['openid-connect-tokens'] },
}
