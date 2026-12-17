import type { FrameworkNode, FrameworkRef, RefLinks } from '../engine/types'

/**
 * Reference R6: OWASP Top 10, 2025 edition (claude/build-handoff-reference-guides.md §R6). Written by build chat 2.
 * Every risk in our own words: what it is, a short example, how to prevent it. Nothing is copied or adapted from
 * OWASP's text; each risk links its OWASP page. The site footer licenses OWASP's text under CC BY 3.0 (the handoff
 * expected CC BY-SA 4.0); either way our page is our own words with credit and links. Checked 16 Dec 2026.
 */

const CHECKED = '2026-12-16'
const BASE = 'https://top10.owasp.org/2025/'

const SOURCES = {
  top10: { title: 'OWASP Top 10:2025 (OWASP Top 10 Team)', url: BASE },
  a01: { title: 'A01:2025 Broken Access Control (OWASP)', url: `${BASE}A01_2025-Broken_Access_Control/` },
  a02: { title: 'A02:2025 Security Misconfiguration (OWASP)', url: `${BASE}A02_2025-Security_Misconfiguration/` },
  a03: { title: 'A03:2025 Software Supply Chain Failures (OWASP)', url: `${BASE}A03_2025-Software_Supply_Chain_Failures/` },
  a04: { title: 'A04:2025 Cryptographic Failures (OWASP)', url: `${BASE}A04_2025-Cryptographic_Failures/` },
  a05: { title: 'A05:2025 Injection (OWASP)', url: `${BASE}A05_2025-Injection/` },
  a06: { title: 'A06:2025 Insecure Design (OWASP)', url: `${BASE}A06_2025-Insecure_Design/` },
  a07: { title: 'A07:2025 Authentication Failures (OWASP)', url: `${BASE}A07_2025-Authentication_Failures/` },
  a08: { title: 'A08:2025 Software or Data Integrity Failures (OWASP)', url: `${BASE}A08_2025-Software_or_Data_Integrity_Failures/` },
  a09: { title: 'A09:2025 Security Logging and Alerting Failures (OWASP)', url: `${BASE}A09_2025-Security_Logging_and_Alerting_Failures/` },
  a10: { title: 'A10:2025 Mishandling of Exceptional Conditions (OWASP)', url: `${BASE}A10_2025-Mishandling_of_Exceptional_Conditions/` },
}
type Key = Exclude<keyof typeof SOURCES, 'top10'>

const risk = (n: number, name: string, summary: string, example: string, prevent: string, links: RefLinks, good?: string): FrameworkNode => {
  const key = `a${String(n).padStart(2, '0')}` as Key
  return {
    id: key,
    code: `A${String(n).padStart(2, '0')}:2025`,
    name,
    summary,
    details: [
      { label: 'Example', text: example },
      { label: 'How to prevent it', text: prevent },
    ],
    ...(good ? { good } : {}),
    src: [key],
    ownerUrl: SOURCES[key].url,
    links,
  }
}

