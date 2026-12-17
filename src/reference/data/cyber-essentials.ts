import type { FrameworkNode, FrameworkRef, RefLinks } from '../engine/types'

/**
 * Reference R3b: UK Cyber Essentials (claude/build-handoff-reference-guides.md §R3). Written by build chat 2.
 * Every requirement in NCSC's "Cyber Essentials: Requirements for IT Infrastructure" v3.3 (April 2026, in force for
 * assessment accounts created from 27 April 2026), summarised in our own words. The document is UK Crown Copyright
 * and states no reuse licence, so nothing is copied: requirements are paraphrased and the page links the original.
 * A reference, not an assessment: the page says so. Checked 16 Dec 2026.
 */

const CHECKED = '2026-12-16'
const DOC = 'https://www.ncsc.gov.uk/files/cyber-essentials-requirements-for-it-infrastructure-v3-3.pdf'

const SOURCES = {
  req: { title: 'Cyber Essentials: Requirements for IT Infrastructure v3.3, April 2026 (NCSC, UK Crown Copyright)', url: DOC },
  resources: { title: 'Cyber Essentials help and resources (NCSC)', url: 'https://www.ncsc.gov.uk/cyberessentials/resources' },
  overview: { title: 'About Cyber Essentials (NCSC)', url: 'https://www.ncsc.gov.uk/cyberessentials/overview' },
  iasme: { title: 'Important update: changes to Cyber Essentials for April 2026 (IASME, the scheme’s delivery partner)', url: 'https://iasme.co.uk/articles/important-update-changes-to-cyber-essentials-for-april-2026/' },
}
type Src = keyof typeof SOURCES

const r = (id: string, name: string, summary: string, opts: { good?: string; links?: RefLinks; src?: Src[] } = {}): FrameworkNode => ({
  id,
  name,
  summary,
  src: opts.src ?? ['req'],
  ...(opts.good ? { good: opts.good } : {}),
  ...(opts.links ? { links: opts.links } : {}),
})
const area = (id: string, name: string, summary: string, children: FrameworkNode[], links?: RefLinks): FrameworkNode => ({
  id,
  name,
  summary,
  src: ['req'],
  ownerUrl: DOC,
  ...(links ? { links } : {}),
  children,
})

const UPDATE_LINKS: RefLinks = { tools: ['it-deadline-calendar', 'cvss-calculator'], guides: ['intune-windows-update-rings-autopatch', 'wsus-windows-updates'] }
const ACCESS_LINKS: RefLinks = { tools: ['password-policy-checker', 'conditional-access-planner'] }

