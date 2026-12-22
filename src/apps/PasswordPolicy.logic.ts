import type { Source } from './kit/sources'

/**
 * Compare a password policy with NIST SP 800-63B-4 (final, 2025), NCSC guidance and Microsoft's recommendations.
 */

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['NIST SP 800-63B-4']
export const SOURCES: Source[] = [
  { label: 'NIST SP 800-63B-4', url: 'https://pages.nist.gov/800-63-4/sp800-63b.html' },
  { label: 'NCSC: updating your approach to password policy', url: 'https://www.ncsc.gov.uk/collection/passwords/updating-your-approach' },
  { label: 'Password policy recommendations (Microsoft 365)', url: 'https://learn.microsoft.com/microsoft-365/admin/misc/password-policy-recommendations' },
]

export type Policy = {
  minLength: number
  maxLength: number // 0 = no limit known
  mfa: 'all' | 'some' | 'none' // is the password the only factor?
  complexity: boolean // must mix upper, lower, digits, symbols
  expiryDays: number // 0 = never
  history: number
  blocklist: boolean // banned / breached password check
  lockoutThreshold: number // 0 = never locks
  lockoutMinutes: number
  allowPaste: boolean
  hints: boolean // password hints shown
  securityQuestions: boolean
  truncates: boolean // only first N characters checked
  spaces: boolean // spaces and all printable characters allowed
}

export const DEFAULTS: Policy = {
  minLength: 8, maxLength: 16, mfa: 'some', complexity: true, expiryDays: 90, history: 24, blocklist: false,
  lockoutThreshold: 5, lockoutMinutes: 30, allowPaste: false, hints: false, securityQuestions: true, truncates: false, spaces: false,
}

export type Verdict = 'good' | 'improve' | 'conflict'
export type Finding = { area: string; verdict: Verdict; yours: string; guidance: string; fix?: string }

export function assess(p: Policy): Finding[] {
  const f: Finding[] = []
  const singleFactor = p.mfa !== 'all'
  const need = singleFactor ? 15 : 8

  f.push({
    area: 'Minimum length', yours: `${p.minLength} characters`,
    verdict: p.minLength >= need ? 'good' : p.minLength >= 8 ? 'improve' : 'conflict',
    guidance: singleFactor
      ? 'NIST requires at least 15 characters where a password is the only factor (8 when it is one factor of MFA). Microsoft recommends at least 14. NCSC favours length, such as three random words.'
      : 'With MFA everywhere, NIST’s minimum is 8 characters; longer is still better (Microsoft recommends 14).',
    fix: p.minLength < need ? `Raise the minimum to ${singleFactor ? 15 : 12}${singleFactor ? ', or put MFA in front of every sign-in so 8 is acceptable' : ''}.` : undefined,
  })
  f.push({
    area: 'Maximum length', yours: p.maxLength ? `${p.maxLength} characters` : 'No limit',
    verdict: !p.maxLength || p.maxLength >= 64 ? 'good' : 'conflict',
    guidance: 'NIST: allow at least 64 characters so people can use passphrases and password managers.',
    fix: p.maxLength && p.maxLength < 64 ? 'Allow at least 64 characters.' : undefined,
  })
  if (p.truncates) f.push({ area: 'Truncation', yours: 'Only part of the password is checked', verdict: 'conflict', guidance: 'NIST: the whole password must be verified, never truncated.', fix: 'Verify the full password.' })
  f.push({
    area: 'Characters allowed', yours: p.spaces ? 'Spaces and all printable characters' : 'Restricted', verdict: p.spaces ? 'good' : 'improve',
    guidance: 'NIST: accept all printing ASCII characters and spaces, and Unicode where possible, so passphrases work.',
    fix: p.spaces ? undefined : 'Accept spaces and all printable characters.',
  })
  f.push({
    area: 'Complexity rules', yours: p.complexity ? 'Required (upper, lower, number, symbol)' : 'Not required', verdict: p.complexity ? 'conflict' : 'good',
    guidance: 'NIST: SHALL NOT impose composition rules. They push people towards predictable patterns like Password1!. NCSC and Microsoft agree.',
    fix: p.complexity ? 'Drop complexity rules and rely on length plus a blocklist.' : undefined,
  })
  f.push({
    area: 'Expiry', yours: p.expiryDays ? `Every ${p.expiryDays} days` : 'Never (change only on compromise)', verdict: p.expiryDays ? 'conflict' : 'good',
    guidance: 'NIST: SHALL NOT require periodic changes, but SHALL force a change when there is evidence of compromise. NCSC and Microsoft also advise against regular expiry.',
    fix: p.expiryDays ? 'Turn off scheduled expiry; force resets on compromise (for example Entra ID leaked-credential detection).' : undefined,
  })
  f.push({
    area: 'Blocklist', yours: p.blocklist ? 'Checked against banned and breached passwords' : 'No check', verdict: p.blocklist ? 'good' : 'conflict',
    guidance: 'NIST: SHALL check new passwords against commonly used, expected or compromised values, and explain why one was rejected.',
    fix: p.blocklist ? undefined : 'Turn on Microsoft Entra Password Protection (it also works for on-premises AD) with a custom banned list of your organisation’s words.',
  })
  f.push({
    area: 'History', yours: p.history ? `Last ${p.history} remembered` : 'None', verdict: 'good',
    guidance: 'Not required by NIST once expiry is off, but stopping reuse of a known-compromised password on reset is sensible.',
  })
  f.push({
    area: 'Lockout and throttling', yours: p.lockoutThreshold ? `Lock after ${p.lockoutThreshold} failures for ${p.lockoutMinutes || 'until unlocked'}${p.lockoutMinutes ? ' min' : ''}` : 'No lockout',
    verdict: !p.lockoutThreshold || p.lockoutThreshold > 100 ? 'conflict' : p.lockoutThreshold < 5 ? 'improve' : 'good',
    guidance: 'NIST: limit failed attempts (no more than 100 consecutive failures). NCSC prefers throttling (a growing delay), or a lockout after 5 to 10 attempts. Very low thresholds help attackers lock people out; Entra smart lockout locks attackers rather than the user.',
    fix: !p.lockoutThreshold || p.lockoutThreshold > 100 ? 'Add throttling or lockout at about 10 attempts.' : p.lockoutThreshold < 5 ? 'Raise the threshold to around 10 and use a short, automatic lockout.' : undefined,
  })
  f.push({
    area: 'Paste and password managers', yours: p.allowPaste ? 'Allowed' : 'Blocked', verdict: p.allowPaste ? 'good' : 'conflict',
    guidance: 'NIST: SHALL allow password managers and autofill, and SHOULD allow paste. Blocking paste pushes people to shorter passwords.',
    fix: p.allowPaste ? undefined : 'Allow paste and password-manager autofill.',
  })
  if (p.hints) f.push({ area: 'Password hints', yours: 'Shown', verdict: 'conflict', guidance: 'NIST: SHALL NOT allow hints that unauthenticated people can see.', fix: 'Remove password hints.' })
  f.push({
    area: 'Security questions', yours: p.securityQuestions ? 'Used for recovery or sign-in' : 'Not used', verdict: p.securityQuestions ? 'conflict' : 'good',
    guidance: 'NIST: SHALL NOT use knowledge-based questions (“first pet’s name”); answers are easy to find or guess.',
    fix: p.securityQuestions ? 'Use MFA methods for self-service password reset instead (Authenticator app, passkey, phone).' : undefined,
  })
  f.push({
    area: 'Multifactor authentication', yours: p.mfa === 'all' ? 'Required for all sign-ins' : p.mfa === 'some' ? 'Some users or apps' : 'Not used',
    verdict: p.mfa === 'all' ? 'good' : p.mfa === 'some' ? 'improve' : 'conflict',
    guidance: 'The biggest single improvement: MFA (ideally phishing-resistant, such as passkeys) stops most password attacks whatever the policy.',
    fix: p.mfa !== 'all' ? 'Require MFA for every user, starting with admins (see the Conditional Access Policy Planner).' : undefined,
  })
  return f
}

