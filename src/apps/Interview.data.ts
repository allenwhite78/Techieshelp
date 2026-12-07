/** Interview questions for IT roles, each with what a good answer covers. */
export type Kind = 'technical' | 'scenario' | 'behavioural'
export type Level = 'junior' | 'mid' | 'senior'
export type Q = { id: string; roles: string[]; level: Level; kind: Kind; q: string; good: string[]; flags?: string[]; follow?: string }

export const ROLES: Record<string, string> = {
  desk: 'Service desk and desktop support',
  sysadmin: 'Systems administrator (Windows and Microsoft 365)',
  cloud: 'Cloud engineer (Azure or AWS)',
  network: 'Network engineer',
  security: 'Security analyst or engineer',
  devops: 'DevOps and platform engineer',
  data: 'Data engineer',
  lead: 'IT manager or team lead',
}

const ALL = Object.keys(ROLES)

export const QUESTIONS: Q[] = [
  // Any role
  { id: 'b1', roles: ALL, level: 'junior', kind: 'behavioural', q: 'Tell me about a time you didn’t know the answer to a problem. What did you do?', good: ['Admits not knowing without bluffing', 'Uses documentation, logs and colleagues sensibly', 'Keeps the user informed', 'Records what they learnt'], flags: ['Claims never to be stuck', 'Guesses or changes things at random'] },
  { id: 'b2', roles: ALL, level: 'mid', kind: 'behavioural', q: 'Describe a mistake you made that affected users or a system. What happened next?', good: ['Owns the mistake plainly', 'Restored service first, then investigated', 'Told the right people quickly', 'Changed something so it can’t recur'], flags: ['Blames others', 'Can’t name one'] },
  { id: 'b3', roles: ALL, level: 'mid', kind: 'behavioural', q: 'Tell me about a time you had to explain something technical to someone non-technical.', good: ['Starts from what they need to decide or do', 'Avoids jargon, uses an analogy or example', 'Checks understanding', 'Adjusts when it doesn’t land'] },
  { id: 'b4', roles: ALL, level: 'senior', kind: 'behavioural', q: 'Tell me about a time you disagreed with a technical decision. How did you handle it?', good: ['Raised it with evidence, not opinion', 'Listened to the other view', 'Disagreed and committed, or escalated appropriately', 'Kept the relationship intact'], flags: ['Went around people', 'Still bitter about it'] },
  { id: 'b5', roles: ALL, level: 'junior', kind: 'behavioural', q: 'How do you keep your technical skills up to date?', good: ['Specific sources, not just “Google”', 'Hands-on practice: home lab, side projects', 'Something learnt recently and applied'] },
  // Service desk
  { id: 'd1', roles: ['desk'], level: 'junior', kind: 'scenario', q: 'A user says “the internet is down”. Walk me through what you’d do.', good: ['Asks questions to scope it: one user, one site, one app?', 'Checks the basics: cable or Wi-Fi, IP address, DNS', 'Tries another site or device', 'Checks for known incidents before troubleshooting alone', 'Logs the ticket with findings'] },
  { id: 'd2', roles: ['desk'], level: 'junior', kind: 'technical', q: 'What’s the difference between an incident and a service request?', good: ['Incident: something broken or degraded', 'Request: something standard someone wants (access, software, equipment)', 'Different priorities and processes', 'Example of each'] },
  { id: 'd3', roles: ['desk'], level: 'junior', kind: 'scenario', q: 'A senior director demands you fix their personal printer at home right now, but you have a P1 open. What do you do?', good: ['Politely explains priority', 'Offers a time or alternative', 'Escalates to a lead if pressure continues', 'Stays courteous'], flags: ['Drops the P1', 'Is rude'] },
  { id: 'd4', roles: ['desk', 'sysadmin'], level: 'junior', kind: 'scenario', q: 'Someone calls asking you to reset their password and MFA because they have a new phone. How do you verify them?', good: ['Never trusts caller ID or a name alone', 'Uses an agreed verification method: manager approval, call-back to a known number, identity check', 'Aware of social engineering and helpdesk attacks', 'Logs the verification'], flags: ['Just resets it'] },
  { id: 'd5', roles: ['desk'], level: 'mid', kind: 'technical', q: 'A laptop won’t join the Wi-Fi but other laptops will. How do you troubleshoot it?', good: ['Forget and rejoin the network', 'Check certificates or credentials for 802.1X', 'Driver and adapter status', 'Date and time (breaks certificate auth)', 'Event logs'] },
  // Sysadmin
  { id: 's1', roles: ['sysadmin'], level: 'mid', kind: 'technical', q: 'How does Conditional Access decide whether to let someone sign in?', good: ['Evaluates assignments: users, apps, conditions (location, device, risk)', 'Applies grant controls: MFA, compliant device, block', 'All matching policies apply, block wins', 'Report-only mode for testing', 'Break-glass accounts excluded'] },
  { id: 's2', roles: ['sysadmin'], level: 'mid', kind: 'scenario', q: 'Users report Outlook is slow for everyone since this morning. Where do you start?', good: ['Check Microsoft 365 service health first', 'Scope: one site, everyone, web as well as desktop?', 'Recent changes: updates, network, proxy', 'Network path and DNS', 'Communicate early'] },
  { id: 's3', roles: ['sysadmin'], level: 'junior', kind: 'technical', q: 'What does DNS do, and what’s the difference between an A record and a CNAME?', good: ['Turns names into addresses', 'A record maps a name to an IPv4 address', 'CNAME is an alias to another name', 'Mentions TTL or caching'] },
  { id: 's4', roles: ['sysadmin'], level: 'senior', kind: 'scenario', q: 'You’re asked to patch 400 servers monthly with no outages. How would you set it up?', good: ['Rings or waves, test group first', 'Maintenance windows agreed with service owners', 'Automated deployment and reporting', 'Pre and post checks, rollback plan', 'Exceptions tracked with an owner'] },
  { id: 's5', roles: ['sysadmin', 'cloud'], level: 'mid', kind: 'technical', q: 'How would you restore a single file that someone deleted three weeks ago?', good: ['Knows where backups and retention are defined', 'Checks recycle bin and version history first for SharePoint or OneDrive', 'Restores to an alternate location first', 'Confirms with the user', 'Mentions testing restores regularly'] },
  // Cloud
  { id: 'c1', roles: ['cloud'], level: 'junior', kind: 'technical', q: 'What’s the difference between a public and a private subnet?', good: ['Public has a route to an internet gateway', 'Private reaches out through NAT or not at all', 'Security groups or NSGs control traffic too', 'Example of what goes in each'] },
  { id: 'c2', roles: ['cloud', 'devops'], level: 'mid', kind: 'technical', q: 'Why use infrastructure as code, and what goes wrong with it?', good: ['Repeatable, reviewable, versioned', 'Drift when people change things by hand', 'State management (Terraform state locking, secrets in state)', 'Testing and plan review'] },
  { id: 'c3', roles: ['cloud'], level: 'mid', kind: 'scenario', q: 'The monthly cloud bill jumped 40%. How do you find out why?', good: ['Cost explorer or cost analysis by service and tag', 'Compare with the previous month', 'Look for new resources, data transfer, logs', 'Tags and owners', 'Budgets and alerts to prevent repeats'] },
  { id: 'c4', roles: ['cloud'], level: 'senior', kind: 'scenario', q: 'Design a web application that survives the loss of an availability zone. Then a whole region.', good: ['Multi-AZ load balancing and scaling', 'Managed database with zone redundancy', 'Region: replication, DNS failover, RTO and RPO agreed with the business', 'Cost of each option', 'Testing failover'] },
  { id: 'c5', roles: ['cloud', 'security'], level: 'mid', kind: 'technical', q: 'How should an application running in the cloud get credentials for a database?', good: ['Managed identity or IAM role, not stored keys', 'Secrets manager or Key Vault if a secret is unavoidable', 'Least privilege', 'Rotation'], flags: ['Keys in config files or code'] },
  // Network
  { id: 'n1', roles: ['network'], level: 'junior', kind: 'technical', q: 'What happens when you type a web address and press Enter?', good: ['DNS lookup', 'TCP connection and TLS handshake', 'HTTP request and response', 'Mentions routing, ARP or the default gateway'] },
  { id: 'n2', roles: ['network'], level: 'mid', kind: 'technical', q: 'Explain VLANs and why you’d use them.', good: ['Separate broadcast domains on shared switches', 'Segmentation for security and performance', 'Trunks and tagging (802.1Q)', 'Routing between VLANs and firewalling'] },
  { id: 'n3', roles: ['network'], level: 'mid', kind: 'scenario', q: 'A site reports intermittent packet loss in the afternoons. How do you investigate?', good: ['Correlate with time and load', 'Interface errors, utilisation, duplex', 'ISP circuit and QoS', 'Continuous monitoring, not one ping', 'Rules out Wi-Fi vs wired'] },
  { id: 'n4', roles: ['network', 'security'], level: 'senior', kind: 'scenario', q: 'How would you move a flat office network to a segmented design without downtime?', good: ['Inventory and traffic flows first', 'Zones by trust and function', 'Phased migration with allow-and-log rules first', 'Change windows and rollback', 'Document the rule base'] },
  // Security
  { id: 'x1', roles: ['security'], level: 'junior', kind: 'technical', q: 'What’s the difference between authentication and authorisation?', good: ['Authentication proves who you are', 'Authorisation decides what you can do', 'Examples: MFA vs role permissions'] },
  { id: 'x2', roles: ['security'], level: 'mid', kind: 'scenario', q: 'You get an alert that an account signed in from two countries ten minutes apart. What do you do?', good: ['Check whether it’s a VPN or proxy', 'Look at sign-in details: device, app, MFA result', 'Contain: revoke sessions, reset, block if confirmed', 'Check what the account did', 'Follow the incident process and record it'] },
  { id: 'x3', roles: ['security'], level: 'mid', kind: 'technical', q: 'How does phishing-resistant MFA differ from an authenticator app code?', good: ['FIDO2 or passkeys bind to the site origin', 'Codes and push can be relayed by an adversary-in-the-middle', 'Mentions MFA fatigue', 'Where to require it first (admins)'] },
  { id: 'x4', roles: ['security', 'lead'], level: 'senior', kind: 'scenario', q: 'Ransomware is found on one file server. Walk me through the first two hours.', good: ['Isolate affected systems, preserve evidence', 'Activate the incident plan and roles', 'Check backups are safe and offline', 'Scope: identity compromise, lateral movement', 'Communications, legal and insurer; ICO within 72 hours if personal data is affected'] },
  { id: 'x5', roles: ['security'], level: 'senior', kind: 'technical', q: 'How would you prioritise 2,000 open vulnerabilities?', good: ['Exploitability (KEV list, EPSS) over CVSS alone', 'Exposure: internet-facing first', 'Asset criticality', 'SLAs by risk', 'Fix root causes like missing patching automation'] },
  // DevOps
  { id: 'v1', roles: ['devops'], level: 'junior', kind: 'technical', q: 'What is a container, and how is it different from a virtual machine?', good: ['Shares the host kernel', 'Packages app and dependencies', 'Lighter and faster to start than a VM', 'Isolation is weaker than a VM'] },
  { id: 'v2', roles: ['devops'], level: 'mid', kind: 'technical', q: 'A pod keeps restarting in Kubernetes. How do you find out why?', good: ['kubectl describe for events', 'Logs, including --previous', 'OOMKilled, failing probes, missing config or secrets', 'Resource limits'] },
  { id: 'v3', roles: ['devops'], level: 'mid', kind: 'scenario', q: 'How would you make deployments safe enough to do several times a day?', good: ['Automated tests in CI', 'Small changes', 'Canary or blue-green', 'Automatic rollback on health signals', 'Feature flags'] },
  { id: 'v4', roles: ['devops'], level: 'senior', kind: 'technical', q: 'What are SLOs and error budgets, and how do they change how a team works?', good: ['SLO is a target for a user-facing measure', 'Error budget is the allowed unreliability', 'When the budget is spent, reliability work takes priority', 'Alert on burn rate'] },
  // Data
  { id: 'a1', roles: ['data'], level: 'junior', kind: 'technical', q: 'What’s the difference between a data warehouse and a data lake?', good: ['Warehouse: structured, modelled, SQL', 'Lake: raw files of any format, cheap storage', 'Lakehouse combines them (Delta, Iceberg)', 'When to use each'] },
  { id: 'a2', roles: ['data'], level: 'mid', kind: 'technical', q: 'How would you make a pipeline safe to rerun after a failure?', good: ['Idempotent writes: merge or overwrite partitions', 'Watermarks or checkpoints', 'No duplicate side effects', 'Data quality checks before publish'] },
  { id: 'a3', roles: ['data'], level: 'mid', kind: 'scenario', q: 'A dashboard number is wrong and the business noticed before you did. What do you do?', good: ['Acknowledge and scope the impact', 'Trace lineage to find where it went wrong', 'Fix and backfill', 'Add a test that would have caught it', 'Tell consumers what changed'] },
  { id: 'a4', roles: ['data'], level: 'senior', kind: 'scenario', q: 'How would you decide between batch, CDC and streaming for a new source?', good: ['Freshness the business actually needs', 'Whether deletes and history matter', 'Load on the source', 'Team skills and running cost', 'Start simple'] },
  // Lead
  { id: 'l1', roles: ['lead'], level: 'senior', kind: 'behavioural', q: 'Tell me about someone in your team who was struggling. What did you do?', good: ['Noticed early and talked privately', 'Understood the cause before acting', 'Clear expectations and support', 'Followed up', 'Fair process if it didn’t improve'] },
  { id: 'l2', roles: ['lead'], level: 'senior', kind: 'scenario', q: 'You have budget for one of: a new monitoring tool, a contractor, or training. How do you decide?', good: ['Ties it to team goals and biggest risk', 'Asks the team', 'Considers ongoing cost, not just upfront', 'Measures the result afterwards'] },
  { id: 'l3', roles: ['lead'], level: 'mid', kind: 'behavioural', q: 'How do you protect your team from too much unplanned work?', good: ['Makes interrupt work visible', 'Rota for interrupts so others can focus', 'Pushes back with data', 'Fixes recurring causes'] },
  { id: 'l4', roles: ['lead'], level: 'senior', kind: 'scenario', q: 'A key supplier keeps missing its SLA. What do you do?', good: ['Evidence from reports and tickets', 'Service review meeting with clear asks', 'Uses contract levers: credits, improvement plan', 'Plans an exit if needed'] },
]

/** Topics an interviewer in the UK shouldn’t ask about (Equality Act 2010 and pre-offer health questions). */
export const AVOID: [RegExp, string][] = [
  [/\b(how old|your age|date of birth|when were you born|retire|young team|digital native)\b/i, 'age'],
  [/\b(married|marriage|husband|wife|partner|children|kids|pregnan|family plans|planning a family|start(ing)? a family|childcare|maternity|paternity)\b/i, 'marriage, pregnancy or family plans'],
  [/\b(religio|church|mosque|temple|pray|christmas|ramadan)\b/i, 'religion or belief'],
  [/\b(where are you from|nationality|accent|first language|native speaker|ethnic|race)\b/i, 'race, nationality or ethnic origin'],
  [/\b(sick days|sickness record|illness|disab|health conditions?|medication|mental health)\b/i, 'health or disability (not allowed before a job offer except in narrow cases)'],
  [/\b(gay|straight|sexual|boyfriend|girlfriend|transgender|gender reassignment)\b/i, 'sexual orientation or gender reassignment'],
  [/\b(trade union|union member)\b/i, 'trade union membership'],
]
