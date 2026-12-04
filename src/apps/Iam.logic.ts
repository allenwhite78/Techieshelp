/** Identity & access blueprint: rule-based recommendations from users, apps and requirements. */

export type Inputs = {
  users: string[] // employees, partners, customers, workloads
  apps: string[] // saas, web, spa, mobile, legacy, api, servers
  idp: 'entra' | 'okta' | 'google' | 'ad' | 'none'
  assurance: 'standard' | 'high'
  devices: 'managed' | 'mixed' | 'byod'
  size: 'small' | 'medium' | 'large'
}

export const DEFAULTS: Inputs = { users: ['employees', 'partners'], apps: ['saas', 'web', 'api', 'legacy'], idp: 'entra', assurance: 'standard', devices: 'mixed', size: 'medium' }

export type Section = { title: string; items: { text: string; detail?: string }[] }

const IDP_NAME: Record<Inputs['idp'], string> = { entra: 'Microsoft Entra ID', okta: 'Okta', google: 'Google Workspace / Cloud Identity', ad: 'Active Directory', none: '' }

export function blueprint(i: Inputs): Section[] {
  const has = (k: string) => i.users.includes(k)
  const app = (k: string) => i.apps.includes(k)
  const out: Section[] = []

  // 1. Identity provider
  const idp: Section = { title: 'Identity provider', items: [] }
  if (i.idp === 'none') idp.items.push({ text: `Adopt a cloud identity provider (Microsoft Entra ID if you use Microsoft 365, otherwise Okta or Google)`, detail: 'One place for sign-in, MFA, lifecycle and audit for every app.' })
  else if (i.idp === 'ad') idp.items.push({ text: 'Extend Active Directory to a cloud identity provider', detail: 'Sync identities with Entra Connect Sync or Cloud Sync (or Okta’s AD agent) so cloud and SaaS apps get modern sign-in; keep AD for legacy Kerberos/LDAP apps.' })
  else idp.items.push({ text: `Use ${IDP_NAME[i.idp]} as the single workforce identity provider`, detail: 'Every app federates to it; no app-specific passwords.' })
  if (has('customers')) idp.items.push({ text: 'Run a separate customer identity (CIAM) tenant', detail: 'Microsoft Entra External ID, Auth0, Amazon Cognito or similar: self-service sign-up, social logins and branding, isolated from staff accounts.' })
  if (has('partners')) idp.items.push({ text: 'Invite partners as guests from their own identity provider', detail: i.idp === 'entra' ? 'Entra B2B collaboration with cross-tenant access settings; trust their MFA only if you trust their tenant.' : 'B2B federation so partners use their own accounts, with access reviews and expiry.' })
  out.push(idp)

  // 2. Protocols per app type
  const proto: Section = { title: 'How each app signs in', items: [] }
  if (app('saas')) proto.items.push({ text: 'SaaS apps: SAML 2.0 or OIDC single sign-on from the gallery, plus SCIM provisioning', detail: 'SCIM creates and removes accounts automatically when people join or leave.' })
  if (app('web')) proto.items.push({ text: 'Your server-side web apps: OpenID Connect (authorization code flow)', detail: 'Use a maintained library (MSAL, Microsoft.Identity.Web, oidc-client, Spring Security) rather than writing token handling yourself.' })
  if (app('spa') || app('mobile')) proto.items.push({ text: 'Single-page and mobile apps: OIDC authorization code flow with PKCE', detail: 'Never the implicit flow or embedded client secrets. Consider a backend-for-frontend so tokens stay off the browser.' })
  if (app('api')) proto.items.push({ text: 'APIs: OAuth 2.0 bearer tokens, validated for issuer, audience, expiry and scopes or roles', detail: 'Use scopes for delegated user access and app roles for service-to-service.' })
  if (app('servers') || has('workloads')) proto.items.push({ text: 'Workloads and automation: managed identities or workload identity federation, not stored secrets', detail: 'Azure managed identities, AWS IAM roles, GitHub Actions OIDC federation. Where a secret is unavoidable, use certificates in a vault and rotate them.' })
  if (app('legacy')) proto.items.push({ text: 'Legacy apps (Kerberos, LDAP, header-based): publish through an identity-aware proxy', detail: i.idp === 'entra' ? 'Entra Application Proxy or Private Access adds pre-authentication and Conditional Access without changing the app.' : 'An identity-aware proxy (e.g. Okta Access Gateway, Cloudflare Access) adds SSO and MFA in front of the app.' })
  out.push(proto)

  // 3. Authentication strength
  const mfa: Section = { title: 'Authentication', items: [] }
  mfa.items.push({ text: i.assurance === 'high' ? 'Phishing-resistant MFA for everyone: FIDO2 keys, passkeys or Windows Hello for Business' : 'MFA for everyone, with phishing-resistant methods for admins', detail: 'Turn off SMS and voice where you can; use number matching for app approvals.' })
  mfa.items.push({ text: 'Block legacy authentication protocols', detail: 'They can’t do MFA.' })
  mfa.items.push({ text: 'Two monitored break-glass accounts excluded from policies', detail: 'Cloud-only, strong credentials or FIDO2 keys, alerts on any sign-in.' })
  if (has('customers')) mfa.items.push({ text: 'Customers: passkeys or email/SMS one-time codes, with bot and fraud protection on sign-up', detail: 'Balance friction against risk: step up for payments and account changes.' })
  out.push(mfa)

  // 4. Zero Trust access decisions
  const zt: Section = { title: 'Zero Trust access policies', items: [] }
  zt.items.push({ text: 'Evaluate every sign-in: user, device, location, app and risk', detail: i.idp === 'entra' ? 'Conditional Access (see our Conditional Access Policy Planner).' : 'Your IdP’s access policies (e.g. Okta authentication policies).' })
  if (i.devices !== 'byod') zt.items.push({ text: 'Require a compliant or managed device for sensitive apps', detail: 'Intune or your MDM reports device health to the identity provider.' })
  if (i.devices !== 'managed') zt.items.push({ text: 'Unmanaged devices: browser-only access with session controls', detail: 'Block downloads or require app protection policies on BYOD.' })
  if (i.assurance === 'high') zt.items.push({ text: 'Risk-based policies: block or step up on risky sign-ins and users', detail: 'Needs Entra ID P2, Okta ThreatInsight or equivalent.' })
  out.push(zt)

  // 5. Authorisation and lifecycle
  const az: Section = { title: 'Authorisation and lifecycle', items: [] }
  az.items.push({ text: 'Drive access from HR: joiners, movers and leavers update accounts automatically', detail: 'HR-driven provisioning (Workday, SuccessFactors, etc.) into the IdP, then SCIM to apps.' })
  az.items.push({ text: 'Grant app access to groups or roles, never individuals', detail: i.size !== 'small' ? 'Package common access as access packages / birthright roles.' : undefined })
  az.items.push({ text: 'Privileged access: just-in-time admin roles with approval', detail: i.idp === 'entra' ? 'Entra Privileged Identity Management (P2).' : 'A PAM tool or your IdP’s just-in-time admin feature.' })
  if (has('partners') || i.size !== 'small') az.items.push({ text: 'Regular access reviews for guests and privileged roles', detail: 'Quarterly for admins, at least yearly for guests, with automatic removal if not confirmed.' })
  out.push(az)

  // 6. Monitoring
  out.push({ title: 'Monitoring', items: [
    { text: 'Send sign-in and audit logs to your SIEM', detail: 'Keep at least a year; alert on break-glass use, new admin roles, MFA changes and OAuth consent grants.' },
    { text: 'Restrict user consent to third-party apps', detail: 'Allow verified publishers and low-risk permissions only, with an admin consent workflow.' },
  ] })
  return out
}

export function toMarkdown(i: Inputs, s: Section[]): string {
  return ['# Identity & access blueprint', '', `Users: ${i.users.join(', ') || '—'} · Apps: ${i.apps.join(', ') || '—'} · Assurance: ${i.assurance}`, '', ...s.flatMap((sec) => [`## ${sec.title}`, '', ...sec.items.map((it) => `- **${it.text}**${it.detail ? `. ${it.detail}` : ''}`), ''])].join('\n')
}