export const score = (f: Finding[]) => Math.round((f.reduce((n, x) => n + (x.verdict === 'good' ? 1 : x.verdict === 'improve' ? 0.5 : 0), 0) / f.length) * 100)

/** Settings to apply the recommended policy. */
export function settings(p: Policy): string {
  const min = p.mfa === 'all' ? 12 : 15
  return [
    '# --- Active Directory (on-premises) ---',
    '# Minimum length above 14 needs the “Relax minimum password length limits” policy (Windows Server 2022 / Windows 10 2004 and later DCs)',
    `Set-ADDefaultDomainPasswordPolicy -Identity (Get-ADDomain).DNSRoot -MinPasswordLength ${Math.min(min, 14)} -ComplexityEnabled $false -MaxPasswordAge 0 -PasswordHistoryCount ${Math.max(p.history, 5)} -LockoutThreshold 10 -LockoutDuration 00:15:00 -LockoutObservationWindow 00:15:00`,
    `# Longer minimum for a group of users (fine-grained password policy; MinPasswordLength up to 255)`,
    `New-ADFineGrainedPasswordPolicy -Name 'Passphrase-${min}' -Precedence 10 -MinPasswordLength ${min} -ComplexityEnabled $false -MaxPasswordAge 0 -PasswordHistoryCount 5 -LockoutThreshold 10 -LockoutDuration 00:15:00 -LockoutObservationWindow 00:15:00 -ReversibleEncryptionEnabled $false`,
    `Add-ADFineGrainedPasswordPolicySubject -Identity 'Passphrase-${min}' -Subjects 'Domain Users'`,
    '',
    '# --- Microsoft Entra ID (cloud accounts) ---',
    '# Passwords never expire for a domain (Graph PowerShell)',
    "Connect-MgGraph -Scopes 'Domain.ReadWrite.All' -NoWelcome",
    "Update-MgDomain -DomainId 'contoso.com' -PasswordValidityPeriodInDays 2147483647",
    '# Banned passwords and smart lockout: Entra admin centre → Authentication methods → Password protection',
    '#   Enforce custom list: Yes (add company, product and place names); Lockout threshold: 10; on-premises mode: Enforced',
    '# Cloud-only users always need at least 8 characters and a mix of character types; this can’t be changed in Entra.',
  ].join('\n')
}

export function policyText(p: Policy): string {
  const min = p.mfa === 'all' ? 12 : 15
  return [
    'Password standard',
    '',
    `1. Passwords must be at least ${min} characters long. Passphrases (for example three random words) are encouraged; up to 64 or more characters and spaces are allowed.`,
    '2. There are no rules requiring capitals, numbers or symbols.',
    '3. Passwords are checked against a list of common, guessable and breached passwords, including words related to the organisation.',
    '4. Passwords do not expire on a schedule. They must be changed straight away if there is any sign they have been exposed.',
    '5. Never reuse a work password anywhere else. Use the company password manager to store passwords.',
    '6. Multifactor authentication is required for all accounts. Administrators use phishing-resistant methods such as passkeys or security keys.',
    '7. Accounts are temporarily locked after repeated failed attempts.',
    '8. Security questions and password hints are not used. Self-service reset uses multifactor authentication.',
  ].join('\n')
}
