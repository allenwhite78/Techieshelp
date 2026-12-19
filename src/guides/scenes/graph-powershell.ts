import type { Scene } from '../../walkthroughs/types'

/** Migration guide: scripts from MSOnline and AzureAD PowerShell to Microsoft Graph PowerShell. Generic notation. */
export const graphPowershellScene: Scene = {
  slug: 'guide-graph-powershell',
  title: 'MSOnline and AzureAD to Microsoft Graph PowerShell',
  summary: 'Old scripts called retired modules; rewritten scripts connect to Microsoft Graph with only the permissions they need, and unattended ones sign in as an app with a certificate.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  nodes: [
    { id: 'old', kind: 'net:server', label: 'Old scripts', sublabel: 'MSOnline · AzureAD (retired)', x: 40, y: 90, w: 270, h: 104 },
    { id: 'graph', kind: 'net:server', label: 'Rewritten scripts', sublabel: 'Microsoft.Graph · Connect-MgGraph', x: 445, y: 90, w: 270, h: 104 },
    { id: 'tenant', kind: 'net:cloud', label: 'Microsoft Graph', sublabel: 'Microsoft Entra ID tenant', x: 860, y: 90, w: 260, h: 104 },
    { id: 'app', kind: 'net:server', label: 'App registration', sublabel: 'certificate · application permissions', x: 445, y: 320, w: 270, h: 104 },
  ],
  edges: [
    { id: 'm', from: 'old', to: 'graph', kind: 'net:flow', route: 'straight', text: 'cmdlet map' },
    { id: 'c', from: 'graph', to: 'tenant', kind: 'net:flow', route: 'straight', text: 'least scopes' },
    { id: 'a', from: 'app', to: 'graph', kind: 'net:flow', route: 'straight', text: 'unattended' },
  ],
  steps: [
    { id: 'map', title: 'Map the cmdlets', caption: 'Each MSOnline or AzureAD cmdlet is replaced with its Microsoft Graph PowerShell equivalent.', actions: [{ do: 'packet', edge: 'm', label: 'Get-MgUser' }] },
    { id: 'connect', title: 'Connect with the least scopes', caption: 'Connect-MgGraph asks only for the permissions the script needs.', actions: [{ do: 'packet', edge: 'c', label: 'Graph' }] },
    { id: 'app', title: 'Unattended scripts as an app', caption: 'Scheduled scripts sign in with a certificate, not a stored password.', actions: [{ do: 'packet', edge: 'a', label: 'cert' }, { do: 'badge', target: 'tenant', text: 'migrated', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['oauth2-authorisation-code-pkce'] },
}
