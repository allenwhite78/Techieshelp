import type { Scene } from '../types'

/**
 * No. 118 (handoff part 2 §3.8): passkeys and FIDO2 WebAuthn. Registration (a key pair scoped to the relying party
 * ID, the public key sent to the site), sign-in (challenge, local user verification, signature checked with the
 * stored public key), why a look-alike domain gets nothing, synced vs device-bound passkeys, and signing in with a
 * phone. W3C Web Authentication and FIDO Alliance; names are fictional.
 */
export const passkeysWebauthn: Scene = {
  slug: 'passkeys-webauthn',
  title: 'Passkeys and FIDO2 WebAuthn',
  summary: 'How passkeys replace passwords: a key pair made for one website, a private key that never leaves your device, a fingerprint or PIN that only unlocks it locally, and why a fake login page gets nothing it can use.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'dev', kind: 'archimate:grouping', label: 'Priya’s laptop', x: 20, y: 30, w: 560, h: 560 }],
  nodes: [
    { id: 'auth', kind: 'archimate:device', label: 'Authenticator', sublabel: 'platform or security key', x: 60, y: 90, w: 220, h: 90 },
    { id: 'priv', kind: 'archimate:artifact', label: 'Private key for login.contoso.com', sublabel: 'never leaves the authenticator', x: 60, y: 260, w: 220, h: 100, hidden: true },
    { id: 'uv', kind: 'archimate:business-actor', label: 'Fingerprint or PIN', sublabel: 'checked on the device', x: 60, y: 450, w: 220, h: 90, hidden: true },
    { id: 'browser', kind: 'archimate:application-component', label: 'Browser', sublabel: 'knows the real origin', x: 340, y: 260, w: 200, h: 100 },
    { id: 'site', kind: 'archimate:application-component', label: 'login.contoso.com', sublabel: 'relying party', x: 700, y: 260, w: 220, h: 100 },
    { id: 'pub', kind: 'archimate:data-object', label: 'Stored public key', sublabel: 'useless to a thief', x: 980, y: 260, w: 200, h: 100, hidden: true },
    { id: 'fake', kind: 'archimate:application-component', label: 'login-contoso.co', sublabel: 'look-alike phishing site', x: 700, y: 470, w: 220, h: 100, hidden: true },
  ],
  edges: [
    { id: 'b-s', from: 'browser', to: 'site', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'a-b', from: 'auth', to: 'browser', kind: 'archimate:flow', fromSide: 'right', toSide: 'top' },
    { id: 'a-p', from: 'auth', to: 'priv', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'u-p', from: 'uv', to: 'priv', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'unlocks', hidden: true },
    { id: 's-pub', from: 'site', to: 'pub', kind: 'archimate:access', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'b-f', from: 'browser', to: 'fake', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'Passwords can be phished',
      caption: 'A password, or a code typed from an app, can be entered on a fake site and replayed. Passkeys use public-key cryptography instead, built on the W3C WebAuthn standard and FIDO2.',
      actions: [{ do: 'highlight', target: 'site', colour: 'violet' }],
    },
    {
      id: 'register', title: 'Create a passkey',
      caption: 'To register, the site sends a challenge and its relying party ID, contoso.com. The authenticator makes a new key pair just for that site. The private key stays in the authenticator.',
      actions: [{ do: 'packet', edge: 'b-s', label: 'register', reverse: true }, { do: 'show', target: ['priv', 'a-p'], at: 800 }, { do: 'highlight', target: 'priv', colour: 'violet', at: 1000 }],
    },
    {
      id: 'public', title: 'Only the public key is sent',
      caption: 'The site receives the public key and a credential ID and stores them against Priya’s account. If the site’s database leaks, the public keys can’t be used to sign in anywhere.',
      actions: [{ do: 'show', target: ['pub', 's-pub'] }, { do: 'packet', edge: 'a-b', label: 'public key', at: 300 }, { do: 'packet', edge: 'b-s', label: 'public key', at: 900 }],
    },
    {
      id: 'challenge', title: 'Sign in: a fresh challenge',
      caption: 'Next time, the site sends a random challenge. The browser passes it to the authenticator together with the origin it is really talking to.',
      actions: [{ do: 'packet', edge: 'b-s', label: 'challenge', reverse: true }, { do: 'packet', edge: 'a-b', label: 'challenge + origin', reverse: true, at: 900 }],
    },
    {
      id: 'verify', title: 'Unlock with a fingerprint or PIN',
      caption: 'Priya touches the fingerprint reader. That check happens on the device and only unlocks the private key; her fingerprint is never sent to the site.',
      actions: [{ do: 'show', target: ['uv', 'u-p'] }, { do: 'packet', edge: 'u-p', label: 'unlock', at: 400 }],
    },
    {
      id: 'sign', title: 'Sign and verify',
      caption: 'The authenticator signs the challenge and a hash of the relying party ID. The site checks the signature with the stored public key. A valid signature proves possession of the private key.',
      actions: [{ do: 'packet', edge: 'a-b', label: 'signature' }, { do: 'packet', edge: 'b-s', label: 'signature', at: 800 }, { do: 'badge', target: 'site', text: 'Signature valid', tone: 'ok', at: 1500 }],
    },
    {
      id: 'phish', title: 'A fake site gets nothing',
      caption: 'On login-contoso.co the browser reports that origin, and no passkey exists for it, so there is nothing to sign and nothing to steal. This is why passkeys are called phishing-resistant.',
      actions: [{ do: 'show', target: ['fake', 'b-f'] }, { do: 'packet', edge: 'b-f', label: 'wrong origin', colour: 'rose', at: 400 }, { do: 'badge', target: 'fake', text: 'No passkey offered', tone: 'ok', at: 1200 }],
    },
    {
      id: 'kinds', title: 'Synced or device-bound',
      caption: 'Synced passkeys are backed up in a platform credential manager and work on your other devices. Device-bound passkeys, such as on a security key, never leave one device. A phone can also sign in on a nearby computer.',
      actions: [{ do: 'highlight', target: ['auth', 'priv'], colour: 'cyan' }],
    },
  ],
  transcript: 'WebAuthn as specified by the W3C (Web Authentication: An API for accessing Public Key Credentials) and FIDO2 and passkeys as described by the FIDO Alliance: key pairs scoped to a relying party ID, registration and authentication ceremonies, challenges, local user verification, origin binding, synced and device-bound passkeys, and cross-device sign-in. Explained in our own words; names are fictional.',
  related: { tools: ['jwt-decoder', 'conditional-access-planner'], articles: ['identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['mfa-number-matching', 'aitm-phishing-token-theft', 'oauth2-authorisation-code-pkce'] },
}
