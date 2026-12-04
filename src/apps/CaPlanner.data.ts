/** Reference data for the Conditional Access planner: roles, apps, guest types and platforms. */

/** Built-in Entra directory roles (role template IDs, which is what Conditional Access stores). */
export const ROLES: { id: string; name: string; admin14?: boolean }[] = [
  { id: '62e90394-69f5-4237-9190-012177145e10', name: 'Global Administrator', admin14: true },
  { id: 'e8611ab8-c189-46e8-94e1-60213ab1f814', name: 'Privileged Role Administrator', admin14: true },
  { id: '7be44c8a-adaf-4e2a-84d6-ab2649e08a13', name: 'Privileged Authentication Administrator', admin14: true },
  { id: '194ae4cb-b126-40b2-bd5b-6091b380977d', name: 'Security Administrator', admin14: true },
  { id: 'b1be1c3e-b65d-4f19-8427-f6fa0d97feb9', name: 'Conditional Access Administrator', admin14: true },
  { id: '29232cdf-9323-42fd-ade2-1d097af3e4de', name: 'Exchange Administrator', admin14: true },
  { id: 'f28a1f50-f6e7-4571-818b-6a12f2af6b6c', name: 'SharePoint Administrator', admin14: true },
  { id: 'fe930be7-5e62-47db-91af-98c3a49a38b1', name: 'User Administrator', admin14: true },
  { id: '729827e3-9c14-49f7-bb1b-9608f156bbb8', name: 'Helpdesk Administrator', admin14: true },
  { id: '966707d0-3269-4727-9be2-8c3a10f19b9d', name: 'Password Administrator', admin14: true },
  { id: 'c4e39bd9-1100-46d3-8c65-fb160da0071f', name: 'Authentication Administrator', admin14: true },
  { id: '9b895d92-2cd3-44c7-9d02-a6ac2d5ea5c3', name: 'Application Administrator', admin14: true },
  { id: '158c047a-c907-4556-b7ef-446551a6b5f7', name: 'Cloud Application Administrator', admin14: true },
  { id: 'b0f54661-2d74-4c50-afa3-1ec803f12efe', name: 'Billing Administrator', admin14: true },
  { id: '3a2c62db-5318-420d-8d74-23affee5d9d5', name: 'Intune Administrator' },
  { id: '69091246-20e8-4a56-aa4d-066075b2a7a8', name: 'Teams Administrator' },
  { id: '8ac3fc64-6eca-42ea-9e69-59f4c7b60eb2', name: 'Hybrid Identity Administrator' },
  { id: '17315797-102d-40b4-93e0-432062caca18', name: 'Compliance Administrator' },
  { id: '0526716b-113d-4c15-b2c8-68e3c22b9f80', name: 'Authentication Policy Administrator' },
  { id: 'fdd7a751-b60b-444a-984c-02652fe8fa1c', name: 'Groups Administrator' },
  { id: '4d6ac14f-3453-41d0-bef9-a3e0c569773a', name: 'License Administrator' },
  { id: '7698a772-787b-4ac8-901f-60d6b08affd2', name: 'Cloud Device Administrator' },
  { id: '5f2222b1-57c3-48ba-8ad5-d4759f1fde6f', name: 'Security Operator' },
  { id: '11648597-926c-4cf3-9c36-bcebb0ba8dcc', name: 'Power Platform Administrator' },
  { id: '44367163-eba1-44c3-98af-f5787879f96a', name: 'Dynamics 365 Administrator' },
  { id: 'f2ef992c-3afb-46b9-b7cf-a126ee74c451', name: 'Global Reader' },
  { id: '5d6b6bb7-de71-4623-b4af-96380a352509', name: 'Security Reader' },
]
/** The 14 roles in Microsoft's “Require MFA for administrators” template. */
export const ADMIN_ROLE_IDS = ROLES.filter((r) => r.admin14).map((r) => r.id)
export const roleName = (id: string) => ROLES.find((r) => r.id === id)?.name ?? id

