/**
 * IT security policy pack: organisation profile, policies and clauses, each clause mapped to
 * ISO/IEC 27001:2022 Annex A controls and the five Cyber Essentials technical controls
 * (requirements v3.2, 2025). Clause text is written from the profile.
 */

export type Sector = 'general' | 'public' | 'health' | 'finance' | 'education' | 'charity'
export type Platform = 'microsoft' | 'google' | 'mixed'
export type Byod = 'none' | 'web' | 'apps' | 'enrolled'
export type Remote = 'office' | 'hybrid' | 'remote'
export type RemoteAccess = 'vpn' | 'ztna' | 'cloud'
export type Mfa = 'all' | 'remote-admin' | 'none'
export type MfaMethod = 'phishing-resistant' | 'app' | 'sms'
export type Media = 'blocked' | 'encrypted' | 'allowed'
export type Scheme = 'four' | 'three' | 'gov'

export type Profile = {
  org: string
  owner: string // role that owns the policies
  approver: string
  contact: string // security contact email
  serviceDesk: string
  effective: string // YYYY-MM-DD
  version: string
  reviewMonths: number
  sector: Sector
  platform: Platform
  // Authentication
  mfa: Mfa
  mfaMethod: MfaMethod
  pwMin: number
  blocklist: boolean
  lockout: number // failed attempts before lockout or throttling; 0 = none
  expiryDays: number // 0 = only on suspected compromise
  passwordManager: boolean
  adminSeparate: boolean
  // Access
  leaverHours: number
  reviewAccessMonths: number
  // Devices
  byod: Byod
  encryption: boolean
  screenLockMins: number
  pinMin: number
  media: Media
  // Remote
  remote: Remote
  remoteAccess: RemoteAccess
  travelApproval: boolean
  // Operations
  patchDays: number // critical and high-risk updates
  otherPatchDays: number
  edr: boolean
  allowList: boolean
  backupFreq: 'hourly' | 'daily' | 'weekly'
  backupRetentionDays: number
  immutable: boolean
  restoreTestMonths: number
  logDays: number
  // People
  trainingMonths: number
  phishingSims: boolean
  // Data
  scheme: Scheme
  externalForwarding: boolean // false = auto-forwarding to external addresses blocked
  aiApprovedOnly: boolean
  cleanDesk: boolean
  supplierReview: boolean
  ukGdpr: boolean
}

export const SECTOR_LABEL: Record<Sector, string> = { general: 'Private sector (general)', public: 'Public sector', health: 'Health and social care', finance: 'Financial services', education: 'Education', charity: 'Charity / not-for-profit' }
export const PLATFORM_LABEL: Record<Platform, string> = { microsoft: 'Microsoft 365', google: 'Google Workspace', mixed: 'Mixed / other' }
export const BYOD_LABEL: Record<Byod, string> = {
  none: 'Not allowed: company devices only',
  web: 'Web access only (browser, no downloads)',
  apps: 'Approved apps with app protection (MAM)',
  enrolled: 'Allowed if enrolled in device management (MDM)',
}

/** ISO/IEC 27001:2022 Annex A controls used by the pack. */
export const ISO: Record<string, string> = {
  '5.1': 'Policies for information security',
  '5.2': 'Information security roles and responsibilities',
  '5.4': 'Management responsibilities',
  '5.9': 'Inventory of information and other associated assets',
  '5.10': 'Acceptable use of information and other associated assets',
  '5.11': 'Return of assets',
  '5.12': 'Classification of information',
  '5.13': 'Labelling of information',
  '5.14': 'Information transfer',
  '5.15': 'Access control',
  '5.16': 'Identity management',
  '5.17': 'Authentication information',
  '5.18': 'Access rights',
  '5.19': 'Information security in supplier relationships',
  '5.20': 'Addressing information security within supplier agreements',
  '5.22': 'Monitoring, review and change management of supplier services',
  '5.23': 'Information security for use of cloud services',
  '5.24': 'Information security incident management planning and preparation',
  '5.25': 'Assessment and decision on information security events',
  '5.26': 'Response to information security incidents',
  '5.27': 'Learning from information security incidents',
  '5.28': 'Collection of evidence',
  '5.30': 'ICT readiness for business continuity',
  '5.31': 'Legal, statutory, regulatory and contractual requirements',
  '5.34': 'Privacy and protection of PII',
  '5.36': 'Compliance with policies, rules and standards for information security',
  '5.37': 'Documented operating procedures',
  '6.2': 'Terms and conditions of employment',
  '6.3': 'Information security awareness, education and training',
  '6.4': 'Disciplinary process',
  '6.5': 'Responsibilities after termination or change of employment',
  '6.7': 'Remote working',
  '6.8': 'Information security event reporting',
  '7.7': 'Clear desk and clear screen',
  '7.9': 'Security of assets off-premises',
  '7.10': 'Storage media',
  '7.14': 'Secure disposal or re-use of equipment',
  '8.1': 'User endpoint devices',
  '8.2': 'Privileged access rights',
  '8.3': 'Information access restriction',
  '8.5': 'Secure authentication',
  '8.7': 'Protection against malware',
  '8.8': 'Management of technical vulnerabilities',
  '8.9': 'Configuration management',
  '8.10': 'Information deletion',
  '8.12': 'Data leakage prevention',
  '8.13': 'Information backup',
  '8.15': 'Logging',
  '8.16': 'Monitoring activities',
  '8.19': 'Installation of software on operational systems',
  '8.20': 'Networks security',
  '8.21': 'Security of network services',
  '8.22': 'Segregation of networks',
  '8.23': 'Web filtering',
  '8.24': 'Use of cryptography',
}

