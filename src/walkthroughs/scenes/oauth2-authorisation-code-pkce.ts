import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * OAuth 2.0 authorisation code flow with PKCE (RFC 6749, RFC 7636; OAuth 2.0 Security BCP, RFC 9700).
 * code_verifier: 43–128 characters; code_challenge = BASE64URL(SHA256(verifier)) with method S256.
 */
export const oauth2Pkce: Scene = {
  slug: 'oauth2-authorisation-code-pkce',
  title: 'OAuth 2.0 authorisation code + PKCE',
  summary: 'How an app gets an access token for an API on a user’s behalf, and how PKCE stops a stolen authorisation code being used by anyone else.',
  category: 'identity-security',
  notation: 'sequence',
  canvas: { w: 1200, h: 600 },
  nodes: lifelines([{ id: 'browser', label: 'User’s browser' }, { id: 'app', label: 'Client app' }, { id: 'as', label: 'Authorisation server' }, { id: 'api', label: 'API (resource server)' }], 1200),
  edges: messages([
    ['to-authz', 'app', 'browser', '302 → /authorize', true],
    ['authorize', 'browser', 'as', 'GET /authorize + code_challenge'],
    ['code', 'as', 'browser', '302 → redirect_uri?code&state', true],
    ['code-to-app', 'browser', 'app', 'code + state'],
    ['token-req', 'app', 'as', 'POST /token: code + code_verifier'],
    ['tokens', 'as', 'app', 'access token (+ refresh token)', true],
    ['call', 'app', 'api', 'Authorization: Bearer <token>'],
    ['data', 'api', 'app', '200 OK + data', true],
  ], { y0: 130, step: 54 }),
  steps: [
    {
      id: 'start', title: 'The app needs to call an API for the user',
      caption: 'Alex clicks “Sign in” in an app that needs to read Alex’s data from an API. OAuth lets the app get a token for just that access, without ever seeing Alex’s password.',
      actions: [{ do: 'highlight', target: ['browser', 'app'] }],
    },
    {
      id: 'pkce', title: 'PKCE: a one-time secret',
      caption: 'First the app makes a random code_verifier (43 to 128 characters) and keeps it to itself. It will send only its SHA-256 hash, the code_challenge, in the next request.',
      actions: [{ do: 'badge', target: 'app', text: 'code_verifier kept', tone: 'ok', sticky: true }, { do: 'highlight', target: 'app', pulse: true }],
    },
    {
      id: 'authorize', title: 'Redirect to the authorisation server',
      caption: 'The app redirects the browser to the /authorize endpoint with its client_id, redirect_uri, the scopes it wants, a random state value and the code_challenge.',
      actions: [
        { do: 'draw', edge: 'to-authz' }, { do: 'packet', edge: 'to-authz', label: 'redirect', at: 300 },
        { do: 'draw', edge: 'authorize', at: 1500 }, { do: 'packet', edge: 'authorize', label: 'code_challenge', colour: 'violet', at: 1800 },
      ],
    },
    {
      id: 'consent', title: 'The user signs in and consents',
      caption: 'Alex signs in to the authorisation server, not to the app, and agrees to the requested scopes. The app never sees the password or the MFA prompt.',
      actions: [{ do: 'badge', target: 'as', text: 'Signed in + consent', tone: 'ok' }, { do: 'highlight', target: 'as' }],
    },
    {
      id: 'code', title: 'An authorisation code comes back',
      caption: 'The server redirects the browser back to the app with a short-lived, single-use authorisation code and the same state. The app checks state matches, which blocks cross-site request forgery.',
      actions: [
        { do: 'draw', edge: 'code' }, { do: 'packet', edge: 'code', label: 'code', colour: 'amber', at: 300 },
        { do: 'draw', edge: 'code-to-app', at: 1500 }, { do: 'packet', edge: 'code-to-app', label: 'code', colour: 'amber', at: 1800 },
      ],
    },
    {
      id: 'redeem', title: 'Swap the code for tokens, with the verifier',
      caption: 'The app posts the code and the original code_verifier to the /token endpoint. The server hashes the verifier and compares it with the challenge. A code stolen on the way is useless without it.',
      actions: [
        { do: 'draw', edge: 'token-req' }, { do: 'packet', edge: 'token-req', label: 'code', colour: 'amber', at: 300 }, { do: 'packet', edge: 'token-req', label: 'code_verifier', colour: 'violet', at: 700 },
        { do: 'badge', target: 'as', text: 'SHA-256 matches', tone: 'ok', at: 2200 },
      ],
    },
    {
      id: 'tokens', title: 'Tokens issued',
      caption: 'The server returns an access token for the API, usually valid for about an hour, and often a refresh token to get new ones. Public clients like SPAs and mobile apps can do this safely because of PKCE.',
      actions: [{ do: 'draw', edge: 'tokens' }, { do: 'packet', edge: 'tokens', label: 'access token', colour: 'lime', at: 300 }, { do: 'packet', edge: 'tokens', label: 'refresh token', colour: 'cyan', at: 700 }],
    },
    {
      id: 'call', title: 'Call the API',
      caption: 'The app sends the access token as a bearer token. The API checks the signature, issuer, audience, expiry and scopes, then returns the data. The token, not the user’s password, carries the permission.',
      actions: [
        { do: 'draw', edge: 'call' }, { do: 'packet', edge: 'call', label: 'Bearer token', colour: 'lime', at: 300 },
        { do: 'badge', target: 'api', text: 'Token valid', tone: 'ok', at: 1700 },
        { do: 'draw', edge: 'data', at: 2200 }, { do: 'packet', edge: 'data', label: 'data', at: 2500 },
      ],
    },
  ],
  related: { tools: ['jwt-decoder', 'graph-permission-finder'], articles: ['microsoft-graph-permissions-least-privilege'], walkthroughs: ['openid-connect-tokens', 'saml-single-sign-on'] },
}