const NODES: FrameworkNode[] = [
  area('scope', 'Scope', 'What has to meet the requirements. Get the scope right first: most of the rest follows from it.', [
    r('scope-whole-or-subset', 'Whole organisation or a defined sub-set',
      'The scope is all the IT used for the business, or a clearly separated sub-set with its own business unit, network boundary and location, agreed with the certification body before assessment.',
      { good: 'A written scope that names the business unit, the network boundary and the locations, and doesn’t leave out end-user devices.' }),
    r('scope-devices', 'Devices in scope', 'Any device that can accept connections from the internet, make connections out to it, or control traffic between the two.'),
    r('scope-end-user', 'End-user devices can’t be excluded', 'Leaving out laptops, desktops, tablets or phones used for work isn’t allowed.'),
    r('scope-cloud', 'Cloud services are always in scope', 'Any cloud service holding your data or running your services is in scope and can’t be excluded (new in v3.3). The provider shares the work, but its part must be in your contract.',
      { links: { tools: ['conditional-access-planner', 'saas-spend-tracker'] } }),
    r('scope-byod', 'Bring your own device', 'Personal devices that reach organisational data or services are in scope; ones used only for calls, texts or MFA apps aren’t.'),
    r('scope-home', 'Home and remote workers', 'Their work devices are in scope. A router you issue is in scope; their own home router isn’t, so the device itself needs a software firewall. A corporate VPN moves the boundary to your firewall.'),
    r('scope-wireless', 'Wireless devices', 'In scope if they can be reached from the internet; out of scope if they can only be attacked from within radio range.'),
    r('scope-accounts', 'Accounts, including suppliers’', 'Every account your organisation owns is in scope, including those used by suppliers and managed service providers. Outsourced services must still meet the controls, and you must be able to show it.'),
    r('scope-third-party-devices', 'Devices used by third parties', 'Devices you own and lend out are in scope. Devices other people own are usually out of scope, though employees’ and volunteers’ devices may be in, and you should still check they’re set up safely.'),
    r('scope-software-dev', 'Web applications', 'Commercial web applications that are publicly available are in scope; bespoke components you build aren’t, though v3.3 points to the Software Security Code of Practice.'),
  ]),
  area('firewalls', 'Firewalls', 'Every in-scope device sits behind a correctly set-up firewall, or has its own.', [
    r('fw-protect', 'Every device behind a firewall', 'Each in-scope device is protected by a firewall, or a network device that does the job of one.', { links: { tools: ['firewall-rule-translator'] } }),
    r('fw-software', 'Software firewall where you don’t own the network', 'Where you don’t control the network, and on untrusted networks such as public Wi-Fi, use the firewall built into the device.'),
    r('fw-default-password', 'No default admin passwords', 'Change the firewall’s default admin password to a strong, unique one, or turn remote administration off.', { links: { tools: ['password-key-generator'] } }),
    r('fw-admin-interface', 'Admin interface not open to the internet', 'Don’t expose the admin interface to the internet unless there’s a documented need; if you must, protect it with MFA or an IP allow list plus managed passwords.'),
    r('fw-block-inbound', 'Block unauthenticated inbound traffic', 'Inbound connections that aren’t authenticated are blocked by default.'),
    r('fw-approve-rules', 'Every inbound rule approved and documented', 'Someone authorised approves each inbound rule, and its business need is written down.', { links: { tools: ['firewall-rule-translator'] } }),
    r('fw-remove-rules', 'Remove rules you don’t need', 'Rules that are no longer needed are removed or disabled quickly.'),
  ]),
  area('secure-configuration', 'Secure configuration', 'Devices and software are set up to reduce weaknesses, with only what’s needed turned on.', [
    r('sc-accounts', 'Remove unneeded accounts', 'Remove or disable accounts nobody needs, such as guest accounts and unused admin accounts.'),
    r('sc-default-passwords', 'Change default passwords', 'Change any default or guessable account password.', { links: { tools: ['password-key-generator'] } }),
    r('sc-software', 'Remove unneeded software', 'Remove or disable software you don’t need: applications, utilities and network services.'),
    r('sc-autorun', 'Turn off auto-run', 'Disable features that run files automatically without the user agreeing.', { links: { tools: ['intune-compliance-baseline', 'gpo-intune-mapper'] } }),
    r('sc-authenticate', 'Authenticate before access', 'Users must authenticate before they reach organisational data or services.'),
    r('sc-device-lock', 'Device locking', 'Devices people use in person need a PIN, password or biometric before they can be used.', { links: { tools: ['intune-compliance-baseline'] } }),
    r('sc-brute-force', 'Protect the unlock against guessing', 'Limit guessing on the device unlock: no more than 10 tries in 5 minutes, or lock after no more than 10 failures (or the vendor’s default if it can’t be changed).'),
    r('sc-pin-length', 'Unlock PINs and passwords of 6 or more characters', 'A PIN or password used only to unlock the device needs at least 6 characters. If it also signs the user in to services, the full password rules apply.'),
  ], { tools: ['intune-compliance-baseline'] }),
  area('security-update-management', 'Security update management', 'Software is licensed, supported and patched quickly.', [
    r('um-up-to-date', 'Keep in-scope software up to date', 'All software in scope is kept up to date, including firmware.', { links: UPDATE_LINKS }),
    r('um-supported', 'Only licensed, supported software', 'Use only software that’s licensed and still supported by its vendor.', { links: { tools: ['it-deadline-calendar'] } }),
    r('um-unsupported', 'Remove unsupported software', 'When software goes out of support, remove it, or move the device into a sub-set with no internet access at all.', { links: { tools: ['it-deadline-calendar'] } }),
    r('um-automatic', 'Automatic updates where possible', 'Turn on automatic updates wherever you can.', { links: UPDATE_LINKS }),
    r('um-14-days', 'Critical and high-risk updates within 14 days', 'Install updates within 14 days of release when the vendor rates the fix critical or high, the CVSS v3 base score is 7 or more, or the vendor gives no rating. A bundled update containing any such fix counts as a whole.',
      { good: 'Patch reports that show every in-scope device, not just a sample, inside 14 days. Missing this is an automatic fail under the April 2026 marking.', links: UPDATE_LINKS, src: ['req', 'iasme'] }),
    r('um-all-updates', 'All other updates: strongly recommended', 'Installing every released update within 14 days is strongly recommended but not required.'),
  ]),
  area('user-access-control', 'User access control', 'Only the right people have accounts, they sign in strongly, and admin rights are kept for admin work.', [
    r('ua-process', 'A process for creating and approving accounts', 'Accounts are created and approved through a set process.', { links: { tools: ['jml-access-checklist'] } }),
    r('ua-unique', 'Unique credentials for everyone', 'Every user signs in with their own credentials before using applications or devices.'),
    r('ua-leavers', 'Remove accounts that aren’t needed', 'Remove or disable accounts when people leave or after a set period of inactivity.', { links: { tools: ['jml-access-checklist'], guides: ['entra-access-reviews'] } }),
    r('ua-mfa', 'MFA wherever it’s available; always for cloud services', 'Use MFA wherever it’s offered. Cloud services must always use it, and so must admin accounts and accounts reachable from the internet.',
      { good: 'MFA switched on for every cloud service that offers it, free or paid. Not doing so is an automatic fail under the April 2026 marking.', links: ACCESS_LINKS, src: ['req', 'iasme'] }),
    r('ua-mfa-factors', 'Acceptable MFA factors', 'A managed device, an authenticator app on a trusted device, a separate hardware token, or a known or trusted account. SMS is weaker than the others but better than nothing.'),
    r('ua-admin-separate', 'Separate admin accounts', 'Admins use a separate account only for admin tasks: no email, web browsing or everyday work on it.', { links: { tools: ['entra-role-finder'], guides: ['intune-windows-laps'] } }),
    r('ua-remove-privilege', 'Remove privileges that aren’t needed', 'Take away special access when it’s no longer needed, for example when someone changes role.', { links: { tools: ['entra-role-finder'], guides: ['entra-access-reviews'] } }),
    r('ua-third-party', 'The same rules for third-party accounts', 'Accounts used by suppliers follow the same controls.'),
    r('ua-brute-force', 'Protect passwords against guessing', 'Use at least one of: MFA, no more than 10 guesses in 5 minutes, or lockout after no more than 10 failures.', { links: ACCESS_LINKS }),
    r('ua-password-quality', 'Password quality', 'Use at least one of: MFA; passwords of 12 or more characters with no maximum; or 8 or more characters with no maximum plus a block list of common passwords. A password used as part of MFA needs at least 8 characters.', { links: { tools: ['password-policy-checker'] } }),
    r('ua-password-help', 'Help people choose good passwords', 'Teach people to avoid common and reused passwords, encourage passphrases of three or more words, give them a password manager, and don’t force regular changes or complexity rules.', { links: { tools: ['password-policy-checker'] } }),
    r('ua-compromise', 'Change passwords quickly if compromised', 'Have a process to change a password promptly when an account or password may have been compromised.', { links: { tools: ['incident-response-playbooks'] } }),
    r('ua-passwordless', 'Passwordless is fine', 'Passkeys (FIDO2), biometrics, security keys, push notifications and one-time codes are acceptable instead of passwords.'),
  ]),
  area('malware-protection', 'Malware protection', 'Every in-scope device has an active, up-to-date way of stopping known malware.', [
    r('mp-active', 'Protection active on every device', 'At least one malware protection method is active on every in-scope device, kept up to date and set up as the vendor says.'),
    r('mp-anti-malware', 'Anti-malware software', 'For Windows and macOS devices, including servers: kept updated, stops malware running and malicious code executing, and blocks connections to malicious websites.',
      { links: { guides: ['defender-antivirus-asr-baseline', 'defender-endpoint-onboarding-intune', 'switch-edr-defender-endpoint'] } }),
    r('mp-allow-list', 'Application allow listing', 'Only approved, code-signed applications can run: approve each before it’s deployed, keep the list current, and stop users installing unsigned ones.'),
  ]),
  area('assessment', 'How it’s assessed', 'Points from the scheme’s rules that catch people out. These come from IASME, the delivery partner, as well as NCSC.', [
    r('as-auto-fail', 'Automatic fails', 'Since April 2026, missing MFA on a cloud service that offers it, or missing the 14-day window for critical or high-risk updates, fails the assessment outright.', { src: ['iasme'] }),
    r('as-point-in-time', 'Supported on the day', 'The certificate’s issue date is the point in time it reflects, so everything in scope must be supported on that date.', { src: ['iasme'] }),
    r('as-plus-sample', 'Cyber Essentials Plus samples', 'If a random device sample fails update checks, you fix and are retested on that sample and a new one; patching only the sampled devices doesn’t work.', { src: ['iasme'] }),
    r('as-backups', 'Backups', 'Backups aren’t a technical requirement, but v3.3 stresses that you should have them.', { links: { tools: ['backup-retention-calculator'], guides: ['azure-backup-vms', 'aws-backup-plan-vault-lock'] } }),
  ]),
]

