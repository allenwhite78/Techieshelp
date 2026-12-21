import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * OAuth 2.0 device authorization grant (RFC 8628): the device asks the authorisation server for a device_code,
 * user_code, verification_uri, expires_in and an optional interval (5 seconds if absent), shows the code, and polls
 * the token endpoint with grant_type urn:ietf:params:oauth:grant-type:device_code. Replies while waiting:
 * authorization_pending; slow_down (add 5 seconds to the interval); access_denied and expired_token end it (§3.5).
 * §5.4 covers remote phishing. Microsoft recommends blocking device code flow wherever possible, with Conditional
 * Access → Conditions → Authentication flows (Microsoft Learn: policy-block-authentication-flows). Names fictional.
 */
export const oauth2DeviceCode: Scene = {
  slug: 'oauth2-device-code',
  title: 'OAuth device code flow: signing in a CLI or TV',
  summary: 'How a device with no browser signs you in with a short code: the device and user codes, approving on your phone, polling for the token, the phishing risk, and when to block the flow.',
  category: 'identity-security',
  notation: 'sequence',
  canvas: { w: 1200, h: 640 },
  nodes: lifelines([{ id: 'device', label: 'CLI or TV app' }, { id: 'user', label: 'User’s phone' }, { id: 'auth', label: 'Authorisation server' }], 1200, { w: 240 }),
  edges: messages([
    ['start', 'device', 'auth', 'POST device authorization · client_id, scope'],
    ['codes', 'auth', 'device', 'device_code, user_code, verification_uri, interval', true],
    ['show', 'device', 'user', 'Go to example.com/device, enter WDJB-MJHT'],
    ['poll', 'device', 'auth', 'POST token · grant_type=…:device_code'],
    ['pending', 'auth', 'device', 'authorization_pending', true],
    ['approve', 'user', 'auth', 'Sign in, enter the code, approve'],
    ['poll2', 'device', 'auth', 'POST token (next poll)'],
    ['token', 'auth', 'device', 'access token (and refresh token)', true],
  ], { y0: 130, step: 60 }),
  steps: [
    {
      id: 'why', title: 'A device you can’t type a password into',
      caption: 'A TV has no keyboard, and a command line on a remote server has no browser. Rather than typing a password into them, the device code flow lets you sign in on something you already trust, such as your phone.',
      actions: [{ do: 'highlight', target: 'device', colour: 'amber' }, { do: 'badge', target: 'device', text: 'no browser', tone: 'warn' }],
    },
    {
      id: 'request', title: 'The device asks for two codes',
      caption: 'The app tells the authorisation server who it is and what access it wants. Back come two codes: a long device code it keeps to itself, and a short user code for you, plus the address to visit and how long the codes last.',
      actions: [{ do: 'draw', edge: 'start' }, { do: 'packet', edge: 'start', label: 'client_id' }, { do: 'draw', edge: 'codes', at: 800 }, { do: 'packet', edge: 'codes', label: '2 codes', colour: 'violet', at: 800 }],
    },
    {
      id: 'show', title: 'It shows you the short code',
      caption: 'The screen shows a web address and the user code, sometimes with a QR code that includes it. The address is short because people have to type it. The device code never appears on screen.',
      actions: [{ do: 'draw', edge: 'show' }, { do: 'packet', edge: 'show', label: 'WDJB-MJHT', colour: 'amber' }],
    },
    {
      id: 'poll', title: 'Meanwhile, the device keeps asking',
      caption: 'The device polls the token endpoint, waiting 5 seconds between tries unless told otherwise. “authorization_pending” means keep waiting. “slow_down” means add 5 seconds to the gap from now on.',
      actions: [{ do: 'draw', edge: 'poll' }, { do: 'packet', edge: 'poll', label: 'done yet?' }, { do: 'draw', edge: 'pending', at: 800 }, { do: 'packet', edge: 'pending', label: 'pending', colour: 'amber', at: 800 }],
    },
    {
      id: 'approve', title: 'You approve on your phone',
      caption: 'You open the address, sign in as usual, including MFA, and enter the code. The page should name the app and ask you to confirm. Check that the code matches a device in front of you: this is the moment that matters.',
      actions: [{ do: 'draw', edge: 'approve' }, { do: 'packet', edge: 'approve', label: 'approve', colour: 'lime', locked: true }],
    },
    {
      id: 'token', title: 'The next poll brings the token',
      caption: 'The device’s next poll succeeds, and it gets an access token, often with a refresh token. It never saw your password. If you decline, it gets “access_denied” and stops; if time runs out, “expired_token”, and it has to start again.',
      actions: [{ do: 'draw', edge: 'poll2' }, { do: 'packet', edge: 'poll2', label: 'done yet?' }, { do: 'draw', edge: 'token', at: 800 }, { do: 'packet', edge: 'token', label: 'token', colour: 'lime', at: 800, locked: true }, { do: 'badge', target: 'device', text: 'signed in', tone: 'ok', at: 1600 }],
    },
    {
      id: 'phishing', title: 'The weakness: someone else’s code',
      caption: 'An attacker can start the flow on their own device and send you the code: “enter this to join the meeting”. The sign-in page is genuine and your MFA works, but the token goes to them. Never enter a code you didn’t ask for.',
      actions: [{ do: 'badge', target: 'device', text: 'attacker’s device', tone: 'fail' }, { do: 'badge', target: 'user', text: 'real page, wrong device', tone: 'warn', at: 500 }, { do: 'highlight', target: ['device', 'user'], colour: 'rose' }],
    },
    {
      id: 'block', title: 'Block it unless you need it',
      caption: 'Microsoft recommends blocking device code flow wherever possible. In Entra ID, use a Conditional Access policy with the Authentication flows condition: start in report-only mode, see who uses it, then block it with narrow exceptions.',
      actions: [{ do: 'badge', target: 'auth', text: 'device code flow: blocked', tone: 'ok' }, { do: 'highlight', target: 'auth', colour: 'lime' }],
    },
  ],
  related: { tools: ['jwt-decoder'], walkthroughs: ['oauth2-authorisation-code-pkce', 'aitm-phishing-token-theft', 'conditional-access-evaluation'] },
}