const NODES: FrameworkNode[] = [
  risk(1, 'Broken Access Control',
    'Users can do or see things they shouldn’t: other people’s records, admin functions, or internal systems reached through the server (server-side request forgery now sits here too).',
    'An account page loads whichever account number is in the URL. Change the number and you see someone else’s account, because the server never checks who owns it.',
    'Deny by default. Check permissions on the server for every request, including that the user owns the record. Write tests for access rules, log refusals and alert on bursts of them, keep tokens short-lived and end sessions on logout.',
    { tools: ['jwt-decoder', 'iam-blueprint-generator'] },
    'One shared access-check layer on the server, with tests proving a normal user can’t reach another user’s data or an admin route.'),
  risk(2, 'Security Misconfiguration',
    'Insecure settings anywhere in the stack: defaults left on, sample apps and unused features installed, detailed error pages, missing security headers or storage open to the internet.',
    'A server still has its sample admin console with the default password. An attacker signs in and takes it over.',
    'Build every environment from the same automated, hardened baseline with its own credentials. Install only what you use, send security headers, show users generic errors, check storage permissions, and check configuration automatically.',
    { tools: ['security-header-builder', 'tls-config-generator', 'well-architected-checklist'] }),
  risk(3, 'Software Supply Chain Failures',
    'Risk from the code and tools you build with: vulnerable or malicious dependencies (including ones pulled in indirectly), compromised build systems and unsafe update channels.',
    'A popular package is published with a malicious install script that steals tokens from developers’ machines and uses them to poison more packages.',
    'Keep a software bill of materials, remove unused dependencies, watch vulnerability feeds for what you use, install from trusted sources (signed where possible), pin versions on purpose, and lock down CI/CD with least privilege.',
    { tools: ['secrets-scanner', 'cicd-pipeline-generator', 'semver-range-tester'] }),
  risk(4, 'Cryptographic Failures',
    'Data that should be protected isn’t, or is protected badly: no encryption, old algorithms, weak keys or randomness, leaked keys, or passwords stored with fast or unsalted hashes.',
    'A site doesn’t force HTTPS everywhere. On public Wi-Fi an attacker downgrades a visitor to HTTP, takes their session cookie and becomes them.',
    'Don’t keep sensitive data you don’t need. Encrypt in transit (TLS 1.2+ with HSTS) and at rest, hash passwords with a slow salted function such as Argon2, use vetted libraries, avoid deprecated algorithms, keep keys out of code and rotate them, and plan for post-quantum cryptography.',
    { tools: ['tls-config-generator', 'hash-encoding-suite', 'ssl-certificate-csr-toolkit', 'password-key-generator'] }),
  risk(5, 'Injection',
    'Untrusted input is treated as part of a command or query: SQL, NoSQL, OS commands, LDAP, template expressions, and cross-site scripting in the browser.',
    'A search page glues a URL parameter straight into a SQL query. A crafted value changes the query so it returns every customer record.',
    'Keep data and commands apart: parameterised queries, safe APIs or an ORM, and output encoding for HTML. Validate input on the server as well, never let users choose table or column names, and test with code review and scanners in the pipeline.',
    { tools: ['regex-tester', 'sql-formatter', 'ldap-filter-builder'] }),
  risk(6, 'Insecure Design',
    'The weakness is in the plan, not the code: a missing control or flawed business logic that a perfect implementation would still carry.',
    'A booking site lets groups reserve seats without a deposit up to a limit, but never limits how many groups one person creates, so a bot can block out whole cinemas.',
    'Threat-model the risky parts (sign-in, access, payments, key workflows), write security requirements into stories, use proven patterns, test misuse cases as well as use cases, and separate tiers and tenants by design.',
    { tools: ['nfr-builder', 'architecture-principles', 'adr-generator'] }),
  risk(7, 'Authentication Failures',
    'The system can be fooled into accepting the wrong person: guessable or reused passwords, no protection against automated guessing, no MFA, weak recovery and sessions that never end.',
    'An attacker replays a leaked password list with small variations. With no rate limit or MFA, the site confirms which accounts they can take over.',
    'Use MFA, block common and breached passwords, rate-limit and log failed sign-ins, give the same error for every failure, use a vetted sign-in system rather than your own, issue a fresh session ID at sign-in, expire sessions, and validate token claims.',
    { tools: ['password-policy-checker', 'jwt-decoder', 'conditional-access-planner'] }),
  risk(8, 'Software or Data Integrity Failures',
    'Trusting code or data without checking it’s genuine and unchanged: unsigned updates, scripts from third-party CDNs, weak pipelines, and serialised objects clients can tamper with.',
    'An app sends serialised state to the browser and accepts it back unchecked. An attacker edits it and gets code running on the server.',
    'Verify signatures or hashes on software and data, use trusted (or mirrored) repositories, review changes before they reach the build, lock down CI/CD, and never deserialise untrusted data without an integrity check.',
    { tools: ['hash-encoding-suite', 'cicd-pipeline-generator'] }),
  risk(9, 'Security Logging and Alerting Failures',
    'Attacks go unseen because security events aren’t logged, logs aren’t watched or can be altered, or alerts are missing or drowned in noise.',
    'A breach runs for years and is only found when an outsider reports it, because nothing was logged or monitored.',
    'Log sign-ins, access failures and other security events with enough context, in a consistent format; encode what you log; protect logs from tampering; alert on clear thresholds with a playbook behind each alert; and have an incident response plan.',
    { tools: ['log-query-translator', 'alert-rule-builder', 'incident-response-playbooks', 'log-sanitizer'] }),
  risk(10, 'Mishandling of Exceptional Conditions',
    'New in 2025: the app doesn’t handle errors and unusual states safely, so it crashes, leaks details, or carries on in a half-finished state.',
    'A database error is shown to the user with internal details. An attacker triggers more errors to learn the schema, then uses it for injection.',
    'Handle errors where they happen and fail closed (roll back half-finished work), use one consistent error handler with a global backstop, show users generic messages, log and alert, and set rate limits and quotas so resources can’t be exhausted.',
    { tools: ['windows-error-translator', 'integration-retry-builder'] }),
]

