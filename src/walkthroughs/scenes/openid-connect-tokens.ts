import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * OpenID Connect Core 1.0 on top of OAuth 2.0. Discovery via /.well-known/openid-configuration and jwks_uri.
 * ID token: JWT with iss, sub, aud (= client_id), exp, iat, nonce; meant for the client only.
 * Access token: audience is the resource API; clients should treat it as opaque (Microsoft Graph tokens are).
 */
export const openidConnectTokens: Scene = {
  slug: 'openid-connect-tokens',
  title: 'OpenID Connect: ID tokens vs access tokens',
  summary: 'How OpenID Connect adds sign-in on top of OAuth 2.0, and why the ID token is for the app while the access token is for the API.',
  category: 'identity-security',
  notation: 'sequence',
  canvas: { w: 1200, h: 640 },
  nodes: lifelines([{ id: 'browser', label: 'User’s browser' }, { id: 'app', label: 'Web app (client)' }, { id: 'op', label: 'OpenID provider' }, { id: 'api', label: 'API' }], 1200),
  edges: messages([
    ['discover', 'app', 'op', 'GET /.well-known/openid-configuration'],
    ['discover-rep', 'op', 'app', 'endpoints + jwks_uri', true],
    ['redirect', 'app', 'browser', '302 → /authorize', true],
    ['authorize', 'browser', 'op', 'scope=openid profile + nonce'],
    ['code', 'op', 'browser', 'redirect with code', true],
    ['code-app', 'browser', 'app', 'code'],
    ['token', 'app', 'op', 'POST /token'],
    ['tokens', 'op', 'app', 'id_token + access_token', true],
    ['call', 'app', 'api', 'Bearer access_token'],
    ['data', 'api', 'app', '200 OK', true],
  ], { y0: 128, step: 48 }),
  steps: [
    {
      id: 'why', title: 'OAuth says what, not who',
      caption: 'OAuth 2.0 gives an app permission to call an API, but it never tells the app who the user is. OpenID Connect adds that: a standard sign-in layer with a token made for the app itself.',
      actions: [{ do: 'highlight', target: ['app', 'op'] }],
    },
    {
      id: 'discovery', title: 'Discovery: find the endpoints and keys',
      caption: 'The app reads the provider’s discovery document. It lists the authorise and token endpoints and the jwks_uri, where the public keys for checking token signatures live. Keys rotate, so apps fetch them rather than hard-code them.',
      actions: [
        { do: 'draw', edge: 'discover' }, { do: 'packet', edge: 'discover', label: 'GET', at: 300 },
        { do: 'draw', edge: 'discover-rep', at: 1400 }, { do: 'packet', edge: 'discover-rep', label: 'config + keys', at: 1700 },
      ],
    },
    {
      id: 'authorize', title: 'Ask for sign-in with scope openid',
      caption: 'The app redirects Alex to the provider with scope openid (plus profile or email if needed) and a random nonce. The openid scope is what turns an OAuth request into a sign-in. The nonce will come back inside the ID token.',
      actions: [
        { do: 'draw', edge: 'redirect' }, { do: 'packet', edge: 'redirect', label: 'redirect', at: 300 },
        { do: 'draw', edge: 'authorize', at: 1400 }, { do: 'packet', edge: 'authorize', label: 'openid + nonce', colour: 'violet', at: 1700 },
      ],
    },
    {
      id: 'code', title: 'Sign in, get a code',
      caption: 'Alex signs in at the provider, which redirects back with an authorisation code, exactly as in plain OAuth. Modern apps use the code flow with PKCE, so no tokens travel through the browser’s address bar.',
      actions: [
        { do: 'badge', target: 'op', text: 'Alex signed in', tone: 'ok' },
        { do: 'draw', edge: 'code', at: 500 }, { do: 'packet', edge: 'code', label: 'code', colour: 'amber', at: 800 },
        { do: 'draw', edge: 'code-app', at: 1900 }, { do: 'packet', edge: 'code-app', label: 'code', colour: 'amber', at: 2200 },
      ],
    },
    {
      id: 'tokens', title: 'Two tokens come back',
      caption: 'The app swaps the code at the token endpoint and gets two different tokens: an ID token about Alex, and an access token for the API. They look alike, as both are often JWTs, but they have different audiences.',
      actions: [
        { do: 'draw', edge: 'token' }, { do: 'packet', edge: 'token', label: 'code', colour: 'amber', at: 300 },
        { do: 'draw', edge: 'tokens', at: 1400 }, { do: 'packet', edge: 'tokens', label: 'ID token', colour: 'cyan', at: 1700 }, { do: 'packet', edge: 'tokens', label: 'access token', colour: 'lime', at: 2100 },
      ],
    },
    {
      id: 'id-token', title: 'The ID token is for the app',
      caption: 'Its aud claim is the app’s client ID. The app checks the signature with the published keys, the issuer, expiry and nonce, then reads sub (a stable user ID), name and email to sign Alex in. It never sends this token on.',
      actions: [{ do: 'highlight', target: 'app', pulse: true }, { do: 'badge', target: 'app', text: 'aud = this app', tone: 'ok', sticky: true, at: 500 }],
    },
    {
      id: 'access-token', title: 'The access token is for the API',
      caption: 'The app sends the access token to the API as a bearer token. The API checks that the audience is itself and the scopes cover the request. To the app, the access token should be opaque: don’t parse it or rely on its contents.',
      actions: [
        { do: 'draw', edge: 'call' }, { do: 'packet', edge: 'call', label: 'access token', colour: 'lime', at: 300 },
        { do: 'badge', target: 'api', text: 'aud = this API', tone: 'ok', at: 1600 },
        { do: 'draw', edge: 'data', at: 2000 }, { do: 'packet', edge: 'data', label: 'data', at: 2300 },
      ],
    },
    {
      id: 'mistakes', title: 'The two classic mistakes',
      caption: 'Never call an API with the ID token, and never let an API accept one: its audience is the app, not the API. And never treat an access token as proof of sign-in. Each token is checked by the party it was issued to.',
      actions: [{ do: 'highlight', target: ['app', 'api'], colour: 'rose' }, { do: 'badge', target: 'api', text: 'Rejects ID tokens', tone: 'fail' }],
    },
  ],
  related: { tools: ['jwt-decoder'], articles: ['decode-jwt-entra-id-claims', 'identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['oauth2-authorisation-code-pkce', 'saml-single-sign-on'] },
}
