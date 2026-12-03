/**
 * Page content (features, how-to, FAQs) for tools that are built.
 * The seed copies this into the CMS once; after that, edit in the admin.
 */
type Content = {
  component: string
  features: { title: string; description: string }[]
  howTo: { step: string; detail?: string }[]
  faqs: { question: string; answer: string }[]
}

export const TOOL_CONTENT: Record<string, Content> = {
  'cidr-subnet-planner': {
    component: 'cidr-planner',
    features: [
      { title: 'Cloud-aware sizing', description: 'Allows for the 5 addresses Azure and AWS reserve in every subnet, and each platform’s minimum subnet size.' },
      { title: 'No overlaps', description: 'Packs the largest subnets first, on correct boundaries, leaving free space in one block.' },
      { title: 'Subnet calculator', description: 'Network, broadcast, usable range, subnet mask and wildcard mask (for ACLs) for any address.' },
      { title: 'Export and share', description: 'Copy or download CSV or Terraform, or copy a link to the exact plan for a teammate.' },
    ],
    howTo: [
      { step: 'Enter your VNet or VPC address space', detail: 'For example 10.20.0.0/16.' },
      { step: 'Pick the platform', detail: 'Azure, AWS or generic. This changes reserved addresses and minimum sizes.' },
      { step: 'List the subnets and how many hosts each needs', detail: 'Include growth: resizing a subnet in use is painful.' },
      { step: 'Copy, download or share the plan', detail: 'CSV for documentation, Terraform for deployment, or a link for review.' },
    ],
    faqs: [
      { question: 'How many IP addresses does Azure reserve in a subnet?', answer: 'Five: the network address, the default gateway, two addresses for Azure DNS, and the broadcast address. A /29 therefore gives you 3 usable addresses.' },
      { question: 'How many IP addresses does AWS reserve in a subnet?', answer: 'Five: the network address, the VPC router, the DNS server, one reserved for future use, and the broadcast address. The smallest subnet AWS allows is a /28, which gives 11 usable addresses.' },
      { question: 'What is a wildcard mask?', answer: 'The inverse of the subnet mask, used in Cisco ACLs and OSPF. For a /24 (255.255.255.0) the wildcard mask is 0.0.0.255.' },
      { question: 'Why does the planner allocate the biggest subnets first?', answer: 'Larger blocks must start on larger boundaries. Placing them first avoids gaps and keeps the remaining space in one contiguous range for future subnets.' },
    ],
  },
  'log-sanitizer': {
    component: 'log-sanitizer',
    features: [
      { title: 'Finds the sensitive stuff', description: 'IPv4/IPv6, MAC addresses, emails, FQDNs, DOMAIN\\user names, GUIDs, passwords, API keys, JWTs, AWS keys, SAS signatures and private keys.' },
      { title: 'Consistent tokens', description: 'The same value always becomes the same token ([HOST-1]), so support can still follow the log.' },
      { title: 'Your own terms', description: 'Add company, server or project names, and keep public domains like microsoft.com readable.' },
      { title: 'Never leaves your device', description: 'Runs entirely in your browser. Nothing is uploaded, stored or tracked.' },
    ],
    howTo: [
      { step: 'Paste a log or config, or open a file', detail: 'Up to 5 MB. Large files are processed when you press Sanitise.' },
      { step: 'Choose what to remove', detail: 'Everything is on by default. Add your own terms, such as the company name.' },
      { step: 'Review the output', detail: 'Check the counts and skim the result. Pattern matching can’t know every name that matters to you.' },
      { step: 'Copy or download the sanitised version', detail: 'Keep the token map to yourself if you need to translate replies from support.' },
    ],
    faqs: [
      { question: 'Is my log uploaded anywhere?', answer: 'No. The sanitiser runs entirely in your browser using JavaScript. The text you paste is never sent to a server, stored, or included in analytics.' },
      { question: 'What are consistent tokens?', answer: 'Each unique value is replaced with a numbered token, and the same value always gets the same token. If sql01.contoso.com appears 40 times it becomes [HOST-1] every time, so the log still tells a coherent story.' },
      { question: 'Will it catch everything sensitive?', answer: 'It catches common patterns reliably, but it cannot know every internal name. Short hostnames without a domain, customer names and project codes should be added as custom terms. Always review the output before sharing it.' },
      { question: 'Why are some domains kept?', answer: 'Public service domains such as microsoft.com or windows.net help support understand the log. A tenant-specific name in front of them, like a storage account name, is still replaced.' },
    ],
  },
  'cron-task-generator': {
    component: 'cron-generator',
    features: [
      { title: 'Plain English in', description: 'Type “every weekday at 9:30” or paste a cron expression. Either works.' },
      { title: 'Explained and previewed', description: 'A readable description plus the next five run times in your time zone.' },
      { title: 'Three platforms', description: 'crontab line, systemd timer, and Windows Task Scheduler (PowerShell and schtasks).' },
      { title: 'Shareable', description: 'Copy a link to the exact schedule for a review or a ticket.' },
    ],
    howTo: [
      { step: 'Describe the schedule or paste a cron expression', detail: 'Or pick a common schedule from the presets.' },
      { step: 'Check the description and next run times', detail: 'Make sure it runs when you expect, especially around weekends and month ends.' },
      { step: 'Add your command', detail: 'For Windows, give the task a name and the program or .ps1 script to run.' },
      { step: 'Copy the crontab line, systemd timer or Windows command', detail: '' },
    ],
    faqs: [
      { question: 'What do the five cron fields mean?', answer: 'In order: minute (0–59), hour (0–23), day of month (1–31), month (1–12) and day of week (0–7, where 0 and 7 are Sunday). An asterisk means “every”.' },
      { question: 'What does */5 mean in cron?', answer: 'A step: */5 in the minute field means every 5 minutes (0, 5, 10 … 55). 9-17/2 means every 2 hours from 09:00 to 17:00.' },
      { question: 'What happens if both day of month and day of week are set?', answer: 'Standard (Vixie) cron runs the job when either one matches. 0 0 13 * 5 runs on the 13th of every month and on every Friday, not only on Friday the 13th.' },
      { question: 'Which time zone does cron use?', answer: 'The server’s system time zone, which on most cloud VMs is UTC. Some cron implementations support a CRON_TZ variable to override it per crontab.' },
    ],
  },
  'json-yaml-formatter': {
    component: 'config-formatter',
    features: [
      { title: 'Format, minify, validate', description: 'Pretty-print or minify JSON, YAML and XML with 2-space, 4-space or tab indentation.' },
      { title: 'Convert JSON ↔ YAML', description: 'Turn a JSON payload into YAML for Kubernetes or Ansible, or the other way round.' },
      { title: 'Errors you can fix', description: 'Plain-English error messages with the line and column, and a button that jumps straight there.' },
      { title: 'Private', description: 'Processed in your browser. Configs often contain secrets, so nothing is uploaded or stored.' },
    ],
    howTo: [
      { step: 'Paste JSON, YAML or XML', detail: 'The format is detected automatically.' },
      { step: 'Choose Format, Minify, or convert to JSON or YAML', detail: '' },
      { step: 'Pick an indent and, optionally, sort keys A–Z', detail: 'Sorting keys makes two configs easier to compare.' },
      { step: 'Copy or download the result', detail: '' },
    ],
    faqs: [
      { question: 'Is my config uploaded?', answer: 'No. Formatting and conversion happen in your browser. Nothing you paste is sent to a server or stored.' },
      { question: 'Why did my YAML comments disappear when converting to JSON?', answer: 'JSON has no comment syntax, so comments can’t be carried over. Anchors and aliases are expanded for the same reason.' },
      { question: 'Will “no” or “yes” be turned into booleans?', answer: 'No. This tool parses YAML 1.2, where only true and false are booleans. Older YAML 1.1 parsers treat yes/no/on/off as booleans (the “Norway problem”), so quote them if another tool reads the file.' },
      { question: 'Why is my JSON invalid?', answer: 'The most common causes are trailing commas, single quotes instead of double quotes, and comments. The error message shows the line and column of the problem.' },
    ],
  },
  'robocopy-rsync-builder': {
    component: 'copy-command-builder',
    features: [
      { title: 'Robocopy and rsync', description: 'Build commands for Windows file servers or Linux and macOS, from the same screen.' },
      { title: 'Every flag explained', description: 'A plain-English line for each option, so you know exactly what the command will do.' },
      { title: 'Safety first', description: 'Warnings for destructive options like /MIR and --delete, and a one-click dry run.' },
      { title: 'Shareable', description: 'Copy a link to the exact command for a change request or a colleague.' },
    ],
    howTo: [
      { step: 'Choose Robocopy or rsync', detail: '' },
      { step: 'Enter the source and destination', detail: 'Network shares (\\\\server\\share) and remote paths (user@host:/path) both work.' },
      { step: 'Pick the options you need', detail: 'Start with a dry run, especially when mirroring.' },
      { step: 'Copy the command and run it', detail: 'Check the log, then run again without the dry-run option.' },
    ],
    faqs: [
      { question: 'What is the difference between /MIR and /E in Robocopy?', answer: '/E copies all subfolders, including empty ones, and never deletes anything. /MIR does the same but also deletes files in the destination that no longer exist in the source, making an exact mirror.' },
      { question: 'How many threads should I use with /MT?', answer: '/MT on its own uses 8 threads; you can set 1 to 128. 8–32 suits most copies. Many small files benefit most; a few huge files gain little.' },
      { question: 'Why does Robocopy return exit code 1?', answer: 'Robocopy’s exit codes are a bitmap: 0 means nothing needed copying, 1 means files were copied successfully, 2 means extra files were found, and 8 or above means failures. Treat 0–7 as success in scripts.' },
      { question: 'What does the trailing slash do in rsync?', answer: 'rsync /data/ dest copies the contents of /data into dest. rsync /data dest copies the folder itself, creating dest/data. It matters most with --delete.' },
    ],
  },
  'sla-downtime-calculator': {
    component: 'sla-calculator',
    features: [
      { title: 'SLA to downtime', description: 'See exactly how much downtime 99.9%, 99.95% or 99.99% allows per day, week, month, quarter and year.' },
      { title: 'Downtime to SLA', description: 'Turn an outage into an availability figure and see which SLA it meets.' },
      { title: 'Composite SLA', description: 'Combine every service a request depends on, with redundancy, to find the real end-to-end SLA.' },
      { title: 'Shareable', description: 'Copy a link to your calculation for a design review.' },
    ],
    howTo: [
      { step: 'Pick a mode', detail: 'SLA → downtime, downtime → SLA, or composite.' },
      { step: 'Enter the availability, the outage, or your list of components', detail: 'For composite, mark components that run as redundant copies.' },
      { step: 'Read the result and copy the summary', detail: 'Use it in design documents, supplier reviews and incident reports.' },
    ],
    faqs: [
      { question: 'How much downtime does 99.9% allow?', answer: 'About 43 minutes 50 seconds a month, or about 8 hours 46 minutes a year (using a 365.25-day year).' },
      { question: 'How do you calculate a composite SLA?', answer: 'For services that are all needed (in series), multiply their availabilities. Two services at 99.95% and 99.99% give 0.9995 × 0.9999 = 99.94%, which is lower than either.' },
      { question: 'How does redundancy change availability?', answer: 'With independent redundant copies, the component is only down when all copies are down: 1 − (1 − A)ⁿ. Two copies at 99.9% give about 99.9999%, provided they don’t share a failure point.' },
      { question: 'Does an SLA guarantee uptime?', answer: 'No. An SLA defines the service credit you can claim if availability falls below the target, usually measured monthly. Design for your own availability needs, not just the vendor’s SLA.' },
    ],
  },
  'address-overlap-checker': {
    component: 'overlap-checker',
    features: [
      { title: 'Finds every overlap', description: 'Paste VNets, VPCs, on-prem sites and VPN peers; see which ranges contain or duplicate each other.' },
      { title: 'Checks common defaults', description: 'Flags clashes with Docker, the AWS default VPC, Kubernetes and AKS service ranges, CGNAT and link-local.' },
      { title: 'Suggests free space', description: 'Finds the next free block of any size in 10/8, 172.16/12 or 192.168/16.' },
      { title: 'Shareable report', description: 'Copy or download the report, or share a link to the exact check.' },
    ],
    howTo: [
      { step: 'Paste your address spaces, one per line', detail: 'Name and CIDR in any order, e.g. "hub-vnet 10.0.0.0/16".' },
      { step: 'Read the overlaps', detail: 'Red rows overlap one of your other ranges; clashes with defaults are listed separately.' },
      { step: 'Find a free range for the next network', detail: 'Pick a size and copy the suggestion.' },
    ],
    faqs: [
      { question: 'Why can’t overlapping VNets be peered?', answer: 'Routing needs every destination to be unique. Azure and AWS refuse to peer networks whose address spaces overlap, and VPNs between overlapping ranges need NAT, which adds complexity and breaks some protocols.' },
      { question: 'Can two CIDR ranges partly overlap?', answer: 'No. Two CIDR blocks are either completely separate, identical, or one sits entirely inside the other. That’s why the checker reports “contains” rather than partial overlaps.' },
      { question: 'Why check against Docker and Kubernetes ranges?', answer: 'Docker’s default bridge (172.17.0.0/16) and Kubernetes service ranges are created automatically. If your corporate network uses the same range, hosts and pods can’t reach those destinations, and the cause is hard to spot.' },
    ],
  },
  'email-auth-record-generator': {
    component: 'email-auth-records',
    features: [
      { title: 'SPF builder', description: 'Tick your email services, add your own IPs, and get a valid record with the DNS lookup count.' },
      { title: 'DKIM and DMARC', description: 'Turn a public key into a DKIM record, and build a DMARC policy with reporting.' },
      { title: 'SPF checker', description: 'Paste an existing record to find +all, ptr, ordering mistakes and lookup-limit problems.' },
      { title: 'Ready for your DNS host', description: 'Host name, type and value, plus a BIND zone-file line with long values split correctly.' },
    ],
    howTo: [
      { step: 'Enter your domain', detail: '' },
      { step: 'Build SPF: tick every service that sends as you', detail: 'Start with ~all, then move to -all once reports look clean.' },
      { step: 'Add DKIM for each sender that gives you a key', detail: 'Microsoft 365 and Google create DKIM for you in their admin centres.' },
      { step: 'Publish DMARC with p=none and a report address', detail: 'Review reports for a few weeks, then move to quarantine and reject.' },
    ],
    faqs: [
      { question: 'Can a domain have two SPF records?', answer: 'No. A domain must have exactly one TXT record starting v=spf1. Two records cause a permanent error and SPF fails for all mail. Merge them into one.' },
      { question: 'What is the SPF 10 lookup limit?', answer: 'Evaluating SPF may trigger at most 10 DNS lookups, counting include, a, mx, exists and redirect, including those inside the records you include. Exceed it and receivers return a permanent error.' },
      { question: 'What is the difference between ~all and -all?', answer: '~all (soft fail) asks receivers to accept but mark mail from unlisted servers; -all (fail) asks them to reject it. With DMARC in place, either works; -all is the stronger statement.' },
      { question: 'What DMARC policy should I start with?', answer: 'Start with p=none and a rua report address to see who sends as your domain. Once all legitimate mail passes, move to p=quarantine, then p=reject.' },
    ],
  },
  'ssl-certificate-csr-toolkit': {
    component: 'cert-toolkit',
    features: [
      { title: 'Decode certificates and CSRs', description: 'Subject, issuer, validity, key size, signature, SANs, key usage and SHA-256 fingerprint for certificates, chains and requests.' },
      { title: 'Spot problems', description: 'Expired or expiring, missing SANs, weak keys, SHA-1, self-signed and over-long lifetimes.' },
      { title: 'Build a CSR', description: 'OpenSSL config and command, or a Windows certreq INF, with every SAN in place.' },
      { title: 'Private by design', description: 'Decoded in your browser. Private keys are detected and refused.' },
    ],
    howTo: [
      { step: 'To check a certificate, paste the PEM text', detail: 'A whole chain works: each certificate is decoded separately.' },
      { step: 'Read the findings', detail: 'Red items will cause browser errors; amber ones are worth fixing.' },
      { step: 'To request a certificate, switch to Build a CSR', detail: 'Enter the hostname and every other name the service answers to.' },
      { step: 'Run the generated command on your server', detail: 'The private key stays on your machine; send only the .csr to your CA.' },
    ],
    faqs: [
      { question: 'Why does the certificate need Subject Alternative Names?', answer: 'Browsers ignore the Common Name and only check the SAN list. A certificate without the hostname in its SANs shows a name-mismatch error, even if the CN is right.' },
      { question: 'How long can a public TLS certificate be valid?', answer: 'Publicly trusted certificates are currently limited to 398 days, and the CA/Browser Forum has agreed to shorten this in stages. Automate renewal (for example with ACME) where you can.' },
      { question: 'Is it safe to paste a certificate here?', answer: 'Yes. Certificates and CSRs contain only public information, and they’re decoded in your browser. Never paste a private key into any website; this tool refuses them.' },
      { question: 'RSA or ECDSA?', answer: 'RSA 2048 works with everything. ECDSA P-256 gives equivalent security with smaller keys and faster handshakes, and is supported by all modern clients; some very old devices only support RSA.' },
    ],
  },
  'email-header-analyzer': {
    component: 'header-analyzer',
    features: [
      { title: 'Authentication at a glance', description: 'SPF, DKIM, DMARC and Microsoft composite authentication results, with the domains involved.' },
      { title: 'Phishing tells', description: 'Display-name spoofing, Reply-To redirection, misaligned senders and spam verdicts.' },
      { title: 'Delivery route', description: 'Every Received hop, oldest first, with the delay at each step.' },
      { title: 'Local only', description: 'Headers contain names and addresses, so they’re parsed in your browser and never uploaded.' },
    ],
    howTo: [
      { step: 'Copy the message headers from your mail client', detail: 'Instructions for Outlook and Gmail are shown above the input.' },
      { step: 'Paste them in', detail: 'Only the headers are needed, not the message body.' },
      { step: 'Read the verdict and findings', detail: 'Red findings are strong warning signs; amber ones need a second look.' },
      { step: 'Copy the report for your ticket or security team', detail: '' },
    ],
    faqs: [
      { question: 'Can headers prove an email is genuine?', answer: 'They show whether the sending server was authorised and the message unaltered. They can’t detect a compromised real account sending genuine-looking mail, so treat unexpected requests with caution regardless.' },
      { question: 'What does DMARC fail mean?', answer: 'Neither SPF nor DKIM passed for a domain that aligns with the visible From address. It’s the strongest sign that the From address was forged.' },
      { question: 'Why is the Return-Path different from the From address?', answer: 'Mailing services and CRMs send on your behalf and use their own bounce address. That’s normal if DMARC passes; combined with a DMARC failure it’s a warning sign.' },
      { question: 'What is SCL in Microsoft 365 headers?', answer: 'The Spam Confidence Level: −1 means filtering was bypassed, 0–1 not spam, 5–6 spam and 9 high-confidence spam.' },
    ],
  },
  'security-header-builder': {
    component: 'security-headers',
    features: [
      { title: 'All the important headers', description: 'HSTS, Content-Security-Policy, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, X-Frame-Options and cross-origin policies.' },
      { title: 'CSP made practical', description: 'Add origins per resource type, toggle inline styles, and start in report-only mode.' },
      { title: 'Config for your server', description: 'Ready-to-paste Nginx, Apache, Caddy, IIS, Cloudflare Pages / Netlify and Next.js configuration.' },
      { title: 'Warnings that matter', description: 'Explains the risk of unsafe-inline, HSTS preload and cross-origin isolation before you deploy.' },
    ],
    howTo: [
      { step: 'Start from the sample or the strict preset', detail: '' },
      { step: 'List the external origins your site loads from', detail: 'Check your browser’s Network tab for scripts, fonts and APIs.' },
      { step: 'Pick your server and copy the configuration', detail: '' },
      { step: 'Deploy CSP in report-only mode, fix violations, then enforce', detail: '' },
    ],
    faqs: [
      { question: 'Do I still need X-Frame-Options if I set frame-ancestors?', answer: 'Modern browsers use CSP frame-ancestors and ignore X-Frame-Options when both are present. Keeping X-Frame-Options covers older browsers and some scanners.' },
      { question: 'Why start CSP in report-only mode?', answer: 'A strict policy often blocks something you forgot, such as an analytics script or font. Report-only shows the violations without breaking the site, so you can fix the policy first.' },
      { question: 'What does HSTS preload do?', answer: 'It adds your domain to a list built into browsers so they never connect over plain HTTP. It requires includeSubDomains and a max-age of at least a year, and removal takes months, so make sure every subdomain supports HTTPS first.' },
    ],
  },
  'cloud-naming-generator': {
    component: 'cloud-naming',
    features: [
      { title: 'CAF-style names', description: 'Resource-type abbreviations from Microsoft’s Cloud Adoption Framework, with environment, region and instance.' },
      { title: 'Checks the rules', description: 'Length limits, character rules and globally unique names, with automatic hyphen removal where needed.' },
      { title: 'Export', description: 'CSV for documentation, or a Terraform locals block to use in code.' },
      { title: 'Shareable', description: 'Agree a convention by sharing a link with your team.' },
    ],
    howTo: [
      { step: 'Enter an optional org prefix and the workload name', detail: '' },
      { step: 'Choose the environment, region and instance number', detail: '' },
      { step: 'Pick the resources you need', detail: 'Red rows break a naming rule; shorten the workload name.' },
      { step: 'Copy the CSV or Terraform locals', detail: '' },
    ],
    faqs: [
      { question: 'Why do storage account names have no hyphens?', answer: 'Storage account names must be 3–24 lowercase letters and numbers only, and globally unique because they become part of the account’s public URL.' },
      { question: 'Should names include the cost centre or owner?', answer: 'No. Names are hard to change, and owners and cost centres change often. Put that information in tags instead and keep names to type, workload, environment, region and instance.' },
      { question: 'Why is the Windows VM name limited to 15 characters?', answer: 'Azure uses the VM name as the Windows computer name by default, and Windows NetBIOS names are limited to 15 characters.' },
    ],
  },
}
