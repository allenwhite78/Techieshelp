import type { Scene } from '../types'
import { kerberosAuthentication } from './kerberos-authentication'
import { ntlmChallengeResponse } from './ntlm-challenge-response'
import { oauth2Pkce } from './oauth2-authorisation-code-pkce'
import { samlSingleSignOn } from './saml-single-sign-on'
import { openidConnectTokens } from './openid-connect-tokens'
import { conditionalAccessEvaluation } from './conditional-access-evaluation'
import { mfaNumberMatching } from './mfa-number-matching'

/** Built scenes by slug. Add each new scene file here. */
export const SCENES: Record<string, Scene> = Object.fromEntries(
  [kerberosAuthentication, ntlmChallengeResponse, oauth2Pkce, samlSingleSignOn, openidConnectTokens, conditionalAccessEvaluation, mfaNumberMatching].map((s) => [s.slug, s]),
)

export const getScene = (slug: string): Scene | undefined => SCENES[slug]
