import type { Scene } from '../types'

/**
 * No. 117 (handoff part 2 §3.7): single sign-on into Oracle Fusion with Microsoft Entra ID over SAML 2.0. Fusion as
 * the service provider and Entra ID as the identity provider, exchanging metadata, the NameID matching the Fusion
 * user name, an SP-initiated sign-in with Conditional Access, the signed assertion posted to Fusion, users needing to
 * exist in Fusion, and keeping a local administrator sign-in. ArchiMate; names are fictional.
 */
export const fusionSsoEntra: Scene = {
  slug: 'fusion-sso-entra',
  title: 'SSO into Oracle Fusion with Entra ID',
  summary: 'How single sign-on into Oracle Fusion with Microsoft Entra ID works over SAML: exchanging metadata, matching the user name, the sign-in redirect with MFA, the signed assertion, and why users must still exist in Fusion.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Priya', sublabel: 'opens the Fusion URL', x: 20, y: 250, w: 190, h: 90 },
    { id: 'fusion', kind: 'archimate:application-component', label: 'Oracle Fusion', sublabel: 'service provider', x: 400, y: 250, w: 220, h: 100 },
    { id: 'entra', kind: 'archimate:application-component', label: 'Microsoft Entra ID', sublabel: 'identity provider', x: 860, y: 250, w: 220, h: 100 },
    { id: 'meta', kind: 'archimate:artifact', label: 'SAML metadata', sublabel: 'URLs and signing certificates', x: 620, y: 40, w: 220, h: 90, hidden: true },
    { id: 'ca', kind: 'archimate:constraint', label: 'Conditional Access', sublabel: 'MFA, compliant device', x: 860, y: 460, w: 220, h: 90, hidden: true },
    { id: 'fuser', kind: 'archimate:data-object', label: 'Fusion user: priya.shah@contoso.com', sublabel: 'with roles', x: 400, y: 460, w: 220, h: 90, hidden: true },
    { id: 'admin', kind: 'archimate:business-role', label: 'Local admin sign-in', sublabel: 'kept for emergencies', x: 20, y: 460, w: 190, h: 90, hidden: true },
  ],
  edges: [
    { id: 'u-f', from: 'user', to: 'fusion', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'f-e', from: 'fusion', to: 'entra', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'via the browser' },
    { id: 'm-f', from: 'meta', to: 'fusion', kind: 'archimate:association', fromSide: 'left', toSide: 'top', hidden: true },
    { id: 'm-e', from: 'meta', to: 'entra', kind: 'archimate:association', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'e-ca', from: 'entra', to: 'ca', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'f-u', from: 'fusion', to: 'fuser', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'match NameID', hidden: true },
  ],
  steps: [
    {
      id: 'roles', title: 'Two sides of SAML',
      caption: 'In SAML 2.0 single sign-on, Oracle Fusion is the service provider and Microsoft Entra ID is the identity provider. Entra ID proves who the user is; Fusion trusts it and decides what they can do.',
      actions: [{ do: 'highlight', target: ['fusion', 'entra'], colour: 'violet' }],
    },
    {
      id: 'metadata', title: 'Exchange metadata',
      caption: 'Entra ID has an Oracle Fusion ERP app in its gallery. Each side imports the other’s metadata: sign-in and response URLs, entity IDs and signing certificates. In Fusion this is done in the Security Console’s single sign-on configuration.',
      actions: [{ do: 'show', target: ['meta', 'm-f', 'm-e'] }],
    },
    {
      id: 'nameid', title: 'Agree on the user name',
      caption: 'The assertion’s NameID, often the user principal name or email, must match the user name in Fusion exactly. Mismatches here are the most common reason SSO fails for some users.',
      actions: [{ do: 'show', target: ['fuser', 'f-u'] }, { do: 'badge', target: 'fuser', text: 'Must match exactly', tone: 'warn', at: 400 }],
    },
    {
      id: 'redirect', title: 'Sign-in starts at Fusion',
      caption: 'Priya opens the Fusion URL and chooses company single sign-on. Fusion sends her browser to Entra ID with a SAML authentication request.',
      actions: [{ do: 'packet', edge: 'u-f', label: 'open Fusion' }, { do: 'packet', edge: 'f-e', label: 'AuthnRequest', at: 900 }],
    },
    {
      id: 'auth', title: 'Entra ID signs her in',
      caption: 'Entra ID signs Priya in, and Conditional Access applies its policies, such as MFA and a compliant device, so Fusion gets the same protection as Microsoft 365.',
      actions: [{ do: 'show', target: ['ca', 'e-ca'] }, { do: 'badge', target: 'ca', text: 'MFA passed', tone: 'ok', at: 500 }],
    },
    {
      id: 'assert', title: 'A signed assertion comes back',
      caption: 'Entra ID returns a signed SAML response through the browser to Fusion’s assertion consumer URL. Fusion checks the signature with the certificate from the metadata and finds the matching user.',
      actions: [{ do: 'packet', edge: 'f-e', label: 'signed assertion', reverse: true, colour: 'lime' }, { do: 'packet', edge: 'f-u', label: 'priya.shah@…', at: 900 }, { do: 'packet', edge: 'u-f', label: 'signed in', reverse: true, colour: 'lime', at: 1500 }],
    },
    {
      id: 'users', title: 'SSO doesn’t create users',
      caption: 'SSO only proves identity. The user and their roles must already exist in Fusion, usually created from HCM or provisioned. Someone with an Entra account but no Fusion user can’t get in.',
      actions: [{ do: 'highlight', target: 'fuser', colour: 'amber' }],
    },
    {
      id: 'admin', title: 'Keep a way in',
      caption: 'Keep at least one Fusion administrator able to sign in with Fusion credentials, and test SSO with a few users before enabling it for everyone, so a certificate expiry can’t lock everyone out.',
      actions: [{ do: 'show', target: 'admin' }, { do: 'badge', target: 'admin', text: 'Test, then enable', tone: 'ok', at: 400 }],
    },
  ],
  transcript: 'Single sign-on between Oracle Fusion Cloud Applications and Microsoft Entra ID using SAML 2.0, as documented by Oracle (Security Console single sign-on configuration) and Microsoft (the Oracle Fusion ERP gallery application tutorial): service and identity provider roles, metadata exchange, NameID matching the Fusion user name, SP-initiated sign-in, Conditional Access, signed assertions, user provisioning, and keeping local administrator access. Explained in our own words; names are fictional.',
  related: { tools: ['conditional-access-planner', 'jml-access-checklist'], articles: ['identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['saml-single-sign-on', 'fusion-security-model', 'conditional-access-evaluation'] },
}
