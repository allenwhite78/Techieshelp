import type { Scene } from '../../walkthroughs/types'

/** G2 app credential rotation: add the new certificate from Key Vault beside the old secret, switch, then remove the old. Azure icons. */
export const entraAppRotationScene: Scene = {
  slug: 'guide-entra-app-rotation',
  title: 'No-downtime credential rotation',
  summary: 'The app registration holds an old credential and gains a new certificate created in Key Vault. The app switches to the certificate, signs in to Microsoft Entra ID, and only then is the old credential removed.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 540 },
  nodes: [
    { id: 'app', kind: 'azure:app-registrations', label: 'App registration', sublabel: '{{appId}}', x: 440, y: 210, w: 240, h: 104 },
    { id: 'vault', kind: 'azure:key-vault', label: '{{vaultName}}', sublabel: 'certificate {{certName}}', x: 60, y: 60, w: 220, h: 104, hidden: true },
    { id: 'workload', kind: 'net:server', label: 'Your app', sublabel: 'reads the certificate', x: 60, y: 360, w: 220, h: 104 },
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'token', x: 860, y: 210, w: 220, h: 104 },
    { id: 'mi', kind: 'azure:managed-identity', label: 'Managed identity', sublabel: 'no credential at all', x: 860, y: 400, w: 220, h: 104, hidden: true },
  ],
  edges: [
    { id: 'newCert', from: 'vault', to: 'app', kind: 'net:flow', route: 'straight', text: 'add (--append)', hidden: true },
    { id: 'useCert', from: 'workload', to: 'vault', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'signIn', from: 'workload', to: 'entra', kind: 'net:flow', route: 'straight', text: 'sign in' },
    { id: 'better', from: 'workload', to: 'mi', kind: 'net:link', route: 'straight', text: 'better', hidden: true },
  ],
  steps: [
    { id: 'expiring', title: 'A credential is about to expire', caption: 'The app signs in with a credential on {{appId}} that expires soon.', actions: [{ do: 'packet', edge: 'signIn', label: 'old' }, { do: 'badge', target: 'app', text: 'expires in 21 days', tone: 'warn', sticky: true }] },
    { id: 'add', title: 'Add the new one first', caption: 'A new certificate is created in {{vaultName}} and added beside the old credential, so both work.', actions: [{ do: 'show', target: ['vault', 'newCert'] }, { do: 'packet', edge: 'newCert', label: 'public key' }, { do: 'badge', target: 'app', text: '2 valid', tone: 'ok', sticky: true }] },
    { id: 'switch', title: 'Switch and check', caption: 'The app reads the certificate from Key Vault and signs in. Only when that works is the old credential removed.', actions: [{ do: 'show', target: 'useCert' }, { do: 'packet', edge: 'signIn', label: 'new', colour: 'lime' }, { do: 'badge', target: 'entra', text: 'sign-in ✓', tone: 'ok', at: 900 }, { do: 'badge', target: 'app', text: 'old removed', tone: 'ok', sticky: true, at: 1400 }] },
    { id: 'better', title: 'Better still: no credential', caption: 'Apps in Azure can use a managed identity, with nothing to rotate or leak.', actions: [{ do: 'show', target: ['mi', 'better'] }] },
  ],
  related: { walkthroughs: ['azure-managed-identity-key-vault'] },
}