export type CeControl = 'firewalls' | 'config' | 'updates' | 'access' | 'malware'
export const CE: Record<CeControl, string> = {
  firewalls: 'Firewalls',
  config: 'Secure configuration',
  updates: 'Security update management',
  access: 'User access control',
  malware: 'Malware protection',
}

export type Clause = { id: string; text: (p: Profile) => string; iso: string[]; ce?: CeControl[]; when?: (p: Profile) => boolean }
export type Section = { title: string; clauses: Clause[] }
export type Policy = { id: string; title: string; purpose: (p: Profile) => string; scope?: (p: Profile) => string; sections: Section[] }

const c = (id: string, iso: string[], text: (p: Profile) => string, extra: Partial<Clause> = {}): Clause => ({ id, iso, text, ...extra })
const platformName = (p: Profile) => (p.platform === 'microsoft' ? 'Microsoft 365' : p.platform === 'google' ? 'Google Workspace' : 'our cloud services')
const storage = (p: Profile) => (p.platform === 'microsoft' ? 'OneDrive, SharePoint or Teams' : p.platform === 'google' ? 'Google Drive or shared drives' : 'approved company storage')
const hours = (h: number) => (h <= 0 ? 'immediately' : h === 1 ? 'within 1 hour' : h < 48 ? `within ${h} hours` : `within ${Math.round(h / 24)} days`)

export const LEVELS: Record<Scheme, { name: string; desc: string; email: string; store: string; dispose: string }[]> = {
  four: [
    { name: 'Public', desc: 'Approved for anyone to see, such as published web pages and marketing material.', email: 'No restrictions.', store: 'Any approved location.', dispose: 'Normal recycling.' },
    { name: 'Internal', desc: 'Day-to-day business information not meant for the public, such as procedures and internal news.', email: 'Internal freely; externally only for a business need.', store: 'Approved company storage.', dispose: 'Confidential waste or secure deletion.' },
    { name: 'Confidential', desc: 'Information that would cause harm if disclosed: personal data, contracts, financials, security details.', email: 'Only to named recipients who need it; externally encrypted or shared with a specific-people link.', store: 'Approved storage with restricted access; never on removable media unless encrypted.', dispose: 'Cross-cut shredding or certified secure deletion.' },
    { name: 'Strictly Confidential', desc: 'Information that would cause serious harm: board papers, M&A, special category personal data, credentials.', email: 'Encrypted only, to named individuals; no forwarding.', store: 'Restricted sites or libraries with named access only; labelled and encrypted.', dispose: 'Certified destruction with a record kept.' },
  ],
  three: [
    { name: 'Public', desc: 'Approved for anyone to see.', email: 'No restrictions.', store: 'Any approved location.', dispose: 'Normal recycling.' },
    { name: 'Internal', desc: 'Normal business information not for the public.', email: 'Internal freely; externally only for a business need.', store: 'Approved company storage.', dispose: 'Confidential waste or secure deletion.' },
    { name: 'Confidential', desc: 'Information that would cause harm if disclosed, including personal data.', email: 'Named recipients only; externally encrypted or via a specific-people link.', store: 'Restricted access; encrypted if on portable devices or media.', dispose: 'Cross-cut shredding or certified secure deletion.' },
  ],
  gov: [
    { name: 'OFFICIAL', desc: 'Most routine public sector business, operations and services.', email: 'Approved systems; external email to trusted partners over TLS.', store: 'Approved systems only.', dispose: 'Secure deletion; paper as confidential waste.' },
    { name: 'OFFICIAL-SENSITIVE', desc: 'OFFICIAL information where the need-to-know must be strictly enforced (a handling caveat, not a separate classification).', email: 'Named recipients with a need to know; mark the subject line.', store: 'Restricted access; never on personal devices.', dispose: 'Cross-cut shredding or certified destruction.' },
  ],
}

