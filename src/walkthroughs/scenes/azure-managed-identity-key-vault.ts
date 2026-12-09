import type { Scene } from '../types'

/**
 * No. 90 (handoff part 2 §3.4): a managed identity token flow to Azure Key Vault. System-assigned vs user-assigned
 * identities, the local identity endpoint, an Entra ID token for the vault audience, a bearer call to Key Vault,
 * the Key Vault Secrets User role, SDK credential chains, and network lockdown. Official Azure icons; names are
 * fictional.
 */
const N = { w: 160, h: 110 }
export const azureManagedIdentityKeyVault: Scene = {
  slug: 'azure-managed-identity-key-vault',
  title: 'Managed identity token flow to Key Vault',
  summary: 'How an Azure app reads a secret from Key Vault with no password in its code: a managed identity, a token from the local identity endpoint and Microsoft Entra ID, a bearer call to Key Vault and an RBAC check.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'app', kind: 'azure:app-service', label: 'payroll web app', x: 60, y: 250, ...N },
    { id: 'mi', kind: 'azure:managed-identity', label: 'System-assigned identity', x: 60, y: 460, w: 170, h: 120, hidden: true },
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'issues tokens', x: 520, y: 40, w: 180, h: 80 },
    { id: 'kv', kind: 'azure:key-vault', label: 'kv-payroll', sublabel: 'RBAC permission model', x: 960, y: 250, ...N },
    { id: 'secret', kind: 'azure:key-vault', label: 'Secret: sql-connection', x: 960, y: 460, ...N, hidden: true },
  ],
  edges: [
    { id: 'app-e', from: 'app', to: 'entra', kind: 'net:flow', fromSide: 'top', toSide: 'left', text: 'via local endpoint' },
    { id: 'app-kv', from: 'app', to: 'kv', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'mi-app', from: 'mi', to: 'app', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'kv-s', from: 'kv', to: 'secret', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'The secret-zero problem',
      caption: 'The payroll app needs a database connection string from Key Vault. But to call Key Vault it would need a credential, and storing that credential in config just moves the secret.',
      actions: [{ do: 'highlight', target: 'app', colour: 'amber' }],
    },
    {
      id: 'identity', title: 'Turn on a managed identity',
      caption: 'A system-assigned identity is created in Microsoft Entra ID with the app and deleted with it. A user-assigned identity is a separate resource that several apps can share. Azure manages the credential; you never see it.',
      actions: [{ do: 'show', target: 'mi' }, { do: 'draw', edge: 'mi-app', at: 300 }, { do: 'highlight', target: 'mi', colour: 'violet', at: 600 }],
    },
    {
      id: 'request', title: 'Ask the local endpoint for a token',
      caption: 'The app asks a local identity endpoint for a token for Key Vault (resource https://vault.azure.net). App Service provides IDENTITY_ENDPOINT; VMs use the instance metadata service at 169.254.169.254.',
      actions: [{ do: 'packet', edge: 'app-e', label: 'token for vault.azure.net' }],
    },
    {
      id: 'token', title: 'Entra ID issues an access token',
      caption: 'Behind the endpoint, Azure authenticates the identity to Entra ID, which returns a short-lived access token for the vault audience. The app only ever handles the token.',
      actions: [{ do: 'packet', edge: 'app-e', label: 'access token', reverse: true, colour: 'violet' }, { do: 'badge', target: 'app', text: 'Token, not a password', tone: 'ok', at: 1100 }],
    },
    {
      id: 'call', title: 'Call Key Vault with the token',
      caption: 'The app requests the secret over HTTPS with the token in the Authorization header as a bearer token.',
      actions: [{ do: 'packet', edge: 'app-kv', label: 'GET secret + bearer token' }],
    },
    {
      id: 'rbac', title: 'Key Vault checks the role',
      caption: 'Key Vault validates the token and checks Azure RBAC. The identity has Key Vault Secrets User on this vault, which allows reading secret values but not changing them.',
      actions: [{ do: 'show', target: 'secret' }, { do: 'draw', edge: 'kv-s', at: 300 }, { do: 'badge', target: 'kv', text: 'Key Vault Secrets User', tone: 'ok', at: 700 }],
    },
    {
      id: 'value', title: 'The secret comes back',
      caption: 'The value returns to the app. In code, Azure SDKs do all of this with DefaultAzureCredential or ManagedIdentityCredential, caching the token and renewing it before it expires.',
      actions: [{ do: 'packet', edge: 'app-kv', label: 'secret value', reverse: true, colour: 'lime' }],
    },
    {
      id: 'lock', title: 'Lock the vault down',
      caption: 'Give each identity only the roles and vaults it needs, restrict the vault with its firewall or a private endpoint, and better still, use managed identity straight to the database so there is no connection string at all.',
      actions: [{ do: 'highlight', target: ['kv', 'mi'], colour: 'cyan' }],
    },
  ],
  transcript: 'Managed identities for Azure resources (system-assigned and user-assigned), the App Service identity endpoint and the Azure Instance Metadata Service, Microsoft Entra access tokens for the https://vault.azure.net audience, Azure Key Vault’s Azure RBAC permission model and the Key Vault Secrets User role, and the Azure SDK credential classes, as documented by Microsoft. Explained in our own words with official Azure icons; names are fictional.',
  related: { tools: ['entra-role-finder', 'secrets-scanner', 'jwt-decoder'], articles: ['finding-secrets-in-code-and-logs', 'decode-jwt-entra-id-claims'], walkthroughs: ['aws-cross-account-sts', 'openid-connect-tokens', 'private-endpoint-dns'] },
}
