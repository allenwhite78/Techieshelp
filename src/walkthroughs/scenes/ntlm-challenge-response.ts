import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * NTLMv2 challenge/response with pass-through authentication to a DC (Netlogon).
 * Accuracy notes: the NTLMv2 response is HMAC-MD5 keyed with NTOWFv2 (derived from the NT hash, user
 * and domain) over the server challenge and a blob holding a timestamp and client challenge. The
 * member server validates via NetrLogonSamLogon to a DC. NTLM is deprecated; NTLMv1 is removed from
 * Windows 11 24H2 and Windows Server 2025 (Microsoft KB5066470), and Microsoft plans to disable NTLM
 * by default in a future release, with IAKerb and Local KDC filling the gaps.
 */
export const ntlmChallengeResponse: Scene = {
  slug: 'ntlm-challenge-response',
  title: 'NTLM challenge/response, and why it’s being retired',
  summary: 'How NTLM proves who you are without sending your password, why every sign-in needs a domain controller, and the weaknesses that are retiring it in favour of Kerberos.',
  category: 'identity-security',
  notation: 'sequence',
  canvas: { w: 1200, h: 560 },
  nodes: lifelines([{ id: 'client', label: 'Client PC01' }, { id: 'server', label: 'File server FS01' }, { id: 'dc', label: 'Domain controller DC01' }], 1200),
  edges: messages([
    ['negotiate', 'client', 'server', 'NEGOTIATE'],
    ['challenge', 'server', 'client', 'CHALLENGE: 8-byte nonce', true],
    ['auth', 'client', 'server', 'AUTHENTICATE: NTLMv2 response'],
    ['netlogon', 'server', 'dc', 'Netlogon: check this response'],
    ['netlogon-ok', 'dc', 'server', 'Valid + Alex’s groups', true],
    ['granted', 'server', 'client', 'Session set up', true],
  ], { y0: 140, step: 58 }),
  steps: [
    {
      id: 'fallback', title: 'When Windows falls back to NTLM',
      caption: 'Alex opens a share on FS01, but Kerberos can’t be used: perhaps the share was opened by IP address, so there’s no SPN to ask for. Windows falls back to NTLM, a challenge/response protocol from the 1990s.',
      actions: [{ do: 'highlight', target: ['client', 'server'] }],
    },
    {
      id: 'negotiate', title: 'NEGOTIATE',
      caption: 'The client says it wants to use NTLM and lists the options it supports, such as signing and NTLMv2. Nothing secret is sent.',
      actions: [{ do: 'draw', edge: 'negotiate' }, { do: 'packet', edge: 'negotiate', label: 'NEGOTIATE', at: 400 }],
    },
    {
      id: 'challenge', title: 'CHALLENGE: a random nonce',
      caption: 'The server replies with a random 8-byte number, the server challenge. Every sign-in gets a new one, so a response captured earlier can’t simply be replayed.',
      actions: [{ do: 'draw', edge: 'challenge' }, { do: 'packet', edge: 'challenge', label: 'nonce', colour: 'amber', at: 400 }],
    },
    {
      id: 'response', title: 'AUTHENTICATE: the NTLMv2 response',
      caption: 'The client derives a key from Alex’s NT hash (an MD4 hash of the password) and computes an HMAC-MD5 over the challenge, a timestamp and its own random value. Neither the password nor the hash is sent.',
      actions: [{ do: 'badge', target: 'client', text: 'HMAC-MD5', tone: 'ok' }, { do: 'draw', edge: 'auth', at: 500 }, { do: 'packet', edge: 'auth', label: 'NTLMv2 response', colour: 'violet', at: 900 }],
    },
    {
      id: 'pass-through', title: 'Pass-through to a domain controller',
      caption: 'FS01 doesn’t know Alex’s password hash, so it forwards the challenge and response to a domain controller over Netlogon. Unlike Kerberos, every NTLM sign-in to a server costs a round trip to a DC.',
      actions: [{ do: 'draw', edge: 'netlogon' }, { do: 'packet', edge: 'netlogon', label: 'challenge + response', at: 400 }, { do: 'highlight', target: 'dc', at: 1800 }],
    },
    {
      id: 'validate', title: 'The DC checks the maths',
      caption: 'The DC recomputes the response from the NT hash it stores. If they match, it confirms the sign-in and returns Alex’s group memberships so FS01 can build an access token.',
      actions: [{ do: 'badge', target: 'dc', text: 'Response matches', tone: 'ok' }, { do: 'draw', edge: 'netlogon-ok', at: 500 }, { do: 'packet', edge: 'netlogon-ok', label: 'OK + groups', colour: 'lime', at: 900 }],
    },
    {
      id: 'granted', title: 'Access granted, but one-way',
      caption: 'FS01 grants access. Notice what never happened: the client didn’t check the server’s identity. NTLM has no mutual authentication, which is what makes relay attacks possible.',
      actions: [{ do: 'draw', edge: 'granted' }, { do: 'packet', edge: 'granted', label: 'Session', colour: 'lime', at: 400 }, { do: 'badge', target: 'client', text: 'Server not verified', tone: 'warn', at: 1600 }],
    },
    {
      id: 'retiring', title: 'Why NTLM is being retired',
      caption: 'The NT hash works like the password (pass-the-hash), responses can be relayed to other servers, and the crypto is old. Microsoft has deprecated NTLM, removed NTLMv1 from Windows 11 24H2 and Server 2025, and plans to disable NTLM by default.',
      actions: [
        { do: 'highlight', target: ['auth', 'netlogon'], colour: 'rose' },
        { do: 'badge', target: 'server', text: 'Relay risk', tone: 'fail', at: 400 },
        { do: 'badge', target: 'dc', text: 'DC load', tone: 'warn', at: 800 },
      ],
    },
  ],
  related: { tools: ['windows-event-id-lookup'], articles: ['windows-event-ids-every-admin-should-know'], walkthroughs: ['kerberos-authentication'], cheatSheets: ['kerberos-ntlm-ports'] },
}