export const POLICIES: Policy[] = [
  {
    id: 'infosec',
    title: 'Information Security Policy',
    purpose: (p) => `This policy sets out how ${p.org} protects the confidentiality, integrity and availability of its information and systems, and the responsibilities of everyone who uses them. It is the top-level policy; the other policies in this pack set out the detail.`,
    scope: (p) => `All employees, contractors, temporary staff and third parties who use ${p.org} information or systems, wherever they work and whatever device they use.`,
    sections: [
      { title: 'Principles', clauses: [
        c('is-risk', ['5.1'], () => 'Security controls are chosen in proportion to the risk, and the risk is reviewed at least once a year and after significant change.'),
        c('is-need', ['5.15'], () => 'People have access only to the information they need for their role (least privilege and need to know).'),
        c('is-design', ['5.1', '8.9'], () => 'New systems and changes are secure by design and by default; security requirements are agreed before purchase or build.'),
        c('is-law', ['5.31', '5.34'], (p) => `We meet our legal, regulatory and contractual obligations${p.ukGdpr ? ', including UK GDPR and the Data Protection Act 2018' : ''}.`),
      ] },
      { title: 'Roles and responsibilities', clauses: [
        c('is-owner', ['5.2'], (p) => `The ${p.owner} owns this policy pack, maintains the information security risk register and reports on security to the ${p.approver}.`),
        c('is-mgmt', ['5.4'], () => 'Managers make sure their teams understand and follow these policies and that access for their staff is correct.'),
        c('is-staff', ['5.2', '6.8'], (p) => `Everyone is responsible for protecting the information they use and for reporting suspected incidents straight away to ${p.serviceDesk} or ${p.contact}.`),
        c('is-supplier', ['5.19'], () => 'Suppliers who handle our information or systems must meet equivalent security requirements, set out in their contracts.'),
      ] },
      { title: 'Compliance', clauses: [
        c('is-check', ['5.36'], () => 'Compliance with these policies is checked through technical controls, audits and reviews.'),
        c('is-breach', ['6.4'], () => 'Breaching these policies may lead to disciplinary action, up to and including dismissal, and to legal action where the law has been broken.'),
        c('is-except', ['5.1'], (p) => `Exceptions must be requested in writing, risk-assessed and approved by the ${p.owner}, recorded in the exceptions register with an expiry date, and reviewed before they expire.`),
        c('is-review', ['5.1'], (p) => `This pack is reviewed at least every ${p.reviewMonths} months, and after significant incidents or changes.`),
      ] },
    ],
  },
  {
    id: 'aup',
    title: 'Acceptable Use Policy',
    purpose: (p) => `This policy explains how you may use ${p.org} systems, devices, email, internet and information, so that we can work flexibly while keeping information safe.`,
    sections: [
      { title: 'General use', clauses: [
        c('aup-business', ['5.10'], () => 'Company systems are provided for business use. Limited personal use is allowed if it is lawful, does not interfere with your work, and does not breach this policy.'),
        c('aup-prohibited', ['5.10', '8.23'], () => 'You must not access, store or send material that is illegal, discriminatory, harassing, sexually explicit or extremist, or use company systems for personal business or gambling.'),
        c('aup-software', ['8.19'], () => 'Only install software provided or approved by IT. Do not disable security tools or try to bypass security controls.'),
        c('aup-own', ['5.10'], (p) => `Store work information only in ${storage(p)}. Do not keep work files on personal storage, personal cloud accounts or personal email.`),
        c('aup-return', ['5.11', '6.5'], () => 'Return all company equipment, data and access cards when you leave or when asked.'),
      ] },
      { title: 'Email and messaging', clauses: [
        c('aup-email-personal', ['5.14'], () => 'Do not use personal email or personal messaging apps for company business.'),
        c('aup-forward', ['8.12', '5.14'], (p) => (p.externalForwarding ? 'Do not set up automatic forwarding of company email to external addresses without approval from IT.' : 'Automatic forwarding of company email to external addresses is blocked.')),
        c('aup-phish', ['6.8', '8.7'], () => 'Be cautious with unexpected links, attachments and requests for payment, passwords or data. Report suspicious messages with the report button or to the service desk; do not forward them to colleagues.'),
        c('aup-payment', ['5.14'], () => 'Requests to change bank details or make urgent payments must be verified by phone using a number you already hold, never one given in the message.'),
      ] },
      { title: 'Internet, social media and AI tools', clauses: [
        c('aup-web', ['8.23'], () => 'Web filtering blocks categories of sites that are malicious or inappropriate. Ask IT if you need a blocked site for work.'),
        c('aup-social', ['5.10'], (p) => `Do not post confidential information or speak on behalf of ${p.org} on social media unless you are authorised to.`),
        c('aup-ai', ['5.10', '8.12'], (p) => (p.aiApprovedOnly ? 'Use only AI tools approved by IT for work. Never enter Confidential information, personal data or credentials into unapproved AI tools, and check AI output for accuracy before you rely on it.' : 'You may use AI tools for work, but never enter Confidential information, personal data or credentials into them, and check AI output for accuracy before you rely on it.')),
      ] },
      { title: 'Monitoring', clauses: [
        c('aup-monitor', ['8.16', '5.34'], (p) => `${p.org} monitors the use of its systems to protect them and to meet legal obligations, in line with the law and our privacy notice. Monitoring is proportionate and is not used to read personal communications without a lawful reason.`),
      ] },
    ],
  },
  {
    id: 'auth',
    title: 'Password and Authentication Policy',
    purpose: (p) => `This policy sets the rules for passwords, multi-factor authentication (MFA) and accounts used to access ${p.org} systems.`,
    sections: [
      { title: 'Multi-factor authentication', clauses: [
        c('auth-mfa', ['8.5'], (p) => (p.mfa === 'all' ? `MFA is required for every user on ${platformName(p)} and all other cloud services that support it, from any location.` : p.mfa === 'remote-admin' ? 'MFA is required for administrators and for all access from outside the office network.' : 'MFA is used where it has been enabled for a system.'), { ce: ['access'] }),
        c('auth-method', ['8.5'], (p) => (p.mfaMethod === 'phishing-resistant' ? 'Use phishing-resistant methods (passkeys, FIDO2 security keys or Windows Hello for Business). Administrators must use them.' : p.mfaMethod === 'app' ? 'Use an authenticator app with number matching, or a passkey. Text message and voice codes are only used as a temporary fallback.' : 'Text message codes are accepted, but authenticator apps or passkeys should be used wherever possible.')),
        c('auth-prompts', ['6.8'], () => 'Never approve an MFA prompt you did not start. Report unexpected prompts immediately: they mean someone has your password.'),
      ] },
      { title: 'Passwords', clauses: [
        c('auth-length', ['5.17'], (p) => `Passwords must be at least ${p.pwMin} characters long. Long passphrases, such as three random words, are encouraged; there are no other complexity rules.`, { ce: ['access'] }),
        c('auth-blocklist', ['5.17'], () => 'Common, guessable and previously breached passwords are blocked automatically.', { ce: ['access'], when: (p) => p.blocklist }),
        c('auth-lockout', ['8.5'], (p) => `Accounts are locked or slowed down after no more than ${p.lockout} failed sign-in attempts.`, { ce: ['access'], when: (p) => p.lockout > 0 }),
        c('auth-expiry', ['5.17'], (p) => (p.expiryDays > 0 ? `Passwords must be changed every ${p.expiryDays} days, and immediately if they may have been compromised.` : 'Passwords do not expire on a schedule. Change your password immediately if you think it may have been seen, shared or compromised.')),
        c('auth-unique', ['5.17'], () => 'Do not reuse your work password anywhere else, and never share it with anyone, including IT staff.'),
        c('auth-manager', ['5.17'], () => 'Use the company-approved password manager to store passwords. Do not write passwords down or keep them in documents or browsers on shared devices.', { when: (p) => p.passwordManager }),
        c('auth-default', ['5.17', '8.9'], () => 'Default and vendor-supplied passwords are changed before any device or system goes into use.', { ce: ['config'] }),
      ] },
      { title: 'Device unlocking', clauses: [
        c('auth-pin', ['8.1'], (p) => `Devices are unlocked with biometrics, a password, or a PIN of at least ${p.pinMin} characters.`, { ce: ['config'] }),
      ] },
      { title: 'Administrator and service accounts', clauses: [
        c('auth-admin', ['8.2'], () => 'Administrators use a separate administrator account that is not used for email, web browsing or day-to-day work.', { ce: ['access'], when: (p) => p.adminSeparate }),
        c('auth-admin-mfa', ['8.2', '8.5'], () => 'Administrator accounts always require MFA, and privileged roles are granted just in time where the platform supports it.', { ce: ['access'] }),
        c('auth-service', ['8.2', '5.17'], () => 'Service accounts are named, owned, given only the permissions they need, and have long random passwords or certificate or managed identities, stored in a secrets vault.'),
        c('auth-shared', ['5.16'], () => 'Shared accounts are not allowed except where unavoidable; any that remain are approved, owned and logged.'),
      ] },
    ],
  },
  {
    id: 'access',
    title: 'Access Control Policy',
    purpose: (p) => `This policy sets out how access to ${p.org} systems and information is requested, approved, reviewed and removed.`,
    sections: [
      { title: 'Granting access', clauses: [
        c('ac-least', ['5.15', '8.3'], () => 'Access is based on role and need to know, and is the minimum needed to do the job.'),
        c('ac-request', ['5.18'], () => 'Access is requested through the service desk and approved by the line manager and, for sensitive systems, the system owner.'),
        c('ac-unique', ['5.16'], () => 'Everyone has their own named account. Accounts are never shared.', { ce: ['access'] }),
        c('ac-groups', ['5.18'], () => 'Permissions are granted to groups or roles rather than to individuals wherever the system allows.'),
      ] },
      { title: 'Joiners, movers and leavers', clauses: [
        c('ac-joiner', ['5.16', '6.2'], () => 'New starters receive access on their first day, after accepting this policy pack.'),
        c('ac-mover', ['5.18'], () => 'When someone changes role, access they no longer need is removed within five working days.'),
        c('ac-leaver', ['5.18', '6.5'], (p) => `When someone leaves, their accounts are disabled ${hours(p.leaverHours)} of their departure (immediately for dismissals), and their data is transferred or deleted under the retention schedule.`, { ce: ['access'] }),
      ] },
      { title: 'Privileged access', clauses: [
        c('ac-priv', ['8.2'], () => 'Administrative access is restricted to named people, granted only when needed, and logged.', { ce: ['access'] }),
        c('ac-priv-review', ['8.2', '5.18'], () => 'Privileged access is reviewed every three months.'),
      ] },
      { title: 'Reviews', clauses: [
        c('ac-review', ['5.18'], (p) => `System owners review who has access to their systems at least every ${p.reviewAccessMonths} months, and remove access that is no longer needed.`),
        c('ac-dormant', ['5.18'], () => 'Accounts not used for 90 days are disabled unless the owner confirms they are still needed.', { ce: ['access'] }),
      ] },
    ],
  },
  {
    id: 'data',
    title: 'Data Classification and Handling Policy',
    purpose: (p) => `This policy explains how ${p.org} classifies information and how each class must be handled, shared, stored and disposed of.`,
    sections: [
      { title: 'Classification', clauses: [
        c('dh-owner', ['5.9', '5.12'], () => 'Every information asset has an owner who decides its classification.'),
        c('dh-default', ['5.12'], (p) => `Information is ${p.scheme === 'gov' ? 'OFFICIAL' : 'Internal'} unless it is marked otherwise.`),
        c('dh-label', ['5.13'], (p) => (p.platform === 'microsoft' ? 'Documents and emails above the default level are labelled with a sensitivity label, which applies protection such as encryption automatically.' : 'Documents and emails above the default level are marked with their classification in the header or subject line.')),
      ] },
      { title: 'Sharing and transfer', clauses: [
        c('dh-share', ['5.14'], () => 'Share files with links to specific people rather than sending attachments, and never with “anyone with the link” for Confidential information.'),
        c('dh-transfer', ['5.14', '8.24'], () => 'Confidential information sent outside the organisation is encrypted in transit and, where it leaves our control, at rest.'),
        c('dh-dlp', ['8.12'], () => 'Data loss prevention rules may warn about or block sharing of sensitive information such as payment card or national insurance numbers.'),
        c('dh-print', ['5.10', '7.7'], () => 'Print Confidential information only when necessary, collect it immediately, and store it securely.'),
      ] },
      { title: 'Personal data', clauses: [
        c('dh-gdpr', ['5.34', '5.31'], () => 'Personal data is processed lawfully, kept to the minimum needed, kept accurate, retained only as long as the retention schedule allows, and protected appropriately. The Data Protection Officer or privacy lead is consulted on new uses of personal data.', { when: (p) => p.ukGdpr }),
      ] },
      { title: 'Retention and disposal', clauses: [
        c('dh-retain', ['5.31', '8.10'], () => 'Information is kept in line with the retention schedule and deleted securely when it is no longer needed.'),
        c('dh-dispose', ['7.14', '8.10'], () => 'Devices and media are wiped or destroyed by an approved provider, and a certificate of destruction is kept.'),
      ] },
    ],
  },
  {
    id: 'devices',
    title: 'Device and Mobile Policy',
    purpose: (p) => `This policy covers laptops, desktops, tablets and phones used to access ${p.org} information, including personal devices.`,
    sections: [
      { title: 'Company devices', clauses: [
        c('dev-managed', ['8.1', '8.9'], () => 'Company devices are set up and managed centrally, with a standard secure configuration, and unnecessary software and accounts removed.', { ce: ['config'] }),
        c('dev-encrypt', ['8.1', '8.24'], () => 'Device storage is encrypted (BitLocker, FileVault or the mobile platform’s built-in encryption).', { when: (p) => p.encryption }),
        c('dev-lock', ['7.7', '8.1'], (p) => `Screens lock automatically after ${p.screenLockMins} minutes of inactivity. Lock your device whenever you leave it.`),
        c('dev-autorun', ['8.7', '8.9'], () => 'Auto-run and auto-play are disabled.', { ce: ['config'] }),
        c('dev-firewall', ['8.20'], () => 'The device firewall is on and configured to block unapproved inbound connections.', { ce: ['firewalls'] }),
        c('dev-supported', ['8.8'], () => 'Devices run operating systems and software that are still supported by the vendor with security updates.', { ce: ['updates'] }),
        c('dev-admin', ['8.2'], () => 'Users do not have local administrator rights on their devices.', { ce: ['access'] }),
        c('dev-lost', ['6.8', '7.9'], (p) => `Report lost or stolen devices to ${p.serviceDesk} immediately so they can be locked or wiped.`),
      ] },
      { title: 'Personal devices (BYOD)', clauses: [
        c('dev-byod', ['8.1'], (p) => ({
          none: 'Personal devices must not be used to access company email, files or systems, apart from MFA authenticator apps.',
          web: 'Personal devices may access company email and files through a web browser only. Downloading, syncing and saving company files on personal devices is blocked.',
          apps: 'Personal phones and tablets may access company information only through approved apps protected by app protection policies, which require a PIN, encrypt company data and stop it being copied into personal apps. Company data can be wiped from these apps without affecting personal data.',
          enrolled: 'Personal devices may access company information only if they are enrolled in device management and meet the same security requirements as company devices.',
        })[p.byod], { ce: ['config'] }),
        c('dev-byod-req', ['8.1', '8.8'], (p) => `Personal devices used for work must run a supported operating system with security updates applied, be protected by a PIN of at least ${p.pinMin} characters or biometrics, and not be jailbroken or rooted.`, { ce: ['updates', 'config'], when: (p) => p.byod !== 'none' }),
        c('dev-byod-wipe', ['8.10'], () => 'When you leave, or if a personal device is lost, company data on it will be removed. We will not access personal content.', { when: (p) => p.byod === 'apps' || p.byod === 'enrolled' }),
      ] },
      { title: 'Removable media', clauses: [
        c('dev-media', ['7.10', '8.12'], (p) => ({
          blocked: 'USB storage devices and other removable media are blocked. Use approved cloud storage or secure file transfer instead.',
          encrypted: 'Only company-issued, encrypted removable media may be used, and only when cloud sharing is not possible. Unencrypted media is read-only.',
          allowed: 'Removable media may be used, but Confidential information must not be stored on it unless it is encrypted.',
        })[p.media]),
      ] },
    ],
  },
  {
    id: 'remote',
    title: 'Remote Working Policy',
    purpose: (p) => `This policy covers working away from ${p.org} premises, including at home, on the move and abroad.`,
    sections: [
      { title: 'Where and how', clauses: [
        c('rw-access', ['6.7', '8.20'], (p) => ({
          vpn: 'Connect to internal systems through the company VPN. Cloud services are used directly with MFA.',
          ztna: 'Internal applications are reached through the zero-trust access service, which checks your identity and device on every connection.',
          cloud: 'Company systems are cloud services reached directly over the internet, protected by MFA and device checks; no VPN is needed.',
        })[p.remoteAccess]),
        c('rw-wifi', ['6.7', '8.20'], () => 'Avoid public Wi-Fi for sensitive work; use your phone’s hotspot instead. Never use public computers for company work.'),
        c('rw-home', ['6.7'], () => 'Make sure your home Wi-Fi uses WPA2 or WPA3 with a strong password, and the router’s default admin password has been changed.'),
        c('rw-privacy', ['6.7', '7.7'], () => 'Make sure others cannot see your screen or overhear confidential calls, and lock your device when you step away, even at home.'),
        c('rw-paper', ['6.7', '7.10'], () => 'Avoid printing at home. Any printed Confidential information must be stored securely and disposed of as confidential waste.'),
      ] },
      { title: 'Travel', clauses: [
        c('rw-abroad', ['6.7', '7.9'], (p) => (p.travelApproval ? 'Working from outside the UK needs approval in advance from your manager and IT, as some countries restrict encryption or require extra controls.' : 'Tell IT before working from outside the UK, as some countries restrict encryption or require extra controls.')),
        c('rw-carry', ['7.9'], () => 'Keep devices with you while travelling; never leave them in vehicles or check them in as hold luggage.'),
      ] },
    ],
  },
  {
    id: 'patch',
    title: 'Patch and Vulnerability Management Policy',
    purpose: (p) => `This policy makes sure ${p.org} systems stay supported and are updated quickly when security fixes are released.`,
    sections: [
      { title: 'Updates', clauses: [
        c('pv-critical', ['8.8'], (p) => `Updates that fix critical or high-risk vulnerabilities (CVSS 7.0 or above, or rated critical or high by the vendor) are installed within ${p.patchDays} days of release.`, { ce: ['updates'] }),
        c('pv-other', ['8.8'], (p) => `Other security updates are installed within ${p.otherPatchDays} days.`),
        c('pv-auto', ['8.8'], () => 'Automatic updates are enabled wherever possible.', { ce: ['updates'] }),
        c('pv-unsupported', ['8.8'], () => 'Software and devices that are no longer supported with security updates are removed or isolated from the internet and company network, with an approved exception and a removal date.', { ce: ['updates'] }),
        c('pv-firmware', ['8.8'], () => 'Firmware for routers, firewalls, switches, printers and other network devices is kept up to date.', { ce: ['updates', 'firewalls'] }),
      ] },
      { title: 'Vulnerabilities', clauses: [
        c('pv-scan', ['8.8'], () => 'Internet-facing systems are scanned for vulnerabilities at least monthly, and internal systems at least quarterly.'),
        c('pv-pentest', ['8.8'], () => 'Significant new or changed internet-facing systems are penetration tested before go-live and at least annually.'),
        c('pv-kev', ['8.8'], () => 'Vulnerabilities known to be actively exploited are treated as an emergency and fixed or mitigated as soon as possible.'),
        c('pv-inventory', ['5.9'], () => 'An up-to-date inventory of hardware and software is kept, so that affected systems can be found quickly.'),
      ] },
    ],
  },
  {
    id: 'malware',
    title: 'Malware Protection Policy',
    purpose: (p) => `This policy describes how ${p.org} prevents, detects and responds to malicious software.`,
    sections: [
      { title: 'Protection', clauses: [
        c('mw-av', ['8.7'], (p) => (p.edr ? 'Every device runs the company endpoint detection and response (EDR) service, kept up to date and monitored centrally.' : 'Every device runs anti-malware software that is updated automatically, scans files on access and blocks malicious websites.'), { ce: ['malware'] }),
        c('mw-allow', ['8.7', '8.19'], () => 'Only approved applications can run (application allow-listing), and new applications are approved before use.', { ce: ['malware'], when: (p) => p.allowList }),
        c('mw-tamper', ['8.7'], () => 'Users must not disable, uninstall or interfere with malware protection.'),
        c('mw-email', ['8.7', '8.23'], () => 'Email and web traffic are filtered for malicious attachments, links and sites.'),
        c('mw-macros', ['8.7', '8.9'], () => 'Office macros from the internet are blocked.', { ce: ['config'] }),
      ] },
      { title: 'If you suspect malware', clauses: [
        c('mw-report', ['6.8', '5.25'], (p) => `Disconnect the device from the network (turn off Wi-Fi), do not turn it off, and contact ${p.serviceDesk} immediately.`),
      ] },
    ],
  },
  {
    id: 'network',
    title: 'Network and Firewall Policy',
    purpose: (p) => `This policy covers the protection of ${p.org} networks and the devices at their edge.`,
    sections: [
      { title: 'Boundary firewalls', clauses: [
        c('nw-boundary', ['8.20'], () => 'Every internet connection is protected by a firewall that blocks inbound connections unless they are explicitly approved.', { ce: ['firewalls'] }),
        c('nw-rules', ['8.20', '5.37'], () => 'Each firewall rule that allows inbound traffic is documented with a business reason and an owner, and removed when no longer needed.', { ce: ['firewalls'] }),
        c('nw-admin', ['8.20', '8.5'], () => 'Firewall administration is not reachable from the internet, or is protected with MFA and restricted to approved addresses.', { ce: ['firewalls'] }),
        c('nw-default', ['8.20', '5.17'], () => 'Default administrator passwords on firewalls and routers are changed to strong, unique passwords.', { ce: ['firewalls', 'config'] }),
      ] },
      { title: 'Internal networks', clauses: [
        c('nw-segment', ['8.22'], () => 'Networks are segregated so that guest Wi-Fi, servers, user devices and building systems cannot reach each other unless needed.'),
        c('nw-wifi', ['8.20'], () => 'Company Wi-Fi uses WPA2-Enterprise or WPA3; guest Wi-Fi is separated from the company network.'),
        c('nw-services', ['8.21'], () => 'Network services from suppliers (internet, DNS, VPN) have agreed security features and service levels.'),
        c('nw-review', ['8.20'], () => 'Firewall rules and network diagrams are reviewed at least every six months.', { ce: ['firewalls'] }),
      ] },
    ],
  },
  {
    id: 'backup',
    title: 'Backup Policy',
    purpose: (p) => `This policy makes sure ${p.org} can recover its information and systems after deletion, failure, ransomware or disaster.`,
    sections: [
      { title: 'Backups', clauses: [
        c('bk-freq', ['8.13'], (p) => `Business systems are backed up ${p.backupFreq === 'hourly' ? 'at least hourly' : p.backupFreq === 'daily' ? 'at least daily' : 'at least weekly'}, and backups are kept for at least ${p.backupRetentionDays} days.`),
        c('bk-321', ['8.13'], () => 'There are at least three copies of important data, on two different types of storage, with one copy off-site.'),
        c('bk-immutable', ['8.13', '5.30'], () => 'At least one backup copy is offline or immutable, so it cannot be changed or deleted by ransomware or a compromised administrator account.', { when: (p) => p.immutable }),
        c('bk-saas', ['8.13', '5.23'], (p) => `Data in ${platformName(p)} and other SaaS services is backed up where the provider’s retention does not meet our recovery needs.`),
        c('bk-access', ['8.13', '8.2'], () => 'Backup systems use separate administrator credentials with MFA.'),
      ] },
      { title: 'Restores', clauses: [
        c('bk-test', ['8.13', '5.30'], (p) => `Restores are tested at least every ${p.restoreTestMonths} months, including a full system restore, and the results are recorded.`),
        c('bk-rto', ['5.30'], () => 'Recovery time and recovery point objectives are agreed with system owners and tested against.'),
      ] },
    ],
  },
  {
    id: 'incident',
    title: 'Incident Response Policy',
    purpose: (p) => `This policy sets out how ${p.org} reports, manages and learns from information security incidents, including personal data breaches.`,
    sections: [
      { title: 'Reporting', clauses: [
        c('ir-report', ['6.8'], (p) => `Report any suspected incident (a lost device, a suspicious email you clicked, data sent to the wrong person, unusual system behaviour) immediately to ${p.serviceDesk} or ${p.contact}. You will not be blamed for reporting in good faith.`),
        c('ir-noinvestigate', ['5.28'], () => 'Do not investigate on your own or delete evidence.'),
      ] },
      { title: 'Managing incidents', clauses: [
        c('ir-plan', ['5.24'], () => 'An incident response plan defines roles, contacts, severity levels and playbooks, and is tested at least once a year.'),
        c('ir-triage', ['5.25'], () => 'Each report is assessed, given a severity and logged.'),
        c('ir-contain', ['5.26'], () => 'Incidents are contained, eradicated and recovered from under the direction of the incident lead, with decisions and actions recorded.'),
        c('ir-evidence', ['5.28'], () => 'Evidence is preserved in a way that keeps it usable for legal or disciplinary action.'),
        c('ir-ico', ['5.34', '5.26'], () => 'Personal data breaches likely to result in a risk to people’s rights and freedoms are reported to the Information Commissioner’s Office within 72 hours of becoming aware of them, and affected people are told without undue delay if the risk is high.', { when: (p) => p.ukGdpr }),
        c('ir-external', ['5.26'], () => 'Serious incidents may also be reported to the National Cyber Security Centre, Action Fraud, regulators, insurers and customers as required.'),
      ] },
      { title: 'Learning', clauses: [
        c('ir-review', ['5.27'], () => 'A post-incident review is held for significant incidents, focusing on causes rather than blame, and actions are tracked to completion.'),
      ] },
    ],
  },
  {
    id: 'logging',
    title: 'Logging and Monitoring Policy',
    purpose: (p) => `This policy describes what ${p.org} logs and monitors to detect and investigate security events.`,
    sections: [
      { title: 'Logging', clauses: [
        c('lg-what', ['8.15'], () => 'Sign-ins, administrator actions, security alerts, changes to permissions and access to sensitive data are logged on all key systems.'),
        c('lg-keep', ['8.15'], (p) => `Security logs are kept for at least ${p.logDays} days and protected from change or deletion.`),
        c('lg-time', ['8.15'], () => 'System clocks are synchronised to a reliable time source.'),
      ] },
      { title: 'Monitoring', clauses: [
        c('lg-alerts', ['8.16'], () => 'Security alerts are reviewed and acted on promptly, with high-severity alerts handled at any time.'),
        c('lg-privacy', ['8.16', '5.34'], () => 'Monitoring is proportionate, documented, and in line with the Acceptable Use Policy and privacy notice.'),
      ] },
    ],
  },
  {
    id: 'supplier',
    title: 'Supplier and Cloud Security Policy',
    purpose: (p) => `This policy makes sure suppliers and cloud services used by ${p.org} protect our information.`,
    sections: [
      { title: 'Before buying', clauses: [
        c('sp-assess', ['5.19'], () => 'Suppliers that will handle our information or connect to our systems are security-assessed before contract, in proportion to the risk.', { when: (p) => p.supplierReview }),
        c('sp-contract', ['5.20'], (p) => `Contracts include security requirements, breach notification, the right to audit, and data return or deletion at the end${p.ukGdpr ? ', plus data processing terms where personal data is involved' : ''}.`),
        c('sp-cloud', ['5.23'], () => 'New cloud services are approved by IT before use, with single sign-on and MFA where available.'),
      ] },
      { title: 'During the contract', clauses: [
        c('sp-review', ['5.22'], () => 'Critical suppliers are reviewed at least annually, including their certifications (such as ISO 27001 or Cyber Essentials) and any incidents.'),
        c('sp-access', ['5.19', '5.18'], () => 'Supplier access to our systems is named, time-limited, logged and removed when no longer needed.'),
      ] },
    ],
  },
  {
    id: 'cleardesk',
    title: 'Clear Desk and Clear Screen Policy',
    purpose: () => 'This policy reduces the risk of information being seen, taken or lost from desks, screens and printers.',
    sections: [
      { title: 'Rules', clauses: [
        c('cd-desk', ['7.7'], () => 'Clear Confidential papers and portable media from your desk when you leave it for an extended period and at the end of the day, and lock them away.'),
        c('cd-screen', ['7.7'], () => 'Lock your screen whenever you leave your device (Windows key + L, or Ctrl + Cmd + Q on a Mac).'),
        c('cd-print', ['7.7'], () => 'Collect printing immediately; use secure print release where available.'),
        c('cd-boards', ['7.7'], () => 'Wipe whiteboards and remove flip-chart notes after meetings.'),
      ] },
    ],
  },
  {
    id: 'training',
    title: 'Security Awareness and Training Policy',
    purpose: (p) => `This policy makes sure everyone at ${p.org} knows how to protect information and recognise threats.`,
    sections: [
      { title: 'Training', clauses: [
        c('tr-induct', ['6.3'], () => 'New starters complete security awareness training in their first week and accept the Acceptable Use Policy before receiving access.'),
        c('tr-refresh', ['6.3'], (p) => `Everyone completes refresher training at least every ${p.trainingMonths} months.`),
        c('tr-phish', ['6.3'], () => 'Simulated phishing exercises are run regularly to help people practise spotting phishing. They are used to target training, not to punish.', { when: (p) => p.phishingSims }),
        c('tr-role', ['6.3'], () => 'Administrators, developers and people handling sensitive data receive extra training relevant to their role.'),
      ] },
    ],
  },
]

export const DEFAULT_INCLUDED = POLICIES.map((p) => p.id)

export const SAMPLE: Profile = {
  org: 'Contoso Ltd', owner: 'Head of IT', approver: 'Board', contact: 'security@contoso.example', serviceDesk: 'the IT service desk', effective: '2027-01-04', version: '1.0', reviewMonths: 12,
  sector: 'general', platform: 'microsoft',
  mfa: 'all', mfaMethod: 'app', pwMin: 12, blocklist: true, lockout: 10, expiryDays: 0, passwordManager: true, adminSeparate: true,
  leaverHours: 24, reviewAccessMonths: 6,
  byod: 'apps', encryption: true, screenLockMins: 5, pinMin: 6, media: 'encrypted',
  remote: 'hybrid', remoteAccess: 'cloud', travelApproval: true,
  patchDays: 14, otherPatchDays: 30, edr: true, allowList: false, backupFreq: 'daily', backupRetentionDays: 90, immutable: true, restoreTestMonths: 6, logDays: 365,
  trainingMonths: 12, phishingSims: true,
  scheme: 'four', externalForwarding: false, aiApprovedOnly: true, cleanDesk: true, supplierReview: true, ukGdpr: true,
}
