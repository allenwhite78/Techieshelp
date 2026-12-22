import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * M-W2 (content plan §6): how a remote MCP server authorises an AI app. Follows the specification dated 2026-07-28,
 * Authorization: 401 with WWW-Authenticate (resource_metadata, scope); Protected Resource Metadata (RFC 9728);
 * authorisation server metadata (RFC 8414 or OpenID Connect Discovery); Client ID Metadata Documents, with Dynamic
 * Client Registration deprecated; PKCE S256; the resource parameter (RFC 8707); checking iss (RFC 9207); audience
 * validation; no token passthrough; 403 insufficient_scope and step-up. stdio servers take credentials from the
 * environment instead. Names fictional.
 */
export const mcpRemoteOauth: Scene = {
  slug: 'mcp-remote-oauth',
  title: 'Remote MCP servers and OAuth',
  summary: 'How an AI app signs you in to a remote MCP server: the 401, finding the authorisation server, PKCE and the resource parameter, a token for one server only, asking for more access later, and why tokens are never passed on.',
  category: 'mcp',
  notation: 'sequence',
  canvas: { w: 1200, h: 760 },
  nodes: lifelines([{ id: 'user', label: 'User’s browser' }, { id: 'app', label: 'AI app (MCP client)' }, { id: 'server', label: 'Remote MCP server' }, { id: 'auth', label: 'Authorisation server' }], 1200, { w: 220 }),
  edges: messages([
    ['try', 'app', 'server', 'POST /mcp, no token'],
    ['no', 'server', 'app', '401 + where to look', true],
    ['meta', 'app', 'server', 'GET resource metadata'],
    ['which', 'server', 'app', 'authorisation server, scopes', true],
    ['asmeta', 'app', 'auth', 'GET server metadata: endpoints, PKCE support'],
    ['open', 'app', 'user', 'open sign-in page'],
    ['signin', 'user', 'auth', 'sign in and approve · client_id, code_challenge, resource'],
    ['code', 'auth', 'app', 'one-time code + iss, through the browser', true],
    ['redeem', 'app', 'auth', 'code + code_verifier + resource'],
    ['token', 'auth', 'app', 'access token for this server', true],
    ['call', 'app', 'server', 'tools/call + Bearer token'],
    ['ok', 'server', 'app', 'result', true],
  ], { y0: 125, step: 51 }),
  steps: [
    {
      id: 'refused', title: 'The first request is refused',
      caption: 'The app calls the server’s web address with no token and gets 401 Unauthorized. The reply’s WWW-Authenticate header says where to read about sign-in and which scopes are needed. Local (stdio) servers skip this and take credentials from the environment.',
      actions: [{ do: 'draw', edge: 'try' }, { do: 'packet', edge: 'try', label: 'tools/list' }, { do: 'draw', edge: 'no', at: 900 }, { do: 'packet', edge: 'no', label: '401', colour: 'rose', at: 900 }],
    },
    {
      id: 'find', title: 'Find out who signs people in',
      caption: 'The app reads the server’s Protected Resource Metadata, a small JSON file naming its authorisation server. That server’s own metadata lists the sign-in addresses. If it doesn’t show support for PKCE, the app must stop.',
      actions: [{ do: 'draw', edge: 'meta' }, { do: 'packet', edge: 'meta', label: '.well-known' }, { do: 'draw', edge: 'which', at: 700 }, { do: 'packet', edge: 'which', label: 'ask Contoso ID', colour: 'violet', at: 700 }, { do: 'draw', edge: 'asmeta', at: 1500 }, { do: 'packet', edge: 'asmeta', label: 'endpoints?', at: 1500 }],
    },
    {
      id: 'client', title: 'Who’s asking?',
      caption: 'The authorisation server has probably never met this app. The preferred answer is a client ID that’s a web address, pointing to a JSON file about the app. Registering on the fly (Dynamic Client Registration) still works but is now deprecated.',
      actions: [{ do: 'badge', target: 'app', text: 'client_id = https://…', tone: 'ok' }, { do: 'highlight', target: ['app', 'auth'], colour: 'violet' }],
    },
    {
      id: 'signin', title: 'You sign in, in your browser',
      caption: 'The app opens your browser, so it never sees your password or MFA. The request carries a PKCE challenge and a resource value naming the exact MCP server the token is for. You see which app is asking, and approve or refuse.',
      actions: [{ do: 'draw', edge: 'open' }, { do: 'packet', edge: 'open', label: 'browser' }, { do: 'draw', edge: 'signin', at: 800 }, { do: 'packet', edge: 'signin', label: 'approve', colour: 'lime', at: 800, locked: true }],
    },
    {
      id: 'token', title: 'Swap the code for a token',
      caption: 'A one-time code comes back. If the reply names its issuer (iss), the app checks it’s the server it started with. Then it swaps the code, with the PKCE verifier, for an access token. A stolen code is useless without the verifier.',
      actions: [{ do: 'draw', edge: 'code' }, { do: 'packet', edge: 'code', label: 'code', colour: 'amber' }, { do: 'draw', edge: 'redeem', at: 800 }, { do: 'packet', edge: 'redeem', label: 'code + verifier', at: 800, locked: true }, { do: 'draw', edge: 'token', at: 1600 }, { do: 'packet', edge: 'token', label: 'token', colour: 'lime', at: 1600, locked: true }],
    },
    {
      id: 'call', title: 'Every request carries the token',
      caption: 'The app repeats its request with the token in the Authorization header, and on every request after that. The server must check that the token was issued for it, not just that it’s valid. A token meant for another service is refused.',
      actions: [{ do: 'draw', edge: 'call' }, { do: 'packet', edge: 'call', label: 'Bearer', locked: true }, { do: 'badge', target: 'server', text: 'issued for me? yes', tone: 'ok', at: 800 }, { do: 'draw', edge: 'ok', at: 1300 }, { do: 'packet', edge: 'ok', label: 'result', colour: 'lime', at: 1300 }],
    },
    {
      id: 'stepup', title: 'Asking for more, only when needed',
      caption: 'Later you ask it to change something, and a read-only token isn’t enough. The server replies 403 insufficient_scope, naming the scope it needs. The app sends you back to approve that one addition, then tries again.',
      actions: [{ do: 'badge', target: 'server', text: '403 insufficient_scope', tone: 'warn' }, { do: 'packet', edge: 'signin', label: 'files:write', colour: 'amber', at: 900 }, { do: 'packet', edge: 'token', label: 'new token', colour: 'lime', at: 1700, locked: true }],
    },
    {
      id: 'nopass', title: 'Never pass the token on',
      caption: 'If the MCP server calls another API for you, it must get its own token for that API. Forwarding yours is forbidden: the API couldn’t tell who was really calling, and one leaked token would open several systems.',
      actions: [{ do: 'badge', target: 'server', text: 'no token passthrough', tone: 'fail' }, { do: 'highlight', target: 'server', colour: 'rose' }],
    },
  ],
  transcript: 'Authorisation for a remote MCP server over HTTP, following the Model Context Protocol specification dated 2026-07-28 (modelcontextprotocol.io) and the OAuth standards it builds on: Protected Resource Metadata (RFC 9728), Authorization Server Metadata (RFC 8414), Client ID Metadata Documents, PKCE, Resource Indicators (RFC 8707) and issuer identification (RFC 9207). Explained in our own words; Contoso ID is fictional.',
  related: { tools: ['mcp-config-builder', 'jwt-decoder'], articles: ['mcp-servers-config-security'], walkthroughs: ['oauth2-authorisation-code-pkce', 'mcp-stdio-tool-call', 'model-context-protocol', 'where-mcp-fits'] },
}
