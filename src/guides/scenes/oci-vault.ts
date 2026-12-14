import type { Scene } from '../../walkthroughs/types'

/** G3 OCI Vault: admins manage the vault, key and secret; the app group reads only its secret bundle. Generic notation. */
export const ociVaultScene: Scene = {
  slug: 'guide-oci-vault',
  title: 'OCI Vault secrets with least privilege',
  summary: 'Security admins create a default vault, an HSM-protected AES key and a secret. The app group can read only that secret’s bundle, and each change makes a new version that can be promoted back.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'admins', kind: 'net:user', label: 'Security admins', sublabel: '{{adminGroup}}', x: 40, y: 80, w: 260, h: 104 },
    { id: 'app', kind: 'net:user', label: 'App group', sublabel: '{{appGroup}}', x: 40, y: 330, w: 260, h: 104 },
    { id: 'vault', kind: 'net:server', label: 'Vault', sublabel: '{{vaultName}} · default', x: 450, y: 200, w: 260, h: 104 },
    { id: 'key', kind: 'net:certificate', label: 'Master encryption key', sublabel: 'AES · HSM', x: 860, y: 80, w: 250, h: 104 },
  ],
  edges: [
    { id: 'manage', from: 'admins', to: 'vault', kind: 'net:flow', route: 'straight', text: 'manage' },
    { id: 'read', from: 'app', to: 'vault', kind: 'net:flow', route: 'straight', text: 'read secret-bundles' },
    { id: 'enc', from: 'vault', to: 'key', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'create', title: 'Vault, key and secret', caption: 'Admins create a default vault and an HSM-protected AES key, then store the secret in the Console.', actions: [{ do: 'packet', edge: 'manage', label: 'create' }, { do: 'badge', target: 'key', text: 'HSM', tone: 'ok', sticky: true, at: 700 }] },
    { id: 'read', title: 'One secret, one group', caption: 'The app group can read only the bundle for {{entryName}}, through a target.secret.name condition.', actions: [{ do: 'packet', edge: 'read', label: '{{entryName}}' }] },
    { id: 'rotate', title: 'Versions for rollback', caption: 'A new version becomes current; the old one can be promoted back if the app breaks.', actions: [{ do: 'badge', target: 'vault', text: 'v2 current', tone: 'ok' }] },
  ],
  related: { walkthroughs: ['oci-iam-policy-evaluation'] },
}