export const owaspTop10: FrameworkRef = {
  kind: 'framework',
  id: 'owasp-top-10',
  group: 'security',
  title: 'OWASP Top 10 (2025): every risk in plain English',
  shortName: 'OWASP Top 10',
  tagline: 'The ten most critical web application security risks of the 2025 edition: what each one is, an example, and how to prevent it.',
  description:
    'OWASP Top 10:2025 in plain English: broken access control, misconfiguration, supply chain, crypto, injection, insecure design, auth, integrity, logging and errors.',
  inShort:
    'The OWASP Top 10 is the most widely used list of web application security risks. The 2025 edition adds Software Supply Chain Failures and Mishandling of Exceptional Conditions, and folds server-side request forgery into Broken Access Control. Below is each risk in our own words with an example and the main defences, linked to OWASP’s page for the detail.',
  version: 'OWASP Top 10:2025',
  updated: CHECKED,
  faqs: [
    {
      question: 'What changed from the 2021 edition?',
      answer:
        'Two new categories: Software Supply Chain Failures (widening the old vulnerable-components risk to dependencies, build systems and distribution) and Mishandling of Exceptional Conditions. Server-side request forgery moved into Broken Access Control, Security Misconfiguration rose to second, and logging is now Security Logging and Alerting Failures.',
    },
    {
      question: 'Is the OWASP Top 10 a standard I can comply with?',
      answer:
        'No. It’s an awareness document about the most common and serious risks. For testable requirements, OWASP points people to the Application Security Verification Standard (ASVS).',
    },
    {
      question: 'Where does cross-site scripting (XSS) fit?',
      answer: 'Under A05 Injection, alongside SQL, NoSQL, OS command and LDAP injection.',
    },
    {
      question: 'Does it cover AI and LLM apps?',
      answer:
        'Only in passing. OWASP keeps a separate Top 10 for LLM applications, where prompt injection is the headline risk; our prompt injection test set helps there.',
    },
    {
      question: 'Who wrote this page?',
      answer:
        'Techies Help, in our own words. OWASP’s text is theirs; each risk links to its OWASP page, which has the full description, mapped CWEs and references.',
    },
  ],
  sources: SOURCES,
  mainSources: ['top10'],
  notice:
    'Based on the OWASP Top 10:2025 by the OWASP Top 10 Team (OWASP Foundation), licensed under CC BY 3.0. This page is our own summary, not OWASP’s text; OWASP is a trademark of the OWASP Foundation, which doesn’t endorse this site.',
  termSetName: 'OWASP Top 10:2025 risks',
  published: true,
  related: {
    tools: ['security-header-builder', 'tls-config-generator', 'secrets-scanner', 'jwt-decoder', 'prompt-injection-tests'],
    references: ['nist-csf'],
  },
  levels: ['Risk'],
  nodes: NODES,
}