export const cyberEssentials: FrameworkRef = {
  kind: 'framework',
  id: 'cyber-essentials',
  group: 'security',
  title: 'Cyber Essentials requirements (v3.3): every control in plain English',
  shortName: 'Cyber Essentials',
  tagline: 'The five technical controls, the scope rules and every requirement of NCSC’s v3.3 document, with the points that make people fail.',
  description:
    'UK Cyber Essentials v3.3 in plain English: scope, firewalls, secure configuration, updates, user access and malware protection, plus the April 2026 auto-fail rules.',
  inShort:
    'Cyber Essentials is the UK government-backed baseline for stopping common internet attacks. NCSC’s “Requirements for IT Infrastructure” v3.3 (April 2026) sets out what you need: the scope, then five technical controls. Below is every requirement in our own words, with the scheme’s automatic-fail rules. It’s a reference, not an assessment or certification: check the official document and your certification body before you apply.',
  version: 'Requirements for IT Infrastructure v3.3 (April 2026; for accounts created from 27 April 2026)',
  updated: CHECKED,
  faqs: [
    {
      question: 'Which version applies to me?',
      answer:
        'The version tied to your assessment account. v3.3 applies to accounts created from 27 April 2026; IASME gave existing accounts six months to certify under v3.2. Check NCSC’s resources page and your certification body.',
    },
    {
      question: 'What changed in v3.3?',
      answer:
        'Cloud services can no longer be excluded from scope, there’s a definition of cloud services, passwordless now includes FIDO2, the “untrusted connections” scope rule is gone, and backups are encouraged. The scheme also made missing MFA on cloud services and late critical updates automatic fails.',
    },
    {
      question: 'Is MFA required everywhere?',
      answer:
        'It’s required wherever a service offers it, always for cloud services, and always for admin accounts and accounts reachable from the internet. Passwordless methods such as passkeys count.',
    },
    {
      question: 'What’s the difference between Cyber Essentials and Cyber Essentials Plus?',
      answer:
        'Cyber Essentials is a verified self-assessment. Plus uses the same requirements but adds hands-on technical testing of a sample of your devices by an assessor.',
    },
    {
      question: 'Does this page certify or assess anything?',
      answer:
        'No. It explains the requirements in plain English. Only a Cyber Essentials certification body can assess and certify you.',
    },
  ],
  sources: SOURCES,
  mainSources: ['req', 'resources'],
  notice:
    'Based on Cyber Essentials: Requirements for IT Infrastructure v3.3 (NCSC, April 2026). The NCSC document is UK Crown Copyright; this page summarises it in our own words and links the original. Cyber Essentials is a UK government scheme. Techies Help isn’t a certification body and isn’t affiliated with NCSC or IASME.',
  termSetName: 'Cyber Essentials requirements',
  published: true,
  related: {
    tools: ['password-policy-checker', 'intune-compliance-baseline', 'it-deadline-calendar', 'compliance-readiness-mapper'],
    guides: ['defender-antivirus-asr-baseline', 'intune-windows-update-rings-autopatch'],
    references: ['nist-csf'],
  },
  levels: ['Area', 'Requirement'],
  nodes: NODES,
}
