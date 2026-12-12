import type { Scene } from '../types'

/**
 * No. 119 (handoff part 2 §3.8): adversary-in-the-middle phishing and token theft, from the defender's side. A proxy
 * relays the real sign-in, MFA included, and keeps the session cookie; the cookie is replayed; then the controls that
 * break it: phishing-resistant MFA, compliant-device Conditional Access, token protection, risk detection and
 * session revocation. No attack tooling or instructions; names are fictional.
 */
export const aitmPhishingTokenTheft: Scene = {
  slug: 'aitm-phishing-token-theft',
  title: 'Adversary-in-the-middle phishing and token theft',
  summary: 'How adversary-in-the-middle phishing gets past ordinary MFA by relaying the real sign-in and stealing the session cookie, and the defences that stop it: phishing-resistant MFA, device checks, token protection and fast revocation.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Priya', sublabel: 'clicks a link in an email', x: 20, y: 250, w: 190, h: 90 },
    { id: 'proxy', kind: 'archimate:node', label: 'Attacker’s relay', sublabel: 'look-alike domain', x: 330, y: 250, w: 220, h: 90 },
    { id: 'idp', kind: 'archimate:application-component', label: 'Real sign-in page', sublabel: 'Microsoft Entra ID', x: 680, y: 250, w: 220, h: 90 },
    { id: 'cookie', kind: 'archimate:data-object', label: 'Session cookie', x: 330, y: 470, w: 220, h: 80, hidden: true },
    { id: 'mail', kind: 'archimate:application-component', label: 'Mailbox', sublabel: 'Exchange Online', x: 980, y: 250, w: 200, h: 90 },
    { id: 'att', kind: 'archimate:business-actor', label: 'Attacker’s browser', x: 680, y: 470, w: 220, h: 80, hidden: true },
  ],
  edges: [
    { id: 'u-p', from: 'user', to: 'proxy', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p-i', from: 'proxy', to: 'idp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'relayed' },
    { id: 'i-m', from: 'idp', to: 'mail', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p-c', from: 'proxy', to: 'cookie', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'c-a', from: 'cookie', to: 'att', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'a-m', from: 'att', to: 'mail', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', text: 'replay', hidden: true },
  ],
  steps: [
    {
      id: 'lure', title: 'A link to a look-alike page',
      caption: 'Priya gets a convincing email and clicks the link. It opens a page on a look-alike domain that shows Contoso’s real sign-in page, because it is fetching it live.',
      actions: [{ do: 'packet', edge: 'u-p', label: 'click', colour: 'rose' }],
    },
    {
      id: 'relay', title: 'Everything is relayed',
      caption: 'The relay sits in the middle, passing Priya’s username and password to the real sign-in service and the real responses back to her. To Priya, it looks normal.',
      actions: [{ do: 'packet', edge: 'u-p', label: 'password' }, { do: 'packet', edge: 'p-i', label: 'password', at: 800 }],
    },
    {
      id: 'mfa', title: 'MFA is relayed too',
      caption: 'Entra ID asks for MFA, and Priya approves it on her phone or types a code. The relay just passes it through. A code or push approval proves Priya is there, not that she is on the real site.',
      actions: [{ do: 'packet', edge: 'p-i', label: 'MFA prompt', reverse: true }, { do: 'packet', edge: 'u-p', label: 'MFA prompt', reverse: true, at: 800 }, { do: 'packet', edge: 'p-i', label: 'MFA approved', at: 1600 }],
    },
    {
      id: 'steal', title: 'The session cookie is kept',
      caption: 'Sign-in succeeds and Entra ID issues a session cookie. It goes back through the relay, which keeps a copy. That cookie is now as good as Priya’s password and MFA together.',
      actions: [{ do: 'show', target: ['cookie', 'p-c'] }, { do: 'packet', edge: 'p-i', label: 'cookie', reverse: true, colour: 'rose', at: 300 }, { do: 'packet', edge: 'p-c', label: 'copy', colour: 'rose', at: 1000 }],
    },
    {
      id: 'replay', title: 'The cookie is replayed',
      caption: 'The attacker loads the cookie into their own browser and opens Priya’s mailbox without signing in, often adding inbox rules or sending invoice fraud emails to her contacts.',
      actions: [{ do: 'show', target: ['att', 'c-a', 'a-m'] }, { do: 'packet', edge: 'c-a', at: 300 }, { do: 'packet', edge: 'a-m', label: 'replay', colour: 'rose', at: 900 }, { do: 'badge', target: 'mail', text: 'Accessed', tone: 'fail', at: 1600 }],
    },
    {
      id: 'fido', title: 'Defence: phishing-resistant MFA',
      caption: 'Passkeys, FIDO2 security keys, Windows Hello for Business and certificates are bound to the real domain. On the relay’s domain they offer nothing to relay, so the sign-in fails at step one.',
      actions: [{ do: 'hide', target: ['att', 'c-a', 'a-m', 'cookie', 'p-c'] }, { do: 'badge', target: 'proxy', text: 'Passkey won’t work here', tone: 'ok', at: 300 }],
    },
    {
      id: 'device', title: 'Defence: device and token checks',
      caption: 'Conditional Access that requires a compliant or joined device refuses a session from the attacker’s machine. Token protection binds sign-in tokens to the device they were issued to, where supported.',
      actions: [{ do: 'badge', target: 'mail', text: 'Unknown device: blocked', tone: 'ok' }],
    },
    {
      id: 'detect', title: 'Detect and revoke',
      caption: 'Sign-in risk detections flag the odd location, and continuous access evaluation helps revocation take effect quickly. Responders revoke sessions, reset credentials and remove any inbox rules the attacker added.',
      actions: [{ do: 'highlight', target: ['idp', 'mail'], colour: 'cyan', pulse: true }],
    },
  ],
  transcript: 'Adversary-in-the-middle phishing as described by Microsoft’s threat intelligence reporting and CISA’s guidance on phishing-resistant MFA: a relay proxying the legitimate sign-in, session cookie theft and replay, and the mitigations of phishing-resistant authentication, Conditional Access device requirements, token protection, risk-based detection, continuous access evaluation and session revocation. Defensive explanation only, in our own words; names are fictional.',
  related: { tools: ['phishing-triage-checklist', 'conditional-access-planner', 'incident-response-playbooks', 'email-header-analyzer'], articles: ['incident-response-first-hour-m365-phishing-ransomware', 'identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['passkeys-webauthn', 'mfa-number-matching', 'intune-compliance-conditional-access'] },
}
