import type { Scene } from '../../walkthroughs/types'

/** G2 Key Vault + managed identity: the web app's identity reads a value from an RBAC vault through a Key Vault reference. Azure icons. */
export const azureKeyVaultMiScene: Scene = {
  slug: 'guide-azure-key-vault-mi',
  title: 'Key Vault references with a managed identity',
  summary: 'An admin adds the value to a Key Vault that uses Azure RBAC. The web app’s system-assigned managed identity has read-only access, and an app setting references the value, so the app holds no credential at all.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'admin', kind: 'azure:users', label: '{{adminUpn}}', sublabel: 'Key Vault Secrets Officer', x: 60, y: 60, w: 230, h: 104 },
    { id: 'vault', kind: 'azure:key-vault', label: '{{vaultName}}', sublabel: 'Azure RBAC · {{itemName}}', x: 460, y: 60, w: 230, h: 104 },
    { id: 'app', kind: 'azure:app-service', label: '{{appName}}', sublabel: '{{settingName}} = reference', x: 460, y: 340, w: 230, h: 104, hidden: true },
    { id: 'mi', kind: 'azure:managed-identity', label: 'System-assigned identity', sublabel: 'Key Vault Secrets User', x: 860, y: 200, w: 240, h: 104, hidden: true },
  ],
  edges: [
    { id: 'add', from: 'admin', to: 'vault', kind: 'net:flow', route: 'straight', text: 'add value' },
    { id: 'owns', from: 'app', to: 'mi', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'read', from: 'mi', to: 'vault', kind: 'net:flow', route: 'straight', text: 'read', hidden: true },
    { id: 'deliver', from: 'vault', to: 'app', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'value', hidden: true },
  ],
  steps: [
    { id: 'vault', title: 'A vault with Azure RBAC', caption: '{{vaultName}} uses Azure RBAC. You add the value as Key Vault Secrets Officer, typed into the portal.', actions: [{ do: 'packet', edge: 'add', label: '{{itemName}}' }, { do: 'badge', target: 'vault', text: 'RBAC', tone: 'ok', sticky: true }] },
    { id: 'identity', title: 'The app gets its own identity', caption: '{{appName}} has a system-assigned managed identity with read-only access to the vault. There’s no credential to store.', actions: [{ do: 'show', target: ['app', 'mi', 'owns'] }, { do: 'badge', target: 'mi', text: 'read only', tone: 'ok' }] },
    { id: 'reference', title: 'The setting points at the vault', caption: '{{settingName}} holds a Key Vault reference. App Service reads the value as the identity and hands it to the app.', actions: [{ do: 'show', target: ['read', 'deliver'] }, { do: 'packet', edge: 'read', label: 'get' }, { do: 'packet', edge: 'deliver', label: 'value', colour: 'lime', at: 900 }] },
    { id: 'rotate', title: 'Rotation without code changes', caption: 'A new version in the vault is picked up within 24 hours, or straight away after a restart.', actions: [{ do: 'badge', target: 'vault', text: 'new version', tone: 'ok', sticky: true }, { do: 'packet', edge: 'deliver', label: 'v2', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['azure-managed-identity-key-vault'] },
}