/** Keywords Conditional Access accepts in includeApplications. */
export const APP_KEYWORDS: Record<string, string> = {
  All: 'All resources (cloud apps)',
  Office365: 'Office 365 (Exchange, SharePoint, Teams and related apps)',
  MicrosoftAdminPortals: 'Microsoft admin portals',
  None: 'No resources',
}
/** Common first-party apps by application (client) ID. */
export const APPS: { id: string; name: string }[] = [
  { id: '797f4846-ba00-4fd7-ba43-dac1f8f63013', name: 'Windows Azure Service Management API (Azure portal, CLI, PowerShell)' },
  { id: '00000002-0000-0ff1-ce00-000000000000', name: 'Office 365 Exchange Online' },
  { id: '00000003-0000-0ff1-ce00-000000000000', name: 'Office 365 SharePoint Online' },
  { id: 'cc15fd57-2c6c-4117-a88c-83b1d56b4bbe', name: 'Microsoft Teams Services' },
  { id: '0000000a-0000-0000-c000-000000000000', name: 'Microsoft Intune' },
  { id: 'd4ebce55-015a-49b5-a083-c84d1797ae8c', name: 'Microsoft Intune Enrollment' },
  { id: '9cdead84-a844-4324-93f2-b2e6bb768d07', name: 'Azure Virtual Desktop' },
  { id: '0af06dc6-e4b5-4f28-818e-e78e62d137a5', name: 'Windows 365' },
  { id: '00000009-0000-0000-c000-000000000000', name: 'Power BI Service' },
  { id: '00000007-0000-0000-c000-000000000000', name: 'Dynamics CRM Online' },
  { id: '499b84ac-1321-427f-aa17-267ca6975798', name: 'Azure DevOps' },
]
export const appName = (id: string) => APP_KEYWORDS[id] ?? APPS.find((a) => a.id === id)?.name ?? id

export const USER_ACTIONS: Record<string, string> = {
  'urn:user:registersecurityinfo': 'Register security information (MFA and SSPR methods)',
  'urn:user:registerdevice': 'Register or join devices',
}

export const GUEST_TYPES: Record<string, string> = {
  internalGuest: 'Local guest users',
  b2bCollaborationGuest: 'B2B collaboration guests',
  b2bCollaborationMember: 'B2B collaboration members',
  b2bDirectConnectUser: 'B2B direct connect users (Teams shared channels)',
  otherExternalUser: 'Other external users',
  serviceProvider: 'Service provider users (GDAP partners)',
}

export const PLATFORMS: Record<string, string> = {
  all: 'Any device', android: 'Android', iOS: 'iOS / iPadOS', windows: 'Windows', macOS: 'macOS', linux: 'Linux', windowsPhone: 'Windows Phone',
}

export const CLIENT_APPS: Record<string, string> = {
  browser: 'Browser',
  mobileAppsAndDesktopClients: 'Mobile apps and desktop clients',
  exchangeActiveSync: 'Exchange ActiveSync (legacy)',
  other: 'Other clients (IMAP, POP, SMTP AUTH and older Office: legacy)',
}

export const GRANTS: Record<string, string> = {
  mfa: 'Require multifactor authentication',
  compliantDevice: 'Require device to be marked as compliant (Intune)',
  domainJoinedDevice: 'Require Microsoft Entra hybrid joined device',
  compliantApplication: 'Require app protection policy (Intune MAM)',
  passwordChange: 'Require password change',
  riskRemediation: 'Require risk remediation (self-remediate user risk)',
}

/** Built-in authentication strengths. */
export const STRENGTHS: Record<string, string> = {
  '00000000-0000-0000-0000-000000000002': 'Multifactor authentication',
  '00000000-0000-0000-0000-000000000003': 'Passwordless MFA',
  '00000000-0000-0000-0000-000000000004': 'Phishing-resistant MFA',
}
export const MFA_STRENGTH = '00000000-0000-0000-0000-000000000002'
export const PHISHING_RESISTANT = '00000000-0000-0000-0000-000000000004'

export const RISK = ['high', 'medium', 'low', 'none'] as const
export const INSIDER_RISK = ['elevated', 'moderate', 'minor'] as const

/** Common two-letter country codes for the picker hint (any ISO 3166 code is accepted). */
export const COUNTRY_RE = /^[A-Z]{2}$/
