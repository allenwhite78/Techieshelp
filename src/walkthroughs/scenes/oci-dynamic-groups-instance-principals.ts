import type { Scene } from '../types'

/**
 * No. 104 (handoff part 2 §3.6): OCI dynamic groups and instance principals. A matching rule puts instances in a
 * dynamic group, a policy grants the dynamic group access, the instance gets automatically rotated credentials from
 * the instance metadata service, the SDK signs requests with them, and resource principals do the same for
 * Functions. ArchiMate (no vendor icons); OCIDs are shortened placeholders.
 */
export const ociDynamicGroupsInstancePrincipals: Scene = {
  slug: 'oci-dynamic-groups-instance-principals',
  title: 'OCI dynamic groups and instance principals',
  summary: 'How code on an Oracle Cloud instance calls OCI services with no stored API keys: a dynamic group with a matching rule, a policy for that group, short-lived certificates from the instance metadata service, and signed requests.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'comp', kind: 'archimate:grouping', label: 'Compartment: Apps:Payroll', x: 20, y: 150, w: 420, h: 440 }],
  nodes: [
    { id: 'vm', kind: 'archimate:device', label: 'Instance: payroll-app', sublabel: 'runs the OCI SDK', x: 80, y: 240, w: 300, h: 90 },
    { id: 'imds', kind: 'archimate:technology-service', label: 'Instance metadata service', sublabel: '169.254.169.254', x: 80, y: 440, w: 300, h: 90, hidden: true },
    { id: 'dg', kind: 'archimate:business-role', label: 'Dynamic group: payroll-instances', sublabel: 'ALL {instance.compartment.id = ‘…payroll’}', x: 470, y: 20, w: 330, h: 100, hidden: true },
    { id: 'pol', kind: 'archimate:constraint', label: 'Allow dynamic-group payroll-instances to read secret-bundles in compartment Apps:Payroll', x: 850, y: 20, w: 330, h: 110, hidden: true },
    { id: 'iam', kind: 'archimate:application-component', label: 'OCI IAM', x: 560, y: 240, w: 200, h: 90 },
    { id: 'vault', kind: 'archimate:application-component', label: 'Vault: payroll secrets', x: 920, y: 240, w: 240, h: 90 },
  ],
  edges: [
    { id: 'dg-pol', from: 'pol', to: 'dg', kind: 'archimate:association', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'vm-dg', from: 'vm', to: 'dg', kind: 'archimate:assignment', fromSide: 'top', toSide: 'left', text: 'matches', hidden: true },
    { id: 'vm-imds', from: 'vm', to: 'imds', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'vm-v', from: 'vm', to: 'vault', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'signed request' },
    { id: 'v-iam', from: 'vault', to: 'iam', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', route: [[1040, 400], [660, 400]], text: 'authorise', hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'Keys on servers get stolen',
      caption: 'The payroll app needs its database password from OCI Vault. Putting a user’s API signing key on the server would work, but keys on disk get copied, shared and forgotten.',
      actions: [{ do: 'highlight', target: 'vm', colour: 'amber' }],
    },
    {
      id: 'dg', title: 'A dynamic group of instances',
      caption: 'A dynamic group has matching rules instead of members. This rule includes every instance in the Payroll compartment, so new instances join automatically and deleted ones drop out.',
      actions: [{ do: 'show', target: 'dg' }, { do: 'draw', edge: 'vm-dg', at: 400 }, { do: 'packet', edge: 'vm-dg', label: 'in group', at: 700 }],
    },
    {
      id: 'policy', title: 'Grant the dynamic group access',
      caption: 'A policy gives the dynamic group exactly what the app needs: read secret bundles in its own compartment, and nothing else. The instance is now a principal in its own right.',
      actions: [{ do: 'show', target: ['pol', 'dg-pol'] }, { do: 'highlight', target: 'pol', colour: 'lime', at: 400 }],
    },
    {
      id: 'imds', title: 'Credentials from the metadata service',
      caption: 'The SDK, set to use instance principals, gets a short-lived certificate from the instance metadata service and swaps it with OCI IAM for a security token. These are rotated automatically; nothing is stored by you.',
      actions: [{ do: 'show', target: 'imds' }, { do: 'draw', edge: 'vm-imds', at: 300 }, { do: 'packet', edge: 'vm-imds', label: 'certificate', reverse: true, colour: 'violet', at: 600 }],
    },
    {
      id: 'call', title: 'A signed request to Vault',
      caption: 'The app requests the secret. The SDK signs the request with the instance’s credentials, just as it would with a user’s API key.',
      actions: [{ do: 'packet', edge: 'vm-v', label: 'GetSecretBundle' }],
    },
    {
      id: 'authorise', title: 'IAM checks the policy',
      caption: 'OCI IAM identifies the caller as an instance in the payroll-instances dynamic group, finds the policy allowing read secret-bundles in that compartment, and allows it.',
      actions: [{ do: 'draw', edge: 'v-iam' }, { do: 'packet', edge: 'v-iam', label: 'allowed?', at: 300 }, { do: 'badge', target: 'iam', text: 'Allowed', tone: 'ok', at: 1200 }, { do: 'packet', edge: 'vm-v', label: 'secret', reverse: true, colour: 'lime', at: 1500 }],
    },
    {
      id: 'resource', title: 'Resource principals for Functions',
      caption: 'Functions and other services use resource principals the same way: a dynamic group rule such as resource.type = ‘fnfunc’ plus a policy. Keep rules narrow, since anything matching gets the access.',
      actions: [{ do: 'highlight', target: 'dg', colour: 'cyan', pulse: true }],
    },
  ],
  transcript: 'OCI dynamic groups and instance principals as documented by Oracle: matching rules such as instance.compartment.id, policies that name a dynamic group, certificates from the instance metadata service exchanged for security tokens and rotated automatically, requests signed by the SDK, and resource principals for OCI Functions. Drawn in ArchiMate rather than vendor icons; OCIDs are placeholders.',
  related: { tools: ['iam-blueprint-generator', 'secrets-scanner'], articles: ['finding-secrets-in-code-and-logs'], walkthroughs: ['oci-iam-policy-evaluation', 'azure-managed-identity-key-vault', 'aws-cross-account-sts'] },
}
