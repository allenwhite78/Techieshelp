import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * SAML 2.0 Web Browser SSO profile. SP-initiated: AuthnRequest over the HTTP-Redirect binding, Response
 * over HTTP-POST to the Assertion Consumer Service (ACS) URL. The SP validates the XML signature with the
 * IdP's signing certificate and checks Destination/Recipient, Audience, InResponseTo, NotBefore and
 * NotOnOrAfter. IdP-initiated SSO sends an unsolicited Response with no InResponseTo.
 */
export const samlSingleSignOn: Scene = {
  slug: 'saml-single-sign-on',
  title: 'SAML single sign-on: SP- and IdP-initiated',
  summary: 'How a SaaS app trusts a sign-in it never saw: the browser carries a signed assertion from the identity provider to the app, and the app checks it before creating a session.',
  category: 'identity-security',
  notation: 'sequence',
  canvas: { w: 1200, h: 560 },
  nodes: lifelines([{ id: 'browser', label: 'User’s browser' }, { id: 'sp', label: 'Service provider (SaaS app)' }, { id: 'idp', label: 'Identity provider (IdP)' }], 1200, { w: 200 }),
  edges: messages([
    ['visit', 'browser', 'sp', 'GET app.fabrikam.example'],
    ['authn', 'sp', 'browser', '302 + SAMLRequest + RelayState', true],
    ['to-idp', 'browser', 'idp', 'AuthnRequest (HTTP-Redirect)'],
    ['response', 'idp', 'browser', 'Auto-post form: signed SAMLResponse', true],
    ['post', 'browser', 'sp', 'POST to ACS URL'],
    ['session', 'sp', 'browser', 'Session cookie + original page', true],
  ], { y0: 140, step: 60 }),
  steps: [
    {
      id: 'trust', title: 'Trust is set up in advance',
      caption: 'Before anyone signs in, the app (service provider) and the identity provider swap metadata: entity IDs, the app’s Assertion Consumer Service (ACS) URL and the IdP’s signing certificate. The two never talk directly during sign-in.',
      actions: [{ do: 'highlight', target: ['sp', 'idp'] }, { do: 'badge', target: 'sp', text: 'Has IdP certificate', tone: 'ok', sticky: true }],
    },
    {
      id: 'visit', title: 'Alex opens the app',
      caption: 'Alex browses to the app without a session. This is SP-initiated sign-on: the journey starts at the app, which is the safer and more common pattern.',
      actions: [{ do: 'draw', edge: 'visit' }, { do: 'packet', edge: 'visit', label: 'GET', at: 400 }],
    },
    {
      id: 'authnrequest', title: 'The app sends an AuthnRequest',
      caption: 'The app builds a SAML AuthnRequest with a unique ID, compresses and encodes it into the URL and redirects the browser to the IdP. RelayState remembers which page Alex wanted.',
      actions: [
        { do: 'draw', edge: 'authn' }, { do: 'packet', edge: 'authn', label: 'redirect', at: 300 },
        { do: 'draw', edge: 'to-idp', at: 1500 }, { do: 'packet', edge: 'to-idp', label: 'AuthnRequest', colour: 'violet', at: 1800 },
      ],
    },
    {
      id: 'sign-in', title: 'Alex signs in at the IdP',
      caption: 'The IdP authenticates Alex in its own way: password, MFA, Conditional Access. If Alex already has an IdP session from another app, this step is silent. That is the “single” in single sign-on.',
      actions: [{ do: 'highlight', target: 'idp', pulse: true }, { do: 'badge', target: 'idp', text: 'Signed in + MFA', tone: 'ok', at: 500 }],
    },
    {
      id: 'assertion', title: 'A signed assertion comes back',
      caption: 'The IdP returns an HTML page that auto-posts a SAMLResponse to the ACS URL. It holds an assertion: who Alex is (NameID), attributes such as email and groups, the audience and a short validity window, all signed.',
      actions: [
        { do: 'draw', edge: 'response' }, { do: 'packet', edge: 'response', label: 'signed assertion', colour: 'amber', at: 300 },
        { do: 'draw', edge: 'post', at: 1600 }, { do: 'packet', edge: 'post', label: 'signed assertion', colour: 'amber', at: 1900 },
      ],
    },
    {
      id: 'validate', title: 'The app validates everything',
      caption: 'The app checks the XML signature against the IdP certificate, then that the audience is itself, the destination is its ACS URL, InResponseTo matches its request ID and the time window is valid. Any failure means no sign-in.',
      actions: [{ do: 'highlight', target: 'sp', pulse: true }, { do: 'badge', target: 'sp', text: 'Signature + claims OK', tone: 'ok', at: 600 }],
    },
    {
      id: 'session', title: 'The app creates its own session',
      caption: 'The app maps the NameID to a local account, sets its own session cookie and sends Alex to the page RelayState remembered. From here on the app uses that cookie, not SAML.',
      actions: [{ do: 'draw', edge: 'session' }, { do: 'packet', edge: 'session', label: 'cookie', colour: 'lime', at: 300 }],
    },
    {
      id: 'idp-initiated', title: 'IdP-initiated: starting from the portal',
      caption: 'Alex can also click the app’s tile in the IdP’s portal. The IdP then posts an unsolicited response with no InResponseTo, so the app can’t tie it to a request. It works, but it’s easier to abuse, so prefer SP-initiated.',
      actions: [{ do: 'highlight', target: ['idp', 'browser'], colour: 'amber' }, { do: 'packet', edge: 'response', label: 'unsolicited', colour: 'amber' }, { do: 'packet', edge: 'post', label: 'unsolicited', colour: 'amber', at: 1300 }, { do: 'badge', target: 'sp', text: 'No InResponseTo', tone: 'warn', at: 2500 }],
    },
  ],
  related: { tools: ['ssl-certificate-csr-toolkit'], articles: ['identity-architecture-oidc-saml-zero-trust'], walkthroughs: ['openid-connect-tokens', 'oauth2-authorisation-code-pkce'] },
}
