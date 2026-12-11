import type { Scene, Step } from '../types'

/**
 * Beginner and Expert captions (Diagram Studio handoff §7), by walkthrough slug and step id. A step's own
 * `caption` is the Practitioner depth. Written by hand, checked against the same sources as the walkthrough;
 * each caption stays under the 260-character limit (validateScene checks).
 *
 * First batch: identity (Kerberos), DNS, TCP and TLS. Second batch: OAuth with PKCE, SAML and OpenID Connect. Add more walkthroughs here, then run the walkthrough tests.
 */
type Depths = NonNullable<Step['depths']>
export const DEPTHS: Record<string, Record<string, Depths>> = {
  'tls-13-handshake': {
    start: {
      beginner: 'Your browser and the website now have a connection, but anyone on the network could read it. TLS is the step that makes it private and checks you’re talking to the real site, the padlock in your browser.',
      expert: 'TLS 1.3 (RFC 8446) completes a full handshake in one round trip; TLS 1.2 needed two. A HelloRetryRequest costs one more if the server rejects the client’s key-share guess.',
    },
    'client-hello': {
      beginner: 'The browser says hello: which kinds of encryption it understands, which website it wants, and the first half of a secret it hopes to share with the server.',
      expert: 'legacy_version stays 0x0303; TLS 1.3 is offered in supported_versions. key_share carries an (EC)DHE share for the predicted group. SNI is still plaintext unless Encrypted Client Hello is used.',
    },
    'server-hello': {
      beginner: 'The server picks the encryption to use and sends its half of the secret. Each side combines the halves to make the same key, without the key itself ever being sent.',
      expert: 'The ECDHE shared secret feeds the HKDF key schedule: Early Secret, then Handshake Secret, giving the client and server handshake traffic secrets. ServerHello is the last plaintext handshake message.',
    },
    encrypted: {
      beginner: 'From here on, everything is scrambled, including the website’s ID card (its certificate). Someone watching the network can no longer read it.',
      expert: 'EncryptedExtensions, Certificate, CertificateVerify and Finished are protected with the server handshake traffic key. Settings that don’t affect the handshake move into EncryptedExtensions.',
    },
    verify: {
      beginner: 'A certificate is like an ID card, and anyone could copy one. So the server proves it’s the real owner by signing the conversation with a secret only the real site has.',
      expert: 'CertificateVerify signs the transcript hash with the context string “TLS 1.3, server CertificateVerify”, using a scheme such as rsa_pss_rsae_sha256 or ecdsa_secp256r1_sha256.',
    },
    finished: {
      beginner: 'Both sides check that nobody changed any of the messages they just swapped. If anything was tampered with, the connection stops.',
      expert: 'Finished is an HMAC over the transcript hash, keyed with finished_key derived from each side’s handshake traffic secret. It authenticates the handshake and blocks downgrade attacks.',
    },
    data: {
      beginner: 'The secure connection is ready, so the browser asks for the web page. All of it travels encrypted, and a recording of it can’t be unlocked later, even if the site’s private key leaks.',
      expert: 'Application traffic secrets come from the Master Secret. Only AEAD suites remain (TLS_AES_128_GCM_SHA256, TLS_AES_256_GCM_SHA384, TLS_CHACHA20_POLY1305_SHA256), and there is no static RSA key exchange.',
    },
    resume: {
      beginner: 'Next time you visit, the browser can use a saved ticket to skip most of the setup, so the page starts loading sooner.',
      expert: 'NewSessionTicket is sent after the handshake. Resumption uses a PSK, ideally with (EC)DHE (psk_dhe_ke) for forward secrecy. 0-RTT early_data has no forward secrecy and can be replayed (RFC 8446 §8).',
    },
  },
  'oauth2-authorisation-code-pkce': {
    start: {
      beginner: 'An app wants to look at some of your data in another service. Instead of asking for your password, it asks that service for a limited pass that works only for what it needs.',
      expert: 'The authorization code grant (RFC 6749 §4.1) with PKCE (RFC 7636). RFC 9700, the OAuth security BCP, requires PKCE for public clients, recommends it for confidential ones and says not to use the implicit grant.',
    },
    pkce: {
      beginner: 'The app makes up a secret and keeps it. It sends out only a scrambled fingerprint of it, so later it can prove it was the one that started the request.',
      expert: 'code_verifier: 43–128 characters from [A-Z a-z 0-9 - . _ ~]. code_challenge = BASE64URL(SHA256(code_verifier)) with code_challenge_method=S256; “plain” is only for clients that can’t do SHA-256.',
    },
    authorize: {
      beginner: 'The app sends you to the service’s own sign-in page, with a note saying which app is asking and what it wants to do.',
      expert: 'response_type=code, client_id, redirect_uri, space-separated scope, state and code_challenge. RFC 9700 requires exact string matching of redirect_uri against registered values.',
    },
    consent: {
      beginner: 'You sign in on the service’s page, not the app’s, so the app never sees your password. Then you agree to what the app asked for.',
      expert: 'Authentication, MFA, Conditional Access and consent all happen at the authorisation server. The client receives no credentials, only the eventual tokens for the scopes granted.',
    },
    code: {
      beginner: 'The service sends you back to the app with a one-time claim ticket. On its own the ticket isn’t a pass; it has to be swapped for one.',
      expert: 'The code comes back in the redirect’s query string. RFC 6749 recommends a lifetime of at most 10 minutes; it’s single-use, and reuse must be refused, revoking tokens already issued from it where possible.',
    },
    redeem: {
      beginner: 'The app swaps the claim ticket for a pass, and shows its original secret to prove the ticket is really its own.',
      expert: 'POST /token (form-encoded): grant_type=authorization_code, code, redirect_uri, client_id, code_verifier. The server hashes the verifier and compares it with the stored challenge before issuing tokens.',
    },
    tokens: {
      beginner: 'The app gets a pass that works for a short time, and often a second one it can use to get fresh passes without asking you again.',
      expert: 'Response: access_token, token_type=Bearer, expires_in, scope and often refresh_token. RFC 9700: a public client’s refresh tokens must be sender-constrained or rotated on every use.',
    },
    call: {
      beginner: 'The app shows the pass each time it asks for your data. The service checks the pass and hands over only what it allows.',
      expert: 'Authorization: Bearer <token> (RFC 6750). A JWT access token is validated per RFC 9068: signature, iss, aud, exp and scope. Opaque tokens can be checked at an introspection endpoint (RFC 7662).',
    },
  },
  'saml-single-sign-on': {
    trust: {
      beginner: 'Before anyone signs in, the app and your company’s sign-in service agree to trust each other, a bit like two offices swapping official stamps.',
      expert: 'SAML 2.0 metadata exchanges entityIDs, the IdP’s SingleSignOnService endpoints and signing certificate, and the SP’s AssertionConsumerService URL. For a certificate rollover, publish the new one before switching.',
    },
    visit: {
      beginner: 'You open the app, and it doesn’t know who you are yet.',
      expert: 'With no session, the SP starts the Web Browser SSO profile. The deep link goes in RelayState, which the HTTP-Redirect binding limits to 80 bytes and the SP should protect against tampering.',
    },
    authnrequest: {
      beginner: 'The app sends you over to the sign-in service with a note: “Please tell me who this is.”',
      expert: 'HTTP-Redirect binding: the AuthnRequest is DEFLATE-compressed, base64- then URL-encoded into SAMLRequest. If signed, the signature travels in separate SigAlg and Signature query parameters.',
    },
    'sign-in': {
      beginner: 'You sign in at your company’s sign-in page. If you already signed in there today for another app, you may not see anything at all.',
      expert: 'The IdP may honour ForceAuthn or RequestedAuthnContext from the request. The method it used is reported in the assertion’s AuthnStatement as an AuthnContextClassRef.',
    },
    assertion: {
      beginner: 'The sign-in service sends you back to the app carrying a signed note that says who you are. Your browser delivers it without you seeing it.',
      expert: 'HTTP-POST binding: a base64 SAMLResponse in an auto-submitting form. Conditions (NotBefore, NotOnOrAfter, AudienceRestriction) and SubjectConfirmationData (Recipient, InResponseTo) bound it.',
    },
    validate: {
      beginner: 'The app checks the stamp on the note is genuine, that the note is meant for it, and that it’s fresh. If anything is off, you don’t get in.',
      expert: 'Check that the signature covers the element you consume (to defeat XML signature wrapping), trust only the metadata certificate, reject replayed assertion IDs and allow only a small clock skew.',
    },
    session: {
      beginner: 'The app lets you in and remembers you for a while, so it doesn’t need to ask the sign-in service again on every click.',
      expert: 'The SP session is the app’s own; SAML has no token refresh. Single Logout exists but is unreliable across many SPs, so session length and re-authentication are set in each app.',
    },
    'idp-initiated': {
      beginner: 'You can also start from your company’s app portal. It works, but the app can’t tell whether it asked for you, so it’s a little easier to trick.',
      expert: 'An unsolicited Response has no InResponseTo, so it can’t be tied to a request and is open to login CSRF and replay. SPs that accept it should demand short validity and one-time assertion IDs.',
    },
  },
  'openid-connect-tokens': {
    why: {
      beginner: 'Plain OAuth gives an app a pass to your data but never tells it who you are. OpenID Connect adds a signed “this is who signed in” note just for the app.',
      expert: 'OpenID Connect Core 1.0 layers on OAuth 2.0: scope openid makes the request an authentication request, and the ID token, a signed JWT, is its result. UserInfo is an OAuth-protected endpoint for claims.',
    },
    discovery: {
      beginner: 'The app looks up the sign-in service’s public settings page to find where to send people and which keys to trust.',
      expert: '/.well-known/openid-configuration (Discovery 1.0) lists issuer, authorization_endpoint, token_endpoint, jwks_uri, userinfo_endpoint and supported algorithms. Its issuer must match iss in tokens exactly.',
    },
    authorize: {
      beginner: 'The app sends you to sign in, saying “please also tell me who this is,” and adds a random number it will look for later.',
      expert: 'response_type=code with scope openid. The nonce binds the ID token to this browser session to stop replay. prompt, max_age and acr_values can ask for a fresh or stronger sign-in.',
    },
    code: {
      beginner: 'After you sign in, you come back to the app with a one-time ticket, the same as in plain OAuth.',
      expert: 'The code flow keeps tokens off the front channel. The implicit and hybrid flows return tokens in the redirect; RFC 9700 advises against returning access tokens that way.',
    },
    tokens: {
      beginner: 'The app swaps the ticket and gets two different things: a note saying who you are, and a pass for the API.',
      expert: 'The token response carries id_token, access_token, token_type, expires_in and optionally refresh_token. The ID token is always a signed JWT; the access token’s format is up to the provider.',
    },
    'id-token': {
      beginner: 'The “who you are” note is addressed to the app. The app checks it’s genuine and meant for it, then signs you in.',
      expert: 'Validate the signature with the jwks_uri key matching kid and an expected alg (never “none”), then iss, aud containing client_id, exp and nonce. sub is unique only within one issuer.',
    },
    'access-token': {
      beginner: 'The pass is for the API, not the app. The app just hands it over without reading it.',
      expert: 'Audience and scopes are the API’s business. Some providers issue access tokens a client can’t or shouldn’t validate, so read identity from the ID token or UserInfo, never the access token.',
    },
    mistakes: {
      beginner: 'Two common mix-ups: showing the “who you are” note to the API, and treating the API pass as proof of who signed in. Each one is only for the party it was made for.',
      expert: 'An API that accepts any token signed by the issuer without checking aud can be fed an ID token. Check aud and, for JWT access tokens, the typ header “at+jwt” (RFC 9068).',
    },
  },
  'dns-resolution': {
    ask: {
      beginner: 'Computers find websites by number (an IP address), not by name. So the PC asks a DNS server, the internet’s phone book, to look up the number for www.contoso.com.',
      expert: 'The stub resolver sends a query with the RD (recursion desired) bit set, usually over UDP port 53, retrying over TCP if the reply is truncated (TC bit). The client’s own cache is checked first.',
    },
    root: {
      beginner: 'The DNS server doesn’t know the answer yet, so it starts at the top. The root servers don’t know either, but they know who looks after every .com name.',
      expert: 'The root is 13 server identities (a to m), each anycast from many sites. The reply is a referral: NS records for com in the authority section, with glue A/AAAA records in the additional section.',
    },
    tld: {
      beginner: 'Next it asks the .com servers. They don’t know the number either, but they know which servers are in charge of contoso.com.',
      expert: 'The .com servers return the delegation for contoso.com (NS plus glue). With QNAME minimisation (RFC 9156), the resolver only sends the labels each level needs, not the full name.',
    },
    auth: {
      beginner: 'Finally it asks contoso.com’s own DNS servers, which hold the real answer: the number for www.contoso.com, and how long that answer can be remembered.',
      expert: 'The authoritative server answers with the AA flag set. The TTL is a 32-bit count of seconds (RFC 1035). The resolver walking the tree itself is iterative resolution; the client asked recursively.',
    },
    reply: {
      beginner: 'The DNS server remembers the answer for next time and passes the number back. The PC remembers it too, and the browser can now connect to the website.',
      expert: 'The resolver caches each RRset, including the referral NS records, for its own TTL, and replies with RA (recursion available) set. Windows also caches the answer in the DNS Client service.',
    },
    cached: {
      beginner: 'When someone else asks for the same name soon after, the DNS server answers straight from memory. That’s why most lookups are almost instant.',
      expert: 'Cached answers are returned with the TTL counted down. Some resolvers can also serve stale data when authoritative servers are unreachable (RFC 8767).',
    },
    ttl: {
      beginner: 'Because answers are remembered for a while, a change to a DNS record isn’t seen everywhere at once. Each DNS server picks it up when its saved copy runs out.',
      expert: 'A change takes up to the old record’s TTL to be seen everywhere. NXDOMAIN and NODATA are cached for the lower of the SOA MINIMUM field and the SOA record’s own TTL (RFC 2308).',
    },
    secure: {
      beginner: 'Ordinary DNS isn’t private or protected. Newer options let your computer check answers are genuine and stop others on the network from seeing which sites you look up.',
      expert: 'DNSSEC validates RRSIGs up a DS/DNSKEY chain to the root trust anchor. DNS over TLS (RFC 7858, port 853) and DNS over HTTPS (RFC 8484) encrypt the stub-to-resolver hop only.',
    },
  },
  'kerberos-authentication': {
    'sign-in': {
      beginner: 'Alex types a password to sign in. Instead of sending that password around the network, the computer turns it into a secret code and uses it to prove who Alex is.',
      expert: 'For AES enctypes the long-term key comes from string-to-key: PBKDF2-HMAC-SHA1 with the realm and principal as salt (RFC 3962). The legacy RC4-HMAC key is the NT hash.',
    },
    'as-req': {
      beginner: 'The computer asks the domain controller for a pass that proves Alex signed in. It includes the current time, locked with Alex’s secret code, as proof.',
      expert: 'AS-REQ carries PA-ENC-TIMESTAMP padata (RFC 4120 §5.2.7.2), encrypted with the client’s long-term key. The KDC listens on port 88 over UDP and TCP.',
    },
    'pre-auth': {
      beginner: 'The domain controller unlocks the time using its copy of Alex’s code. If it works and the time is about right, it knows the request really came from Alex.',
      expert: 'A wrong key gives KDC_ERR_PREAUTH_FAILED (event 4771); clock drift beyond the tolerance gives KRB_AP_ERR_SKEW. Accounts with pre-authentication disabled are open to AS-REP roasting.',
    },
    'as-rep': {
      beginner: 'Alex gets a pass that only the domain controller can read, plus a temporary key that only Alex’s computer can unlock. From now on, those are used instead of the password.',
      expert: 'The TGT’s enc-part is encrypted with the krbtgt key; the session key is in the AS-REP enc-part under the client key. Domain policy defaults: 10-hour tickets, renewable for 7 days. Logged as 4768.',
    },
    'open-share': {
      beginner: 'Alex opens a shared folder on another server. The computer needs a ticket for that server, and it can get one using the pass it already has, without asking for the password.',
      expert: 'The SPN cifs/fs01.contoso.com maps to the FS01$ computer account. Cached tickets are listed with klist; duplicate SPNs cause KRB_AP_ERR_MODIFIED when the wrong account’s key is used.',
    },
    'tgs-req': {
      beginner: 'The computer hands over its pass and a freshly timestamped note to show it’s the real holder, not someone who copied the pass.',
      expert: 'The authenticator holds cname, ctime and cusec, encrypted with the TGT session key; the KDC rejects stale or replayed ones. Service ticket requests are logged as event 4769.',
    },
    'tgs-rep': {
      beginner: 'The domain controller issues a ticket for the file server, locked so that only that server can open it, plus a new temporary key to use with it.',
      expert: 'The service ticket is encrypted with the SPN owner’s long-term key, using an enctype from msDS-SupportedEncryptionTypes. If that owner is a user account with a weak password, it can be Kerberoasted.',
    },
    'ap-req': {
      beginner: 'The computer gives the ticket to the file server when it connects. The domain controller isn’t involved this time.',
      expert: 'The AP-REQ travels in a SPNEGO token in the SMB2 SESSION_SETUP request. The server keeps a replay cache of recent authenticators.',
    },
    validate: {
      beginner: 'The file server unlocks the ticket with its own key, sees it’s from Alex and which groups Alex is in, then checks whether Alex is allowed into the folder.',
      expert: 'The PAC carries the user and group SIDs with server and KDC checksums. The server builds the access token from it; for most services, validating the PAC with a DC is optional.',
    },
    recap: {
      beginner: 'The server can prove it’s genuine too, and Alex is in. Three short conversations, and the password never left Alex’s computer.',
      expert: 'With mutual authentication, AP-REP returns the authenticator’s ctime and cusec encrypted with the service session key. Six messages in all: AS, TGS and AP, each a request and a reply.',
    },
  },
  'tcp-handshake': {
    listen: {
      beginner: 'A web server waits for visitors on a numbered door called a port. Before any web page can be sent, the two computers have to agree how they’ll keep track of what they send.',
      expert: 'The server socket is in LISTEN. The client picks an ephemeral source port: IANA suggests 49152–65535, which Windows uses; Linux defaults to 32768–60999.',
    },
    syn: {
      beginner: 'The client says “hello, can we talk?” and picks a random starting number to label everything it sends.',
      expert: 'The ISN comes from a keyed hash of the connection 4-tuple plus a clock (RFC 6528). Options negotiated here include MSS, SACK permitted, window scale and timestamps.',
    },
    synack: {
      beginner: 'The server replies “yes, and hello back”, picks its own random starting number, and confirms it heard the client.',
      expert: 'ack = client ISN + 1, because a SYN consumes one sequence number. Under a SYN flood, a server can use SYN cookies to avoid keeping state until the final ACK arrives.',
    },
    ack: {
      beginner: 'The client confirms it heard the server. Both sides know the other is listening, and the connection is open.',
      expert: 'Both sides are ESTABLISHED. The client can send data with this ACK; TCP Fast Open (RFC 7413) goes further and carries data in the SYN of a repeat connection.',
    },
    data: {
      beginner: 'Data flows, and the receiver confirms what arrived. Anything that goes missing is sent again, so nothing is lost.',
      expert: 'ACKs are cumulative; SACK (RFC 2018) reports out-of-order blocks. The retransmission timeout follows RFC 6298, and receivers often delay ACKs to send fewer of them.',
    },
    fin1: {
      beginner: 'To hang up, the client says it has finished sending. The server agrees but may still have a little left to send.',
      expert: 'The client goes FIN_WAIT_1, then FIN_WAIT_2 when the FIN is acknowledged; the server sits in CLOSE_WAIT until its application closes the socket. Lots of CLOSE_WAIT points at an application bug.',
    },
    fin2: {
      beginner: 'The server hangs up too. The client waits a short while before forgetting the call, so late packets can’t confuse a new one.',
      expert: 'The side that closes first holds TIME_WAIT for 2×MSL; Linux uses a fixed 60 seconds. Many short outbound connections can exhaust ephemeral ports this way.',
    },
    failures: {
      beginner: 'If nobody is listening, the server replies “no” straight away. If a firewall quietly blocks the request, the client keeps trying and eventually gives up.',
      expert: 'A closed port returns RST (connection refused). A dropped SYN is retried with exponential backoff; Linux defaults to 6 retries (tcp_syn_retries), about two minutes before timing out.',
    },
  },
}

/** The scene with its Beginner and Expert captions attached (unknown step ids are ignored; the tests catch them). */
export function withDepths(scene: Scene): Scene {
  const d = DEPTHS[scene.slug]
  if (!d) return scene
  return { ...scene, steps: scene.steps.map((s) => (d[s.id] ? { ...s, depths: d[s.id] } : s)) }
}
