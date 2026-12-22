import type { Source } from './kit/sources'

/** JWT decoding and claim explanations. Decoding only: the signature is not verified. */

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['RFC 7519 (JWT)', 'RFC 7518 (algorithms)', 'RFC 9864 (Ed25519, Ed448)']
export const SOURCES: Source[] = [
  { label: 'JOSE algorithms (IANA)', url: 'https://www.iana.org/assignments/jose/jose.xhtml' },
  { label: 'Entra ID access token claims', url: 'https://learn.microsoft.com/entra/identity-platform/access-token-claims-reference' },
]

export type Decoded = {
  header: Record<string, unknown>
  payload: Record<string, unknown>
  signature: string
  kind: 'jws' | 'jwe'
}

export function b64urlDecode(s: string): string {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')
  const bin = atob(b64)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function decodeJwt(raw: string): { ok: true; jwt: Decoded } | { ok: false; error: string } {
  const token = raw.trim().replace(/^Bearer\s+/i, '').replace(/^["']|["']$/g, '')
  if (!token) return { ok: false, error: 'Paste a token' }
  const parts = token.split('.')
  if (parts.length === 5) return { ok: false, error: 'This is an encrypted token (JWE). Only the recipient, who holds the key, can read it.' }
  if (parts.length !== 3) return { ok: false, error: `A JWT has three parts separated by dots; this has ${parts.length}.` }
  try {
    const header = JSON.parse(b64urlDecode(parts[0]))
    const payload = JSON.parse(b64urlDecode(parts[1]))
    if (typeof header !== 'object' || typeof payload !== 'object' || !header || !payload) throw new Error('not objects')
    return { ok: true, jwt: { header, payload, signature: parts[2], kind: 'jws' } }
  } catch {
    return { ok: false, error: 'The header or payload isn’t valid Base64url-encoded JSON.' }
  }
}

export const CLAIMS: Record<string, string> = {
  iss: 'Issuer: who created and signed the token',
  sub: 'Subject: the user or app the token is about',
  aud: 'Audience: the API or app the token is meant for',
  exp: 'Expires at',
  nbf: 'Not valid before',
  iat: 'Issued at',
  jti: 'Unique token ID (used to stop replay)',
  azp: 'Authorised party: the client app that requested the token',
  scope: 'Scopes (permissions) granted',
  scp: 'Delegated permissions (Entra ID)',
  roles: 'App roles or application permissions',
  groups: 'Group IDs the user belongs to',
  tid: 'Tenant ID (Entra ID)',
  oid: 'Object ID of the user or service principal (Entra ID)',
  upn: 'User principal name',
  preferred_username: 'Sign-in name',
  name: 'Display name',
  email: 'Email address',
  appid: 'Client app ID (Entra ID v1.0 tokens; azp in v2.0)',
  appidacr: 'How the app authenticated: 0 public, 1 secret, 2 certificate (Entra ID v1.0 tokens)',
  azpacr: 'How the app authenticated: 0 public, 1 secret, 2 certificate (Entra ID v2.0 tokens)',
  idp: 'Identity provider that authenticated the user',
  amr: 'Authentication methods used (e.g. pwd, mfa)',
  acr: 'Authentication context class',
  ver: 'Token version',
  nonce: 'Value that ties the token to a sign-in request',
  sid: 'Session ID',
  auth_time: 'When the user authenticated',
  wids: 'Entra directory role template IDs held by the user',
  hd: 'Google Workspace domain',
  client_id: 'Client app ID',
  cid: 'Client ID (Okta)',
  uti: 'Unique token identifier, like jti (Entra ID)',
  unique_name: 'Name to display only, not to identify the user (Entra ID v1.0 tokens)',
  acrs: 'Conditional Access authentication contexts the token satisfies (Entra ID)',
  hasgroups: 'The user is in at least one group: ask Microsoft Graph for the list (Entra ID)',
  idtyp: 'Token type: “app” for an app-only token (Entra ID, optional)',
  rh: 'Internal to Entra ID: ignore it',
  aio: 'Internal to Entra ID: ignore it',
  xms_cc: 'Client capabilities (Entra ID)',
}

export const ALG_NOTES: Record<string, string> = {
  none: 'Unsigned token. Never accept it: IANA lists it as deprecated.',
  HS256: 'Shared-secret signature (HMAC). Anyone who can verify it can also forge it.',
  HS384: 'Shared-secret signature (HMAC).',
  HS512: 'Shared-secret signature (HMAC).',
  RS256: 'RSA signature: verify with the issuer’s public key (JWKS).',
  RS384: 'RSA signature: verify with the issuer’s public key (JWKS).',
  RS512: 'RSA signature: verify with the issuer’s public key (JWKS).',
  PS256: 'RSA-PSS signature: verify with the issuer’s public key.',
  PS384: 'RSA-PSS signature: verify with the issuer’s public key.',
  PS512: 'RSA-PSS signature: verify with the issuer’s public key.',
  ES256: 'Elliptic-curve signature (P-256): verify with the issuer’s public key.',
  ES384: 'Elliptic-curve signature (P-384): verify with the issuer’s public key.',
  ES512: 'Elliptic-curve signature (P-521): verify with the issuer’s public key.',
  ES256K: 'Elliptic-curve signature (secp256k1): verify with the issuer’s public key.',
  'ML-DSA-44': 'Post-quantum signature (FIPS 204, RFC 9964): verify with the issuer’s public key.',
  'ML-DSA-65': 'Post-quantum signature (FIPS 204, RFC 9964): verify with the issuer’s public key.',
  'ML-DSA-87': 'Post-quantum signature (FIPS 204, RFC 9964): verify with the issuer’s public key.',
  Ed25519: 'Ed25519 signature: verify with the issuer’s public key.',
  Ed448: 'Ed448 signature: verify with the issuer’s public key.',
  EdDSA: 'Ed25519 or Ed448 signature: verify with the issuer’s public key. RFC 9864 (2025) deprecated this name; new tokens should say Ed25519 or Ed448.',
}

const TIME_CLAIMS = ['exp', 'nbf', 'iat', 'auth_time']
export const isTimeClaim = (k: string) => TIME_CLAIMS.includes(k)

export type Timing = { state: 'valid' | 'expired' | 'not-yet' | 'no-expiry'; text: string; lifetimeMin?: number }

export function timing(p: Record<string, unknown>, now = Date.now() / 1000): Timing {
  const exp = typeof p.exp === 'number' ? p.exp : undefined
  const nbf = typeof p.nbf === 'number' ? p.nbf : undefined
  const iat = typeof p.iat === 'number' ? p.iat : undefined
  const lifetimeMin = exp && (iat ?? nbf) ? Math.round((exp - (iat ?? nbf)!) / 60) : undefined
  if (nbf && now < nbf) return { state: 'not-yet', text: `Not valid for another ${ago(nbf - now)}`, lifetimeMin }
  if (exp === undefined) return { state: 'no-expiry', text: 'No expiry (exp) claim: this token never expires', lifetimeMin }
  if (now >= exp) return { state: 'expired', text: `Expired ${ago(now - exp)} ago`, lifetimeMin }
  return { state: 'valid', text: `Valid for another ${ago(exp - now)}`, lifetimeMin }
}

export function ago(sec: number): string {
  const s = Math.abs(Math.round(sec))
  if (s < 90) return `${s} seconds`
  if (s < 5400) return `${Math.round(s / 60)} minutes`
  if (s < 172800) return `${Math.round(s / 3600)} hours`
  return `${Math.round(s / 86400)} days`
}

export function warningsFor(j: Decoded, now = Date.now() / 1000): string[] {
  const w: string[] = []
  const alg = String(j.header.alg ?? '')
  if (alg.toLowerCase() === 'none') w.push('alg is "none": the token isn’t signed and must be rejected.')
  const t = timing(j.payload, now)
  if (t.state === 'no-expiry') w.push('No exp claim: the token is valid forever unless the API checks something else.')
  if (t.lifetimeMin && t.lifetimeMin > 24 * 60) w.push(`Long lifetime (${Math.round(t.lifetimeMin / 60)} hours). Access tokens are usually 1 hour or less.`)
  if (!j.payload.aud) w.push('No aud claim: an API can’t tell whether the token was meant for it.')
  return w
}
