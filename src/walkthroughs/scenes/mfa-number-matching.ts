import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * Microsoft Entra MFA with Authenticator push and number matching. Number matching has been enabled for
 * all Authenticator push notifications since 8 May 2023 and users can't opt out. Additional context shows
 * the app name and sign-in location. Push is delivered via APNs (iOS) or FCM (Android). Number matching
 * stops accidental approvals (MFA fatigue) but not real-time phishing; phishing-resistant methods do.
 */
export const mfaNumberMatching: Scene = {
  slug: 'mfa-number-matching',
  title: 'MFA push with number matching',
  summary: 'How an Authenticator push approval works, why you now type a number instead of tapping Approve, and what number matching does and doesn’t stop.',
  category: 'identity-security',
  notation: 'sequence',
  canvas: { w: 1200, h: 560 },
  nodes: lifelines([{ id: 'browser', label: 'Sign-in page' }, { id: 'entra', label: 'Microsoft Entra ID' }, { id: 'push', label: 'Push service (APNs / FCM)' }, { id: 'phone', label: 'Authenticator app' }], 1200),
  edges: messages([
    ['password', 'browser', 'entra', 'username + password'],
    ['number', 'entra', 'browser', 'MFA required: show number', true],
    ['notify', 'entra', 'push', 'notification for Alex’s phone'],
    ['deliver', 'push', 'phone', 'Are you trying to sign in?'],
    ['answer', 'phone', 'entra', 'typed number + approval'],
    ['done', 'entra', 'browser', 'MFA satisfied: continue', true],
  ], { y0: 140, step: 60 }),
  steps: [
    {
      id: 'problem', title: 'The problem: MFA fatigue',
      caption: 'Attackers who have a stolen password can trigger push prompts again and again, hoping the user taps Approve to make them stop. Number matching was built to break that habit.',
      actions: [{ do: 'highlight', target: ['entra', 'phone'], colour: 'rose' }],
    },
    {
      id: 'password', title: 'First factor: the password',
      caption: 'Alex enters a username and password. Entra checks them, then policy (for example Conditional Access) says a second factor is needed and Alex’s default method is an Authenticator push.',
      actions: [{ do: 'draw', edge: 'password' }, { do: 'packet', edge: 'password', label: 'credentials', colour: 'violet', at: 300 }, { do: 'badge', target: 'entra', text: 'Password OK', tone: 'ok', at: 1600 }],
    },
    {
      id: 'number', title: 'A number appears on the sign-in screen',
      caption: 'Entra shows a two-digit number on the sign-in page, and only there. The number ties this push to this browser session: only the person looking at the screen can know it.',
      actions: [{ do: 'draw', edge: 'number' }, { do: 'packet', edge: 'number', label: '42', colour: 'amber', at: 300 }, { do: 'badge', target: 'browser', text: 'Shows 42', tone: 'ok', sticky: true, at: 1500 }],
    },
    {
      id: 'push', title: 'The push goes out',
      caption: 'Entra asks Apple’s or Google’s push service to wake Authenticator on Alex’s registered phone. The notification just says a sign-in is waiting; the real exchange then happens between the app and Entra.',
      actions: [
        { do: 'draw', edge: 'notify' }, { do: 'packet', edge: 'notify', label: 'push', at: 300 },
        { do: 'draw', edge: 'deliver', at: 1400 }, { do: 'packet', edge: 'deliver', label: 'push', at: 1700 },
      ],
    },
    {
      id: 'context', title: 'Context and a number to type',
      caption: 'Authenticator shows which app is being signed in to and an approximate location, then asks Alex to type the number from the screen. Since May 2023 every Entra Authenticator push works this way, and users can’t opt out.',
      actions: [{ do: 'highlight', target: 'phone', pulse: true }, { do: 'badge', target: 'phone', text: 'App + location shown', tone: 'ok', at: 500 }],
    },
    {
      id: 'answer', title: 'Type the number, unlock, approve',
      caption: 'Alex types 42 and unlocks with a fingerprint, face or PIN. Authenticator sends the answer straight back to Entra over HTTPS from the phone Alex registered, so approving proves Alex has that phone.',
      actions: [{ do: 'draw', edge: 'answer' }, { do: 'packet', edge: 'answer', label: '42 + approval', colour: 'lime', at: 300 }],
    },
    {
      id: 'done', title: 'MFA satisfied',
      caption: 'Entra checks the number matches and came from the registered phone, then records MFA as done and carries on issuing tokens. An attacker’s prompt would show a number only on the attacker’s screen, so Alex can’t just tap it away.',
      actions: [{ do: 'badge', target: 'entra', text: 'Number matches', tone: 'ok' }, { do: 'draw', edge: 'done', at: 500 }, { do: 'packet', edge: 'done', label: 'continue', colour: 'lime', at: 800 }],
    },
    {
      id: 'limits', title: 'What it doesn’t stop',
      caption: 'A fake sign-in page that relays to the real one shows Alex the real number, so a phishing proxy still works. Passkeys, Windows Hello and FIDO2 keys are bound to the real site and resist that, so require them for high-risk access.',
      actions: [{ do: 'highlight', target: ['browser', 'entra'], colour: 'rose' }, { do: 'badge', target: 'browser', text: 'Phishing proxy risk', tone: 'warn', place: 'top-left' }],
    },
  ],
  related: { tools: ['conditional-access-planner'], articles: ['conditional-access-planning-automation', 'identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['conditional-access-evaluation', 'zero-trust-request-path'] },
}
