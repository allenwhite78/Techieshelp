import type { Scene } from '../types'

/**
 * No. 127 (handoff part 2 §3.8): secrets management and rotation. A central secrets manager, workload identity
 * instead of a stored credential, secrets read at runtime, dynamic database credentials with a lease that expire on
 * their own, rotating a static secret with two overlapping credentials, audit, and scanning for leaked secrets.
 * Vendor-neutral; names are fictional.
 */
export const secretsManagementRotation: Scene = {
  slug: 'secrets-management-rotation',
  title: 'Secrets management and rotation',
  summary: 'How applications should get passwords and keys: from a central secrets manager using their own identity, ideally as short-lived credentials made on demand, with zero-downtime rotation for the ones that must stay static.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'repo', kind: 'archimate:artifact', label: 'Git repository', sublabel: 'no secrets in code', x: 20, y: 60, w: 200, h: 90 },
    { id: 'app', kind: 'archimate:application-component', label: 'Orders service', sublabel: 'workload identity', x: 20, y: 270, w: 200, h: 90 },
    { id: 'vault', kind: 'archimate:application-component', label: 'Secrets manager', sublabel: 'policies, leases, audit', x: 420, y: 260, w: 240, h: 110 },
    { id: 'db', kind: 'archimate:system-software', label: 'Orders database', x: 880, y: 260, w: 220, h: 110 },
    { id: 'dyn', kind: 'archimate:artifact', label: 'User v-orders-7f3a', sublabel: 'lease: 1 hour', x: 880, y: 470, w: 220, h: 90, hidden: true },
    { id: 'api', kind: 'archimate:application-component', label: 'Payment provider API', sublabel: 'key A and key B', x: 880, y: 60, w: 220, h: 90, hidden: true },
    { id: 'scan', kind: 'archimate:application-function', label: 'Secret scanning', sublabel: 'blocks keys in commits', x: 270, y: 60, w: 200, h: 90, hidden: true },
  ],
  edges: [
    { id: 'a-v', from: 'app', to: 'vault', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'v-db', from: 'vault', to: 'db', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'create user', hidden: true },
    { id: 'db-dyn', from: 'db', to: 'dyn', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'a-db', from: 'app', to: 'db', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', route: [[120, 595], [860, 595], [860, 315]], text: 'connect with short-lived user', hidden: true },
    { id: 'v-api', from: 'vault', to: 'api', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', text: 'rotate', hidden: true },
    { id: 'r-s', from: 'repo', to: 'scan', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'Secrets in the wrong places',
      caption: 'Passwords and API keys end up in code, config files, CI variables and chat. Each copy is a leak waiting to happen, and nobody knows where they all are when one needs changing.',
      actions: [{ do: 'highlight', target: 'repo', colour: 'rose' }],
    },
    {
      id: 'central', title: 'One place, read at runtime',
      caption: 'A secrets manager stores secrets encrypted, with policies saying which workload may read which secret. The orders service reads what it needs when it starts, rather than having it baked in.',
      actions: [{ do: 'highlight', target: 'vault', colour: 'violet' }, { do: 'packet', edge: 'a-v', label: 'read', at: 400 }],
    },
    {
      id: 'identity', title: 'Authenticate with an identity, not a secret',
      caption: 'The service proves who it is with its platform identity, such as a Kubernetes service account, a cloud managed identity or an IAM role, so there is no first secret to protect.',
      actions: [{ do: 'badge', target: 'app', text: 'Identity, no stored key', tone: 'ok' }],
    },
    {
      id: 'dynamic', title: 'Dynamic secrets',
      caption: 'Better still, the secrets manager creates a new database user just for this request, with a lease of one hour. When the lease ends, it deletes the user. A leaked credential soon stops working.',
      actions: [{ do: 'draw', edge: 'v-db' }, { do: 'packet', edge: 'v-db', label: 'create user', at: 300 }, { do: 'show', target: ['dyn', 'db-dyn'], at: 900 }, { do: 'packet', edge: 'a-v', label: 'user + password', reverse: true, colour: 'lime', at: 1200 }],
    },
    {
      id: 'use', title: 'Use it, then let it expire',
      caption: 'The service connects with its short-lived user. Each instance gets its own, so audit logs show exactly which instance did what, and revoking one doesn’t affect the others.',
      actions: [{ do: 'draw', edge: 'a-db' }, { do: 'packet', edge: 'a-db', label: 'connect', at: 300 }, { do: 'morph', target: 'dyn', to: { sublabel: 'lease expired: deleted' }, at: 1500 }],
    },
    {
      id: 'rotate', title: 'Rotating a static secret',
      caption: 'Some secrets can’t be dynamic, like a supplier’s API key. Rotate with two keys: create key B, switch the app to it, check it works, then revoke key A. There is never a moment with no valid key.',
      actions: [{ do: 'show', target: 'api' }, { do: 'draw', edge: 'v-api', at: 300 }, { do: 'packet', edge: 'v-api', label: 'switch to B', at: 600 }, { do: 'morph', target: 'api', to: { sublabel: 'key B active, key A revoked' }, at: 1300 }],
    },
    {
      id: 'scan', title: 'Catch leaks early',
      caption: 'Secret scanning on the repository and CI blocks commits containing keys. If one slips through, treat it as compromised: rotate it first, then remove it from history.',
      actions: [{ do: 'show', target: ['scan', 'r-s'] }, { do: 'badge', target: 'scan', text: 'Key blocked', tone: 'ok', at: 500 }],
    },
  ],
  transcript: 'Vendor-neutral secrets management practice as described in the OWASP Secrets Management Cheat Sheet and secrets manager documentation: central encrypted storage with access policies, workload identity authentication, runtime retrieval, dynamic secrets with leases, zero-downtime rotation with overlapping credentials, auditing and secret scanning. Explained in our own words; names are fictional.',
  related: { tools: ['secrets-scanner', 'iam-blueprint-generator', 'password-key-generator'], articles: ['finding-secrets-in-code-and-logs'], walkthroughs: ['azure-managed-identity-key-vault', 'oci-dynamic-groups-instance-principals', 'acme-certificate-automation'] },
}
