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
      { question: 'How many usable hosts are in a /24, /26 and /30?', answer: 'A /24 has 256 addresses and 254 usable hosts, a /26 has 64 addresses and 62 usable hosts, and a /30 has 4 addresses and 2 usable hosts. In each case the first address is the network and the last is the broadcast. In Azure and AWS, subtract 5 rather than 2.' },
      { question: 'How do I find the network and broadcast address of a subnet?', answer: 'A /n block holds 2 to the power (32 − n) addresses and always starts on a multiple of that size. For 192.168.10.70/26 the block size is 64, so the network is 192.168.10.64 and the broadcast is the last address before the next block, 192.168.10.127. Paste any address with its prefix into the subnet calculator to check.' },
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
      { question: 'Which plugins have a form?', answer: 'Fifteen Homebridge Verified plugins updated in the last year, each drawn from its own config.schema.json at a pinned version (listed on this page). Any other plugin works too: add a platform or accessory block and type its settings as JSON.' },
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
  'm365-license-matrix': {
    component: 'm365-licences',
    features: [
      { title: 'Cheapest fit first', description: 'Tick the features you need and the plans are ranked by cost, including the cheapest add-ons to fill any gaps.' },
      { title: 'July 2026 prices, 15 currencies', description: 'Microsoft’s July 2026 list prices with and without Teams, shown in pounds, euros, dollars and more at today’s ECB rate (or your own), with optional VAT.' },
      { title: 'Business, Enterprise and Frontline', description: 'Handles the 300-seat Business cap and frontline-only F1/F3 plans.' },
      { title: 'Full feature matrix', description: 'See which plan includes Intune, Entra ID P1/P2, Defender, Purview, Teams Phone and Power BI at a glance.' },
    ],
    howTo: [
      { step: 'Tick what your users need', detail: 'For example desktop apps, Intune and Conditional Access (Entra ID P1).' },
      { step: 'Enter the number of users', detail: 'Over 300 removes the Business plans.' },
      { step: 'Choose with or without Teams, and whether they are frontline workers', detail: '' },
      { step: 'Compare the options and copy the summary', detail: 'Share the link with whoever signs off the budget.' },
    ],
    faqs: [
      { question: 'What is the cheapest Microsoft 365 plan with Intune?', answer: 'For desk-based staff it is usually Microsoft 365 Business Premium, which also includes desktop apps, Entra ID P1 and Defender for Business. Above 300 users, Microsoft 365 E3 is the usual choice. Frontline workers can use F1 or F3.' },
      { question: 'Is Business Premium cheaper than Microsoft 365 E3?', answer: 'Yes: at July 2026 list prices Business Premium is $22 per user per month and Microsoft 365 E3 is $39, but Business Premium is capped at 300 users and lacks some E3 features such as Windows Enterprise.' },
      { question: 'Why are there prices without Teams?', answer: 'Microsoft sells its suites with and without Teams. The no-Teams versions are cheaper and are for organisations that license Teams separately or don’t use it.' },
      { question: 'Why might the price in pounds or euros differ from Microsoft’s?', answer: 'Microsoft sets local price lists separately and adjusts them a few times a year, so they rarely match today’s exchange rate exactly. The tool converts the US list price at the European Central Bank rate; if you have a quote, enter your own rate.' },
      { question: 'Are these the prices I will pay?', answer: 'They are US list prices for an annual commitment. Monthly billing, other currencies, CSP partners and Enterprise Agreements all differ, and existing customers keep their price until renewal.' },
    ],
  },
  'llm-cost-estimator': {
    component: 'llm-cost',
    features: [
      { title: 'Compare 13 models', description: 'Current Claude, GPT and Gemini models side by side, cheapest first, with a bar chart of monthly cost.' },
      { title: 'Caching and batch', description: 'Models prompt caching and the 50% batch discount, which often change the answer more than the model does.' },
      { title: 'Long-context pricing', description: 'Switches to the higher rates automatically when a request goes over a model’s long-context threshold.' },
      { title: 'Your own rates', description: 'Add negotiated, Azure, Bedrock or Vertex prices, and count tokens from a sample prompt without it leaving your browser.' },
    ],
    howTo: [
      { step: 'Pick a typical workload or enter your own token counts', detail: 'Input includes the system prompt, history and any retrieved documents.' },
      { step: 'Set requests per day and days per month', detail: '' },
      { step: 'Set how much input is cached and whether you can use batch', detail: '' },
      { step: 'Compare the monthly costs and export the CSV', detail: 'Then test quality on your own prompts before choosing.' },
    ],
    faqs: [
      { question: 'How many tokens is a word?', answer: 'In English, a token is roughly four characters or three-quarters of a word, so 1,000 words is about 1,300 tokens. Code and other languages vary, and each provider’s tokeniser is different.' },
      { question: 'Why are output tokens more expensive?', answer: 'Output is generated one token at a time, which uses far more compute than reading input. Output is typically four to eight times the input price, and reasoning or thinking tokens are billed as output.' },
      { question: 'What is prompt caching?', answer: 'If the start of your prompt (such as a long system prompt or document) is the same across requests, providers can cache it and charge a small fraction of the input price for those tokens on later requests.' },
      { question: 'When should I use the batch API?', answer: 'For work that doesn’t need an instant answer, such as overnight summaries or classification backlogs. Results come back within 24 hours at about half the price.' },
    ],
  },
  'powershell-admin-builder': {
    component: 'powershell-builder',
    features: [
      { title: 'Over 120 admin tasks', description: 'Exchange, Entra ID, licences, Intune, Teams and Teams Phone, SharePoint and OneDrive, Purview, security response and usage reports, with search to find the one you need.' },
      { title: 'Ready to run', description: 'Connects to exactly the services the task needs (Graph with least-privilege scopes, Exchange, Security & Compliance, Teams or SharePoint), makes the change, checks the result and disconnects.' },
      { title: 'Safe by default', description: 'Undo any permission with one tick, and add -WhatIf for a dry run.' },
      { title: 'Private', description: 'Addresses you type stay in your browser; the share link only includes the task.' },
    ],
    howTo: [
      { step: 'Choose a task', detail: 'For example Full Access to a mailbox or assigning a licence.' },
      { step: 'Fill in the mailbox, user and options', detail: 'Invalid addresses are highlighted.' },
      { step: 'Tick dry run the first time', detail: '' },
      { step: 'Copy or download the .ps1 and run it in PowerShell 7', detail: '' },
    ],
    faqs: [
      { question: 'Should I use MSOnline or AzureAD PowerShell?', answer: 'No. Both modules are retired. Use Microsoft Graph PowerShell (Microsoft.Graph) for users, groups and licences, and ExchangeOnlineManagement for mailboxes.' },
      { question: 'What is the difference between Send As and Send on Behalf?', answer: 'Send As makes the message look as if it came from the mailbox itself. Send on Behalf shows “Jane on behalf of Sales”, so recipients can see who actually sent it.' },
      { question: 'Which modules do I need?', answer: 'Microsoft.Graph for Entra ID, licences, Intune and reports; ExchangeOnlineManagement for Exchange and for Security & Compliance (Purview); MicrosoftTeams for Teams and Teams Phone; and Microsoft.Online.SharePoint.PowerShell for SharePoint and OneDrive. Each script includes the one-off Install-Module line it needs.' },
      { question: 'Can a shared mailbox be used without a licence?', answer: 'Yes, as long as it is under 50 GB and has no archive or litigation hold. Users who access it need their own licence.' },
      { question: 'Why does auto-mapping matter?', answer: 'Auto-mapping adds the mailbox to the user’s Outlook automatically. It is convenient, but for very large mailboxes or ones with many delegates it can make Outlook slow, so you can turn it off.' },
    ],
  },
  'windows-error-translator': {
    component: 'windows-errors',
    features: [
      { title: 'Any format', description: 'Paste a hex code, a negative decimal from a log, a Win32 number, a stop code or just words from the message.' },
      { title: 'Decodes the structure', description: 'Splits any HRESULT or NTSTATUS into severity, facility and code, and unwraps Win32 errors hidden inside 0x8007xxxx.' },
      { title: 'Causes and commands', description: 'Likely causes and copyable commands to check each one, from DISM to Kerberos SPNs.' },
      { title: 'Works offline', description: 'The whole database is in the page. Nothing you type is sent anywhere.' },
    ],
    howTo: [
      { step: 'Paste the error code or stop code', detail: 'For example 0x80070005, -2147024891 or DPC_WATCHDOG_VIOLATION.' },
      { step: 'Read the meaning and likely causes', detail: '' },
      { step: 'Copy the commands to check', detail: 'Replace the placeholders in angle brackets first.' },
      { step: 'Not listed? Use the facility and the Microsoft Learn link', detail: '' },
    ],
    faqs: [
      { question: 'What does 0x80070005 mean?', answer: 'Access is denied. 0x8007 means the error came from Win32, and 0x0005 is ERROR_ACCESS_DENIED. Check permissions, whether the process is elevated, and whether security software is blocking it.' },
      { question: 'Why do some error codes look negative?', answer: 'HRESULTs are 32-bit values with the top bit set for failures, so programs that print them as signed integers show a negative number. -2147024891 and 0x80070005 are the same code.' },
      { question: 'How do I find which driver caused a blue screen?', answer: 'Check the stop screen or the System event log for a named .sys file, and open the minidump in C:\\Windows\\Minidump with WinDbg and run !analyze -v.' },
      { question: 'How can I look up a code that isn’t listed?', answer: 'On any Windows machine, run certutil -error followed by the code to print the system’s own message text.' },
    ],
  },
  'conditional-access-planner': {
    component: 'ca-planner',
    features: [
      { title: '38 recommended policies', description: 'Microsoft’s Conditional Access templates and more: admins, MFA, legacy auth, devices, app protection, risk, insider risk, device code flow, token protection, guests and workload identities.' },
      { title: 'Build any policy', description: 'Every Conditional Access setting: users, guests, roles and service principals; apps, user actions and authentication contexts; risk, platforms, locations, client apps, device filters and authentication flows; every grant and session control.' },
      { title: 'Explained and checked', description: 'Each policy is described in plain English and checked for mistakes Graph would reject or that could lock you out.' },
      { title: 'Import what you have', description: 'Paste policies exported from your tenant to see what they do, fix them or reuse them. Retired controls are flagged.' },
      { title: 'Ready to deploy', description: 'A PowerShell script that creates the break-glass group and named locations, looks up groups, users and locations by name, and creates every policy in report-only mode.' },
    ],
    howTo: [
      { step: 'Choose your licence and add-ons', detail: 'P1 comes with Business Premium and E3; P2 with E5.' },
      { step: 'Tick the templates you want', detail: 'The defaults are a sensible baseline. Customise any of them, or build your own.' },
      { step: 'Add named locations', detail: 'Office and VPN IP ranges, and any countries to block or allow.' },
      { step: 'Fix anything flagged, then run the script', detail: 'Policies are created in report-only mode.' },
      { step: 'Follow the rollout plan', detail: 'Review the report-only results, then switch policies on one at a time.' },
    ],
    faqs: [
      { question: 'What is a break-glass account?', answer: 'An emergency access account excluded from Conditional Access, so you can still sign in if a policy or MFA service goes wrong. Microsoft recommends two cloud-only accounts with FIDO2 keys, monitored for any sign-in.' },
      { question: 'Should I use Security defaults or Conditional Access?', answer: 'Security defaults are free and require MFA for everyone and block legacy authentication. If you have Entra ID P1 or P2, Conditional Access gives you finer control. You can’t use both at once.' },
      { question: 'What is report-only mode?', answer: 'The policy is evaluated at every sign-in and the result is logged, but nothing is enforced. It shows exactly who would have been blocked or prompted before you switch it on.' },
      { question: 'What happened to “Require approved client app”?', answer: 'Microsoft retired it in June 2026. Use “Require app protection policy” on iOS and Android instead. Imported policies that use it are converted and flagged.' },
      { question: 'Why are some policies created through the beta API?', answer: 'Token protection and continuous access evaluation settings are only available in the Microsoft Graph beta endpoint. The script uses beta only for policies that need it.' },
      { question: 'What is an authentication context?', answer: 'A tag (c1 to c99) you attach to sensitive SharePoint sites, sensitivity labels or PIM role activations, so a Conditional Access policy can demand stronger sign-in only when someone reaches them.' },
    ],
  },
  'adr-generator': {
    component: 'adr-generator',
    features: [
      { title: 'MADR or classic', description: 'Outputs MADR 4 (with front matter and pros and cons) or the original Nygard format.' },
      { title: 'Prompts for the hard parts', description: 'A completeness check flags missing context, single-option decisions and decisions with no downsides.' },
      { title: 'Git-ready file names', description: 'Numbers and names files like 0007-use-postgresql-for-the-order-service.md.' },
      { title: 'Drafts stay private', description: 'Your draft is kept in this browser only, so you can come back to it later.' },
    ],
    howTo: [
      { step: 'Give the decision a short title and number', detail: '' },
      { step: 'Describe the context and drivers', detail: 'Why the decision is needed now and what matters most.' },
      { step: 'Add at least two options with pros and cons, and pick one', detail: '' },
      { step: 'Record the reason and the trade-offs, then download the Markdown', detail: '' },
    ],
    faqs: [
      { question: 'What is an Architecture Decision Record?', answer: 'A short document that captures one significant technical decision: the context, the options considered, what was chosen and why, and the consequences. Kept with the code, ADRs explain why the system is the way it is.' },
      { question: 'MADR or Nygard format?', answer: 'Michael Nygard’s original format is short: context, decision, consequences. MADR adds decision drivers and the pros and cons of each option, which suits decisions with real alternatives.' },
      { question: 'Can I change an accepted ADR?', answer: 'Treat accepted ADRs as a record. To change a decision, write a new ADR that supersedes the old one and update the old one’s status to Superseded.' },
    ],
  },
  'ha-dr-planner': {
    component: 'ha-dr-planner',
    features: [
      { title: 'Strategy per workload', description: 'Enter RTO and RPO and get the cheapest of the four DR strategies that meets them, with the reason the cheaper one falls short.' },
      { title: 'AWS and Azure examples', description: 'The services that implement each strategy on both clouds, and how often to test it.' },
      { title: 'Composite availability', description: 'Multiply the SLAs of everything in a request’s path, add zone redundancy and see the real number of nines and downtime.' },
      { title: 'Shareable plan', description: 'Export the whole plan as Markdown for a design document.' },
    ],
    howTo: [
      { step: 'List your workloads with RTO and RPO', detail: 'Use 30s, 15m, 4h or 2d, or add a tier.' },
      { step: 'Read the recommended strategy for each', detail: '' },
      { step: 'List the components in one workload’s path with their SLAs', detail: 'Add parallel instances for zone redundancy.' },
      { step: 'Check it meets the target and export the plan', detail: '' },
    ],
    faqs: [
      { question: 'What is the difference between RTO and RPO?', answer: 'RTO (recovery time objective) is how long a system can be down. RPO (recovery point objective) is how much recent data you can afford to lose, measured in time.' },
      { question: 'What is pilot light vs warm standby?', answer: 'Pilot light keeps data replicated with the rest of the system switched off, so it must be started and scaled during a disaster. Warm standby keeps a smaller, fully working copy running all the time, so recovery takes minutes.' },
      { question: 'How do I calculate composite availability?', answer: 'Multiply the availability of every component a request depends on. Three components at 99.9% give about 99.7%. Running a component twice in parallel turns 99.9% into 99.9999%, if failures are independent.' },
    ],
  },
  'well-architected-checklist': {
    component: 'well-architected',
    features: [
      { title: 'Six pillars, 34 practices', description: 'Operations, security, reliability, performance, cost and sustainability, in plain questions.' },
      { title: 'Weighted scores', description: 'Key practices count for more, and each pillar gets a score and a bar.' },
      { title: 'Ranked risks', description: 'Every “No” and “Partly” becomes a risk ranked High, Medium or Low, with room for notes and actions.' },
      { title: 'Report to share', description: 'Export a Markdown report for the team or a design review. Answers are saved in your browser only.' },
    ],
    howTo: [
      { step: 'Name the workload', detail: '' },
      { step: 'Answer each practice Yes, Partly, No or N/A', detail: 'Add a note to anything that isn’t a Yes.' },
      { step: 'Review the scores and ranked risks', detail: '' },
      { step: 'Export the report', detail: '' },
    ],
    faqs: [
      { question: 'What is the Well-Architected Framework?', answer: 'Guidance from AWS and Microsoft Azure for designing and running reliable, secure, efficient and cost-effective cloud workloads, organised into pillars.' },
      { question: 'Is this the official review?', answer: 'No. It’s a quick self-assessment of the practices both frameworks share. Use the official AWS Well-Architected Tool or Azure Well-Architected Review for a full assessment.' },
      { question: 'How often should we review a workload?', answer: 'Before go-live, after major changes and at least once a year.' },
    ],
  },
  'vmware-exit-calculator': {
    component: 'vmware-exit',
    features: [
      { title: 'Four options side by side', description: 'Staying on VMware (VCF or VVF) against Hyper-V, Proxmox VE and public cloud, over one to ten years.' },
      { title: 'Broadcom’s core rules built in', description: 'Applies the 16-core-per-CPU minimum and shows how many cores you pay for that you don’t have.' },
      { title: 'The whole cost', description: 'Licences, migration effort, training, hardware refresh and datacentre running costs, each with a breakdown.' },
      { title: 'Your numbers', description: 'Every price and rate is editable, in 15 currencies, with sourced 2026 defaults.' },
    ],
    howTo: [
      { step: 'Enter your hosts, CPUs, cores, VMs and storage', detail: '' },
      { step: 'Pick VCF or VVF and enter your renewal quote if you have one', detail: '' },
      { step: 'Adjust migration effort, cloud rates and hardware costs', detail: '' },
      { step: 'Compare the totals and copy the summary', detail: '' },
    ],
    faqs: [
      { question: 'How is VMware licensed now?', answer: 'Since Broadcom’s acquisition, VMware is sold as per-core subscriptions in two main bundles: VMware Cloud Foundation (VCF) and vSphere Foundation (VVF). Every physical core is counted, with a minimum of 16 cores per CPU.' },
      { question: 'Is there a 72-core minimum order?', answer: 'Not in Broadcom’s own documents, which give only the 16-core minimum per CPU. A distributor announced a 72-core minimum order for April 2025, and it was reported withdrawn within days. The calculator leaves it off; tick it if your quote includes it.' },
      { question: 'Do I need extra Windows licences for Hyper-V?', answer: 'Usually not. If you already license Windows Server Datacenter on every host for your Windows VMs, which you need on VMware too, that same licence covers Hyper-V and unlimited Windows VMs.' },
      { question: 'Is Proxmox free?', answer: 'Proxmox VE is open source and free to use. The subscription, priced per CPU socket per year, buys access to the enterprise update repository and technical support.' },
      { question: 'What does this leave out?', answer: 'Backup and monitoring licence changes, storage or network redesign, downtime during migration, and any VMware contract penalties. Add them to the training and tooling figure if they apply.' },
    ],
  },
  'cloud-vs-onprem-tco': {
    component: 'tco-calc',
    features: [
      { title: 'Year by year', description: 'Hardware purchases and refreshes, power, space, support, licences and staff against the cloud bill, with running totals.' },
      { title: 'Finds the crossover', description: 'Shows the year when one option overtakes the other, which is often the real answer.' },
      { title: 'Growth and discounts', description: 'Models yearly growth, reservation discounts, egress and support plans.' },
      { title: 'Any currency', description: 'Enter figures in your own currency and export the projection as CSV.' },
    ],
    howTo: [
      { step: 'Set the period, growth and staff cost', detail: '' },
      { step: 'Fill in the on-premises side', detail: 'Servers, power, space, storage, licences and engineers.' },
      { step: 'Fill in the cloud side', detail: 'Use the AWS or Azure pricing calculator for compute.' },
      { step: 'Compare running totals and download the CSV', detail: '' },
    ],
    faqs: [
      { question: 'What is PUE?', answer: 'Power usage effectiveness: total facility power divided by IT power. A PUE of 1.6 means every 1 kW of servers needs another 0.6 kW for cooling and losses. Modern colocation is around 1.2–1.4; a typical office server room can be 2 or more.' },
      { question: 'Is cloud always more expensive for steady workloads?', answer: 'Not always. Steady workloads on reserved instances can be close to on-premises once staff, power, space and refresh are included. The gap widens for very large, stable estates and narrows for small or spiky ones.' },
      { question: 'Why include staff costs?', answer: 'Engineer time is often the largest line in on-premises TCO, covering hardware, firmware, patching and capacity planning. Moving to cloud changes that work rather than removing it, so estimate both sides honestly.' },
    ],
  },
  'compliance-readiness-mapper': {
    component: 'compliance-mapper',
    features: [
      { title: 'Answer once, six frameworks', description: '24 common controls mapped to Cyber Essentials, ISO 27001:2022, SOC 2, NIST CSF 2.0, NIS2 and GDPR.' },
      { title: 'Clause references', description: 'Each control shows the Annex A controls, criteria, categories or articles it helps you meet.' },
      { title: 'Readiness per framework', description: 'A score and gap count for every framework you pick.' },
      { title: 'Export and keep private', description: 'A gap report or full control matrix as CSV. Answers stay in your browser.' },
    ],
    howTo: [
      { step: 'Pick the frameworks you care about', detail: '' },
      { step: 'Mark each control In place, Partly or Missing', detail: '' },
      { step: 'Review readiness and gaps for each framework', detail: '' },
      { step: 'Export the gap report or control matrix', detail: '' },
    ],
    faqs: [
      { question: 'What is the difference between Cyber Essentials and ISO 27001?', answer: 'Cyber Essentials is a UK certification covering five technical controls: firewalls, secure configuration, security updates, user access control and malware protection. ISO 27001 is an international standard for a whole information security management system, including risk management, policies, audits and 93 Annex A controls.' },
      { question: 'Does NIS2 apply to my organisation?', answer: 'NIS2 applies to medium and large organisations in sectors the EU lists as essential or important, such as energy, transport, health, digital infrastructure and managed service providers, plus some smaller ones. Each EU country sets the details in its own law. It doesn’t apply in the UK, which has its own NIS regulations.' },
      { question: 'Is a high score the same as being compliant?', answer: 'No. Each framework also requires documentation, scoping, evidence and, for certification, an audit. Use the score to find gaps and plan work, then confirm with the standard or an auditor.' },
    ],
  },
  'jwt-decoder': {
    component: 'jwt-decoder',
    features: [
      { title: 'Offline decoding', description: 'Header and payload decoded in your browser. The token never leaves the page or goes in a link.' },
      { title: 'Claims explained', description: 'Plain-English meanings for standard and Entra ID claims such as scp, roles, tid, oid and amr.' },
      { title: 'Live expiry', description: 'Shows whether the token is valid, expired or not yet valid, with a ticking countdown and its lifetime.' },
      { title: 'Risk checks', description: 'Flags alg "none", missing expiry or audience, and unusually long lifetimes.' },
    ],
    howTo: [
      { step: 'Paste the token', detail: 'With or without the “Bearer ” prefix.' },
      { step: 'Check expiry and the algorithm', detail: '' },
      { step: 'Read the claims table', detail: 'Times are shown in your local time.' },
      { step: 'Copy the decoded header or payload as JSON', detail: '' },
    ],
    faqs: [
      { question: 'Is it safe to paste a JWT here?', answer: 'The token is decoded with JavaScript in your browser and never sent, stored or added to the link. Still treat live tokens like passwords: anyone who has one can use it until it expires.' },
      { question: 'Does this verify the signature?', answer: 'No. It decodes the token so you can read it. Verifying needs the issuer’s public key (from its JWKS endpoint) or the shared secret, and should happen in your API.' },
      { question: 'Why can I read the payload without a key?', answer: 'JWTs are signed, not encrypted. The payload is only Base64url-encoded, so anyone can read it. Signing stops it being changed. Never put secrets in a JWT.' },
      { question: 'What is the difference between scp and roles?', answer: 'In Microsoft Entra ID, scp lists delegated permissions an app has on behalf of a signed-in user, while roles lists app roles or application permissions granted directly to the user or app.' },
    ],
  },
  'regex-tester': {
    component: 'regex-tester',
    features: [
      { title: '16 IT patterns', description: 'IPv4, CIDR, IPv6, MAC, GUID, UPN, FQDN, ISO and syslog timestamps, SIDs, paths, hashes, ARNs and Azure resource IDs.' },
      { title: 'Live highlighting', description: 'Matches highlighted as you type, with capture and named groups in a table.' },
      { title: 'Explained', description: 'A plain-English breakdown of each part of the pattern, plus a warning for patterns prone to catastrophic backtracking.' },
      { title: 'Can’t hang', description: 'Runs in a background worker that’s stopped after 1.5 seconds, and your test text never goes in the share link.' },
    ],
    howTo: [
      { step: 'Pick a pattern from the library, or write your own', detail: '' },
      { step: 'Set flags', detail: 'g for every match, i to ignore case, m for line-by-line ^ and $.' },
      { step: 'Paste some real log lines', detail: '' },
      { step: 'Check the highlighted matches and groups, then share the pattern', detail: '' },
    ],
    faqs: [
      { question: 'Which regex flavour does this use?', answer: 'JavaScript (ECMAScript). Character classes, groups, quantifiers and look-ahead work the same in PCRE, .NET, Python and most tools, but features such as possessive quantifiers, some look-behinds and inline flags vary.' },
      { question: 'What is catastrophic backtracking?', answer: 'Patterns with nested repetition, like (a+)+, can try an exponential number of combinations on text that almost matches, freezing the program. Make repeated parts mutually exclusive or use atomic groups where your language supports them.' },
      { question: 'How do I match a whole line?', answer: 'Use ^ and $ with the m (multi-line) flag, for example ^.*ERROR.*$ to match every line containing ERROR.' },
    ],
  },
  'hash-encoding-suite': {
    component: 'hash-suite',
    features: [
      { title: 'Verify downloads', description: 'Drop a file, paste the publisher’s checksum and get a clear match or mismatch. The algorithm is detected from the checksum’s length.' },
      { title: 'Five algorithms', description: 'SHA-256, SHA-512, SHA-384, SHA-1 and MD5, computed locally with Web Crypto.' },
      { title: 'Encoders', description: 'Base64, Base64url, URL, hex and HTML entities, both ways, UTF-8 safe.' },
      { title: 'Never uploaded', description: 'Files are read in your browser; nothing leaves your machine.' },
    ],
    howTo: [
      { step: 'Choose Check a file, Hash text or Encode / decode', detail: '' },
      { step: 'Drop the file or type the text', detail: '' },
      { step: 'Paste the expected checksum to compare', detail: 'The whole line from a SHA256SUMS file works too.' },
      { step: 'Copy the result', detail: '' },
    ],
    faqs: [
      { question: 'How do I check a file hash on Windows or Linux?', answer: 'On Windows: certutil -hashfile file.iso SHA256 or Get-FileHash file.iso in PowerShell. On Linux: sha256sum file.iso. On macOS: shasum -a 256 file.iso.' },
      { question: 'Is MD5 still safe?', answer: 'For spotting accidental corruption, yes. For security, no: attackers can create different files with the same MD5 or SHA-1 hash. Use SHA-256 or stronger, and prefer signed downloads.' },
      { question: 'Is Base64 encryption?', answer: 'No. Base64 just turns bytes into text so they can travel through systems that only handle text. Anyone can decode it.' },
    ],
  },
  'timestamp-converter': {
    component: 'timestamp-converter',
    features: [
      { title: 'Reads anything', description: 'Unix seconds, milliseconds, microseconds or nanoseconds, ISO 8601, Windows FILETIME and AD timestamps, .NET ticks, Excel, Apache, syslog and M/D/YYYY.' },
      { title: 'Shows the alternatives', description: 'When a number could be more than one format, every plausible reading is offered.' },
      { title: 'Any time zone', description: 'See the same moment in UTC and your chosen zones, with offsets and daylight saving applied.' },
      { title: 'Converts back', description: 'Every format, ready to copy, including FILETIME for LDAP filters.' },
    ],
    howTo: [
      { step: 'Paste a timestamp from a log or attribute', detail: 'Or press Now.' },
      { step: 'Pick the right reading if there’s more than one', detail: '' },
      { step: 'Add the time zones you work across', detail: '' },
      { step: 'Copy the format you need', detail: '' },
    ],
    faqs: [
      { question: 'How do I convert lastLogonTimestamp or pwdLastSet?', answer: 'They’re Windows FILETIME values: the number of 100-nanosecond intervals since 1 January 1601 UTC. Paste the 18-digit number here, or in PowerShell use [datetime]::FromFileTimeUtc(value).' },
      { question: 'Is a Unix timestamp in seconds or milliseconds?', answer: 'Ten digits (e.g. 1796381769) is seconds, used by most Unix tools and APIs. Thirteen digits is milliseconds, used by JavaScript, Java and many logging systems.' },
      { question: 'Why are my log times an hour out?', answer: 'Usually one system logs in UTC and another in local time with daylight saving. Syslog lines often have no time zone at all, so check each source’s setting and convert everything to UTC before comparing.' },
    ],
  },
  'password-key-generator': {
    component: 'password-generator',
    features: [
      { title: 'Four generators', description: 'Passwords, memorable passphrases, prefixed API keys and secrets, and UUIDs (v4 random or v7 time-ordered).' },
      { title: 'Properly random', description: 'Web Crypto with rejection sampling, so every character and word is equally likely.' },
      { title: 'Honest strength', description: 'Entropy in bits, calculated from the actual character set or word list.' },
      { title: 'Never sent', description: 'Generated in your browser; only the options go in a share link.' },
    ],
    howTo: [
      { step: 'Choose what to generate', detail: '' },
      { step: 'Set the length, character types or number of words', detail: '' },
      { step: 'Check the strength', detail: '70 bits or more is strong.' },
      { step: 'Copy one, or generate again', detail: '' },
    ],
    faqs: [
      { question: 'How long should a password be?', answer: 'For accounts protected by rate limiting and MFA, 14 or more random characters is plenty. For anything that could be attacked offline, such as encryption keys or password-manager master passwords, aim for 80 bits or more: about 14 random characters with symbols, or 7 random words.' },
      { question: 'Are passphrases as strong as random passwords?', answer: 'Yes, if the words are chosen randomly. Each word from this list adds about 9 bits, so 7 words gives about 64 bits and 9 words about 83, and they’re much easier to type.' },
      { question: 'UUID v4 or v7?', answer: 'v4 is fully random. v7 starts with a timestamp, so new IDs sort in order, which keeps database indexes efficient. Use v4 if the creation time shouldn’t be visible.' },
    ],
  },
  'chmod-calculator': {
    component: 'chmod-calculator',
    features: [
      { title: 'Both directions', description: 'Tick boxes, type 755, or paste -rwxr-xr-x from ls -l. Every form updates together.' },
      { title: 'Special bits', description: 'setuid, setgid and sticky, shown the way ls shows them (s, S, t, T), with warnings.' },
      { title: 'Ready commands', description: 'chmod in numeric and symbolic form, plus find commands for directories and files.' },
      { title: 'umask', description: 'See the default permissions new files and folders get.' },
    ],
    howTo: [
      { step: 'Tick permissions, pick a preset or paste a mode', detail: '' },
      { step: 'Read the plain-English summary and any warnings', detail: '' },
      { step: 'Enter the path and copy the command', detail: '' },
      { step: 'Check your umask at the bottom', detail: '' },
    ],
    faqs: [
      { question: 'What does chmod 755 mean?', answer: 'The owner can read, write and execute (7 = 4+2+1); the group and everyone else can read and execute (5 = 4+1). It’s typical for scripts and directories.' },
      { question: 'What permissions should an SSH private key have?', answer: '600 (read and write for the owner only), with the ~/.ssh directory at 700. SSH refuses keys that other users can read.' },
      { question: 'What does a capital S mean in ls -l?', answer: 'The setuid or setgid bit is set but execute isn’t, which is usually a mistake. A lower-case s means both are set.' },
    ],
  },
  'port-lookup': {
    component: 'port-lookup',
    features: [
      { title: 'Instant search', description: 'Look up by port number, range (1-1024) or keyword (ldap, database, vpn).' },
      { title: 'Security at a glance', description: 'Each port is marked encrypted, cleartext or optional TLS, with notes on what never to expose.' },
      { title: 'Enterprise focus', description: 'AD, Exchange, SQL, VMware, Hyper-V, Kubernetes, Docker and VPN ports, not just the basics.' },
      { title: 'Port ranges explained', description: 'Shows whether a number is well-known, registered or ephemeral.' },
    ],
    howTo: [
      { step: 'Type a port number, a range or a service name', detail: '' },
      { step: 'Check the protocol and whether it’s encrypted', detail: '' },
      { step: 'Read the notes before opening it on a firewall', detail: '' },
    ],
    faqs: [
      { question: 'Which ports does Active Directory need?', answer: 'DNS 53, Kerberos 88 and 464, NTP 123, RPC 135 plus dynamic 49152–65535, LDAP 389 (and LDAPS 636), SMB 445, and Global Catalog 3268/3269. AD Web Services uses 9389.' },
      { question: 'What is the difference between TCP and UDP?', answer: 'TCP sets up a connection and guarantees delivery and order, so it suits web, email and file transfer. UDP just sends packets with no guarantees, which suits DNS, VoIP, video and VPNs where speed matters more.' },
      { question: 'How do I check whether a port is open?', answer: 'From Windows: Test-NetConnection server -Port 443. From Linux or macOS: nc -vz server 443. To see what is listening locally: ss -tulpn on Linux or netstat -ano on Windows.' },
    ],
  },
  'ipv6-planner': {
    component: 'ipv6-planner',
    features: [
      { title: 'Nibble-aligned', description: 'Site boundaries fall on whole hex digits, so the site number is readable in every address.' },
      { title: 'Sites and VLANs', description: 'Splits a /48 or /56 into per-site prefixes and /64 networks, and tells you if it won’t fit.' },
      { title: 'Address checker', description: 'Compresses and expands any address (RFC 5952) and tells you what type it is.' },
      { title: 'CSV export', description: 'Download the plan for your IPAM or documentation.' },
    ],
    howTo: [
      { step: 'Enter your allocation', detail: 'For example 2001:db8:abcd::/48.' },
      { step: 'Enter the number of sites and VLANs per site', detail: '' },
      { step: 'Review the site prefixes and download the CSV', detail: '' },
    ],
    faqs: [
      { question: 'Why should every LAN be a /64?', answer: 'IPv6 stateless address autoconfiguration (SLAAC) and several other features assume a 64-bit interface ID. Smaller subnets break them, and there’s no shortage of /64s.' },
      { question: 'What does nibble-aligned mean?', answer: 'Making prefix boundaries fall on multiples of 4 bits, so each boundary is a whole hex digit. Site 3 of a /48 split into /52s then reads 2001:db8:abcd:3000::/52, which is much easier to work with.' },
      { question: 'How much IPv6 space should an organisation get?', answer: 'Common practice is a /48 per site or organisation from a provider or RIR, which holds 65,536 /64 networks. Some ISPs give a /56 (256 networks) to small sites.' },
    ],
  },
  'ldap-filter-builder': {
    component: 'ldap-filter-builder',
    features: [
      { title: 'Point and click', description: 'Tick conditions such as disabled, stale, password never expires or nested group membership.' },
      { title: 'Correct by construction', description: 'Bitwise userAccountControl rules, the in-chain rule for nested groups, FILETIME dates and RFC 4515 escaping.' },
      { title: 'Three outputs', description: 'The raw LDAP filter, a Get-ADUser / Get-ADComputer command that exports CSV with readable dates, and ldapsearch.' },
      { title: 'Audit presets', description: 'Stale accounts, Kerberoastable users, old operating systems, empty groups and more.' },
    ],
    howTo: [
      { step: 'Pick a preset or an object type', detail: '' },
      { step: 'Tick the conditions and fill in days, names or group DNs', detail: '' },
      { step: 'Optionally limit to an OU', detail: '' },
      { step: 'Copy the filter or PowerShell', detail: '' },
    ],
    faqs: [
      { question: 'How do I find nested group members with LDAP?', answer: 'Use the LDAP_MATCHING_RULE_IN_CHAIN rule: (memberOf:1.2.840.113556.1.4.1941:=CN=Group,OU=…,DC=…). It walks every level of nesting.' },
      { question: 'How do I find disabled accounts?', answer: 'Test bit 2 of userAccountControl with the bitwise AND rule: (userAccountControl:1.2.840.113556.1.4.803:=2). Put ! in front to find enabled accounts.' },
      { question: 'Why isn’t lastLogonTimestamp exact?', answer: 'It only replicates when it changes by more than about 9–14 days, to reduce replication traffic. It’s right for finding stale accounts, but use lastLogon on each DC or sign-in logs for precise times.' },
    ],
  },
  'systemd-unit-generator': {
    component: 'systemd-generator',
    features: [
      { title: 'Services and timers', description: 'A long-running service, or a oneshot job with a matching timer as a modern cron replacement.' },
      { title: 'Sensible defaults', description: 'Waits for the network, restarts on failure, runs as an unprivileged user.' },
      { title: 'Sandboxing levels', description: 'Basic or strict hardening (ProtectSystem, NoNewPrivileges, PrivateTmp and more), explained.' },
      { title: 'Install commands', description: 'Copy, reload, enable and check, plus how to test the schedule.' },
    ],
    howTo: [
      { step: 'Choose a service or a scheduled job', detail: '' },
      { step: 'Enter the command, user and environment', detail: '' },
      { step: 'Pick restart and sandboxing options, or a schedule', detail: '' },
      { step: 'Download the unit files and run the install commands', detail: '' },
    ],
    faqs: [
      { question: 'Should I use a systemd timer or cron?', answer: 'Timers log to the journal, can catch up on runs missed while the machine was off (Persistent=true), add a random delay, and reuse the service’s sandboxing. Cron is simpler for one-liners.' },
      { question: 'What does Restart=on-failure do?', answer: 'Restarts the service if it exits with an error, crashes or times out, but not if it exits cleanly or you stop it. It’s the right choice for most daemons.' },
      { question: 'How do I check how well a service is sandboxed?', answer: 'Run systemd-analyze security name.service. It scores the exposure and lists every setting you could tighten.' },
    ],
  },
  'raid-calculator': {
    component: 'raid-calculator',
    features: [
      { title: 'Every common layout', description: 'RAID 0, 1, 5, 6, 10, 50 and 60, and ZFS RAID-Z1/2/3 and 3-way mirrors, side by side.' },
      { title: 'TB and TiB', description: 'Usable capacity as sold and as your operating system will show it.' },
      { title: 'Rebuild risk', description: 'The chance of an unrecoverable read error while rebuilding, from your drives’ rated error rate.' },
      { title: 'Speed and tolerance', description: 'How many failures each layout survives, and rough read and write multiples.' },
    ],
    howTo: [
      { step: 'Enter the number and size of drives', detail: '' },
      { step: 'Set the drive error rate from the spec sheet', detail: '' },
      { step: 'Compare usable space, failure tolerance and rebuild risk', detail: '' },
    ],
    faqs: [
      { question: 'Is RAID 5 still safe?', answer: 'With large hard drives, it’s risky: rebuilding means reading every other drive in full, and a single unrecoverable read error during that time can lose the array. RAID 6, RAID 10 or RAID-Z2 are safer choices.' },
      { question: 'Why does my 12 TB drive show as 10.9 TB?', answer: 'Drives are sold in decimal terabytes (10^12 bytes) but most operating systems show binary tebibytes (2^40 bytes). 12 TB is 10.9 TiB.' },
      { question: 'Is RAID a backup?', answer: 'No. RAID keeps you running when a drive fails, but deletion, corruption, ransomware or losing the whole server affect every copy at once. You still need backups.' },
    ],
  },
  'ups-runtime-estimator': {
    component: 'ups-estimator',
    features: [
      { title: 'Load from your kit', description: 'List devices and quantities to get the total load.' },
      { title: 'UPS sizing', description: 'Recommends a standard VA rating with headroom at your power factor.' },
      { title: 'Realistic runtime', description: 'Accounts for inverter losses, usable capacity and faster drain at high load, with new and aged batteries.' },
      { title: 'Overload warnings', description: 'Flags loads above 80% and 100% of the UPS rating.' },
    ],
    howTo: [
      { step: 'List what’s plugged into the UPS', detail: 'Use measured draw where you can.' },
      { step: 'Check the suggested UPS size', detail: '' },
      { step: 'Enter your UPS rating and batteries', detail: '' },
      { step: 'Read the runtime and plan your shutdown timing', detail: '' },
    ],
    faqs: [
      { question: 'What is the difference between VA and watts?', answer: 'VA (volt-amperes) is apparent power; watts is the real power your kit uses. A UPS has both ratings, and the ratio is its power factor (often 0.9). Size on watts, and don’t exceed either.' },
      { question: 'Why does runtime drop so much at high load?', answer: 'Batteries deliver less of their energy when drained quickly (the Peukert effect), and the inverter wastes more. Halving the load usually more than doubles the runtime.' },
      { question: 'How often should UPS batteries be replaced?', answer: 'Sealed lead-acid batteries typically last 3–5 years, less in warm rooms. Lithium-ion batteries in newer units last 8–10 years. Run the UPS self-test regularly.' },
    ],
  },
  'cvss-calculator': {
    component: 'cvss-calculator',
    features: [
      { title: 'Exact v3.1 scores', description: 'Base and temporal scores calculated to the FIRST specification, including its rounding rule.' },
      { title: 'Plain-English metrics', description: 'Every option explained, so the score reflects the vulnerability rather than guesswork.' },
      { title: 'Vector strings', description: 'Paste a vector to load it, or copy the one you build. Shareable links keep the vector.' },
      { title: 'CVSS v4.0 vectors', description: 'Build a v4.0 vector with all base and threat metrics and score it on FIRST’s calculator in one click.' },
    ],
    howTo: [
      { step: 'Choose CVSS v3.1 or v4.0', detail: '' },
      { step: 'Pick a value for each metric, or paste a vector', detail: '' },
      { step: 'Read the score and severity', detail: '' },
      { step: 'Copy the vector into your ticket or report', detail: '' },
    ],
    faqs: [
      { question: 'What do CVSS severity ratings mean?', answer: '0 is None, 0.1–3.9 Low, 4.0–6.9 Medium, 7.0–8.9 High and 9.0–10.0 Critical.' },
      { question: 'What changed in CVSS v4.0?', answer: 'v4.0 drops Scope, adds Attack Requirements, splits user interaction into passive and active, separates impact on the vulnerable system from impact on other systems, and adds supplemental metrics. Scores are calculated from lookup tables rather than a formula.' },
      { question: 'Is a 9.8 always an emergency?', answer: 'Not necessarily. CVSS measures how severe a vulnerability could be, not how likely it is to be exploited in your environment. Combine it with exposure, asset value and exploitation data such as CISA’s Known Exploited Vulnerabilities list or EPSS.' },
    ],
  },
  'backup-retention-calculator': {
    component: 'backup-calculator',
    features: [
      { title: 'GFS or simple retention', description: 'Daily, weekly, monthly and yearly restore points, or just “keep N days”.' },
      { title: 'Storage-aware', description: 'Models block cloning and dedupe (ReFS, XFS, appliances, cloud) as well as separate full copies.' },
      { title: 'Transfer windows', description: 'How long the first full and each daily incremental take over your link.' },
      { title: '3-2-1 ready', description: 'Adds an off-site copy and a year of growth.' },
    ],
    howTo: [
      { step: 'Enter the data size, daily change and reduction ratio', detail: '' },
      { step: 'Choose your retention scheme and how fulls are stored', detail: '' },
      { step: 'Enter the link speed to the target', detail: '' },
      { step: 'Read the storage total and backup windows', detail: '' },
    ],
    faqs: [
      { question: 'What is GFS retention?', answer: 'Grandfather-father-son: keep recent daily backups, plus weekly, monthly and yearly ones for longer. It gives many restore points without keeping every day for years.' },
      { question: 'What is the 3-2-1 backup rule?', answer: 'Keep three copies of your data, on two different types of media, with one copy off-site. Many now add a “1” for an immutable or offline copy and a “0” for zero errors in restore tests.' },
      { question: 'What daily change rate should I use?', answer: 'Measure it from your backup software if you can. As a guide, file servers change 1–3% a day, general VMs 2–5%, and busy databases or mail servers more.' },
    ],
  },
  'config-diff': {
    component: 'config-diff',
    features: [
      { title: 'Line diff', description: 'Side-by-side style highlighting with line numbers and a unified patch you can copy.' },
      { title: 'Noise filters', description: 'Ignore whitespace, case and blank lines, or sort lines first when order doesn’t matter.' },
      { title: 'Structural JSON and YAML', description: 'Compares data rather than text: key order and formatting are ignored and every changed path is listed.' },
      { title: 'Private', description: 'Nothing is uploaded, stored or added to a link.' },
    ],
    howTo: [
      { step: 'Paste the before and after versions', detail: '' },
      { step: 'Choose line or structural comparison', detail: '' },
      { step: 'Turn on the filters you need', detail: '' },
      { step: 'Review the changes or copy the patch', detail: '' },
    ],
    faqs: [
      { question: 'What is a unified diff?', answer: 'The standard patch format used by diff -u and Git: lines starting with - were removed, + were added, and a space means unchanged context. @@ headers give the line numbers.' },
      { question: 'Why use structural comparison for YAML?', answer: 'Two YAML or JSON files can hold identical data with different key order, quoting or indentation. A structural diff compares the data itself, so you only see changes that matter.' },
      { question: 'How do I compare large files?', answer: 'For files with thousands of differences use git diff --no-index a b, diff -u a b, or Compare-Object in PowerShell.' },
    ],
  },
  'egress-cost-estimator': {
    component: 'egress-estimator',
    features: [
      { title: 'AWS and Azure side by side', description: 'Internet egress tiers, cross-zone, inter-region and NAT gateway charges in one table.' },
      { title: 'Real tiers', description: 'Applies the 100 GB free allowance and volume tiers from the providers’ price lists.' },
      { title: 'Your currency', description: '15 currencies at today’s ECB rate.' },
      { title: 'How to cut it', description: 'The design changes that usually make the biggest difference.' },
    ],
    howTo: [
      { step: 'Estimate monthly traffic for each flow', detail: 'Your bill or flow logs will show current volumes.' },
      { step: 'Say whether regions are on different continents', detail: '' },
      { step: 'Compare the monthly and yearly totals', detail: '' },
    ],
    faqs: [
      { question: 'Is data coming into the cloud free?', answer: 'Yes. AWS, Azure and Google Cloud don’t charge for data transfer in from the internet. You pay when data leaves, crosses regions or, on AWS, crosses availability zones.' },
      { question: 'Does AWS charge for traffic between availability zones?', answer: 'Yes, typically $0.01 per GB in each direction, so $0.02 per GB for a round trip. Traffic within one zone over private IPs is free.' },
      { question: 'How can I reduce egress costs?', answer: 'Serve downloads through a CDN, keep chatty services in the same zone, use private or gateway endpoints instead of NAT for cloud services, compress data, and use ExpressRoute or Direct Connect for heavy on-premises traffic.' },
    ],
  },
  'reservation-breakeven': {
    component: 'reservation-breakeven',
    features: [
      { title: 'Break-even usage', description: 'The share of hours you must run an instance for a commitment to beat pay-as-you-go.' },
      { title: '1 vs 3 years', description: 'Compares on-demand, renewed 1-year and 3-year commitments over the same three years.' },
      { title: 'Upfront payback', description: 'How many months until an upfront payment has paid for itself.' },
      { title: 'Any cloud', description: 'Uses your own prices and discounts for AWS, Azure or Google Cloud, in your currency.' },
    ],
    howTo: [
      { step: 'Enter the on-demand price and number of instances', detail: '' },
      { step: 'Enter the 1- and 3-year discounts and upfront share', detail: '' },
      { step: 'Set how many hours you really run them', detail: '' },
      { step: 'Compare costs, break-even usage and payback', detail: '' },
    ],
    faqs: [
      { question: 'What is the break-even point for a reservation?', answer: 'One minus the discount. A 40% discount breaks even if you’d otherwise run the instance more than 60% of the time; below that, pay-as-you-go is cheaper.' },
      { question: 'Reserved instances or savings plans?', answer: 'Savings plans commit to an hourly spend and apply across instance types, sizes and often regions, so they survive right-sizing and migrations. Reserved instances can be slightly cheaper but lock you to more specific choices.' },
      { question: 'Should I commit for 3 years?', answer: 'Only for a steady baseline you’re confident will exist for three years. Many teams cover 60–80% of steady usage with commitments and leave the rest on demand.' },
    ],
  },
  'vm-rightsizing-calculator': {
    component: 'vm-rightsizing',
    features: [
      { title: 'CPU, RAM or storage bound', description: 'Shows how many hosts each resource needs and which one drives the design.' },
      { title: 'Right-sizing', description: 'Shrinks allocations to measured use before sizing, often saving whole hosts.' },
      { title: 'N+x and headroom', description: 'Spare hosts for failures and maintenance, and free capacity for growth.' },
      { title: 'Licensing cores', description: 'Windows Server and VMware core counts with their minimums.' },
    ],
    howTo: [
      { step: 'Enter your VM totals from RVTools, vCenter or Azure Migrate', detail: '' },
      { step: 'Add measured CPU and RAM use to right-size', detail: '' },
      { step: 'Describe the new hosts, ratio, headroom and spares', detail: '' },
      { step: 'Read the host count and licensing cores', detail: '' },
    ],
    faqs: [
      { question: 'What vCPU to physical core ratio should I use?', answer: '4:1 is a common starting point for general server workloads. Use 2:1 or less for busy, latency-sensitive or database VMs, and check CPU ready time in production to tune it.' },
      { question: 'Should I overcommit memory?', answer: 'Avoid it for production: when memory runs short, hypervisors fall back to ballooning, compression and swapping, which hurt performance. It can be acceptable for VDI or test environments.' },
      { question: 'What is N+1?', answer: 'Enough hosts that the cluster can lose one (to failure or maintenance) and still run every VM. Larger or critical clusters often use N+2.' },
    ],
  },
  'cloud-service-selector': {
    component: 'cloud-selector',
    features: [
      { title: 'Five questions', description: 'What you’re running, state, traffic shape, how much you want to manage, and special needs.' },
      { title: 'Ranked with reasons', description: 'The top three compute models with why they fit and what to watch out for, plus options ruled out.' },
      { title: 'All three clouds', description: 'The matching AWS, Azure and Google Cloud services for each recommendation.' },
      { title: 'Shareable', description: 'Your answers are in the link, so you can share the recommendation with the team.' },
    ],
    howTo: [
      { step: 'Answer the questions that apply', detail: 'Results update as you go.' },
      { step: 'Read the best fits, reasons and caveats', detail: '' },
      { step: 'Copy the summary or share the link', detail: '' },
    ],
    faqs: [
      { question: 'Serverless functions or containers?', answer: 'Functions suit short, event-driven pieces of code and cost nothing when idle. Serverless containers (Cloud Run, Azure Container Apps, App Runner) run any container image, handle longer requests and are easier to move between clouds, while still scaling to zero.' },
      { question: 'When is Kubernetes worth it?', answer: 'When you run many services, need fine control over networking and scheduling, or want the same platform across clouds, and have people to run it. For a handful of services, serverless containers or PaaS are usually simpler and cheaper.' },
      { question: 'Should I just lift and shift to VMs?', answer: 'It’s the fastest way to leave a data centre and a fine first step. Plan to modernise the busiest or most expensive workloads afterwards, and use reservations for steady VMs.' },
    ],
  },
  'database-storage-selector': {
    component: 'db-selector',
    features: [
      { title: 'Ten kinds of store', description: 'Relational, distributed SQL, document, key-value, wide-column, time-series, search, graph, warehouse and object storage.' },
      { title: 'Reasons, not just names', description: 'Why each option fits your data, consistency, scale and query patterns, and what to watch for.' },
      { title: 'Engines and cloud services', description: 'Open-source engines plus the managed AWS, Azure and Google Cloud equivalents.' },
      { title: 'Shareable', description: 'Answers are kept in the link for design discussions.' },
    ],
    howTo: [
      { step: 'Describe the data', detail: '' },
      { step: 'Say how much transactions, scale and query flexibility matter', detail: '' },
      { step: 'Compare the ranked options and copy the summary', detail: '' },
    ],
    faqs: [
      { question: 'SQL or NoSQL?', answer: 'Start with a relational database unless you have a clear reason not to. Choose NoSQL for very high scale with simple, known access patterns, for flexible documents, or for global multi-region writes.' },
      { question: 'Can PostgreSQL store JSON?', answer: 'Yes. Its JSONB type stores and indexes JSON documents efficiently, so many apps get document-style flexibility without a separate database.' },
      { question: 'Do I need a data warehouse?', answer: 'If reporting queries slow down your application database, or you need to combine data from several systems, copy it into a warehouse or lakehouse built for analytics.' },
    ],
  },
  'firewall-rule-translator': {
    component: 'firewall-translator',
    features: [
      { title: 'Eight platforms', description: 'iptables, nftables, ufw, Windows Firewall (PowerShell), Cisco ASA, pfSense/pf, Azure NSG and AWS security groups.' },
      { title: 'Port forwards too', description: 'Add a NAT port forward and get DNAT, static PAT or rdr rules to match.' },
      { title: 'Validated input', description: 'Checks IPv4 addresses, CIDR ranges and port lists before generating anything.' },
      { title: 'Platform quirks handled', description: 'For example, AWS security groups can’t deny, so a network ACL entry is generated instead.' },
    ],
    howTo: [
      { step: 'Start from an example or set the action, direction and protocol', detail: '' },
      { step: 'Enter source, destination and ports', detail: '' },
      { step: 'Add a port forward if you need one', detail: '' },
      { step: 'Pick your platform and copy the rule', detail: '' },
    ],
    faqs: [
      { question: 'Are firewall rules processed in order?', answer: 'On most platforms, yes: the first matching rule wins (iptables, ASA, pf with quick, NSGs by priority). Put specific rules above general ones. Windows Firewall is different: block rules take precedence over allow rules.' },
      { question: 'What is the difference between iptables and nftables?', answer: 'nftables is the modern replacement for iptables in the Linux kernel, with one tool for IPv4, IPv6 and bridging, sets and better performance. Most current distributions use nftables underneath, even when you type iptables commands.' },
      { question: 'Why can’t I deny traffic in an AWS security group?', answer: 'Security groups are allow-lists: anything not allowed is denied. To block specific addresses explicitly, use a network ACL on the subnet, or AWS Network Firewall.' },
    ],
  },
  'iam-blueprint-generator': {
    component: 'iam-blueprint',
    features: [
      { title: 'Tailored blueprint', description: 'Recommendations for your mix of employees, partners, customers and workloads.' },
      { title: 'The right protocol per app', description: 'SAML or OIDC for SaaS, OIDC with PKCE for SPAs and mobile, OAuth for APIs, managed identities for workloads, a proxy for legacy apps.' },
      { title: 'Zero Trust controls', description: 'MFA strength, device-based access, risk policies, just-in-time admin and access reviews.' },
      { title: 'Ready to document', description: 'Export the blueprint as Markdown for a design document.' },
    ],
    howTo: [
      { step: 'Pick who signs in and what they sign in to', detail: '' },
      { step: 'Set your identity provider, assurance level, devices and size', detail: '' },
      { step: 'Read the blueprint section by section', detail: '' },
      { step: 'Export it and adapt it to your licences', detail: '' },
    ],
    faqs: [
      { question: 'SAML or OIDC?', answer: 'Use OIDC (built on OAuth 2.0) for new apps, especially mobile and single-page apps and anything calling APIs. Use SAML 2.0 where a SaaS app or older system only supports SAML; both give single sign-on.' },
      { question: 'What is PKCE?', answer: 'Proof Key for Code Exchange: an extension to the OAuth authorization code flow that stops an intercepted code being redeemed by someone else. It’s required for public clients such as SPAs and mobile apps, and recommended for all.' },
      { question: 'Should customers and employees share an identity tenant?', answer: 'No. Customer identity (CIAM) has different needs: self-service sign-up, social logins, branding and huge scale. Keep it in a separate tenant or service so a problem in one can’t affect the other.' },
    ],
  },
  'incident-response-playbooks': {
    component: 'ir-playbooks',
    features: [
      { title: 'Three common incidents', description: 'A compromised Microsoft 365 account, a phishing email, and ransomware.' },
      { title: 'Step by step', description: 'Contain, investigate, recover and learn, with the PowerShell commands where they help.' },
      { title: 'Automatic timeline', description: 'Ticking a step records the time; add your own notes as you go.' },
      { title: 'Private and exportable', description: 'Everything stays in this browser; export the timeline as Markdown for the incident record.' },
    ],
    howTo: [
      { step: 'Pick the playbook that matches the incident', detail: '' },
      { step: 'Work through the steps, ticking each as you finish it', detail: '' },
      { step: 'Add notes for calls, decisions and findings', detail: '' },
      { step: 'Export the timeline and clear the incident when it’s closed', detail: '' },
    ],
    faqs: [
      { question: 'What should I do first if I suspect ransomware?', answer: 'Isolate affected machines from the network without powering them off, protect your backups, and start your incident response plan, including calling your insurer and an incident response firm before paying anything or wiping systems.' },
      { question: 'What do attackers do in a compromised Microsoft 365 mailbox?', answer: 'Commonly they create inbox rules to hide replies or forward mail, register their own MFA method, consent to malicious apps for persistence, and send phishing or fake invoices to the user’s contacts.' },
      { question: 'Do I have to report a breach?', answer: 'Often. Under UK and EU GDPR, a personal data breach that risks people’s rights must be reported to the regulator within 72 hours. NIS2 requires an early warning within 24 hours for significant incidents. Take legal advice.' },
    ],
  },
  'integration-pattern-advisor': {
    component: 'integration-advisor',
    features: [
      { title: 'Eight styles compared', description: 'REST, GraphQL, gRPC, WebSockets/SSE, webhooks, message queues, event streaming and file transfer.' },
      { title: 'Based on how it’s used', description: 'Who calls it, whether they wait, fan-out and replay, volume and how often needs change.' },
      { title: 'Trade-offs included', description: 'Why each style fits and what to watch for.' },
      { title: 'Shareable', description: 'Answers live in the link.' },
    ],
    howTo: [
      { step: 'Answer the five questions', detail: '' },
      { step: 'Read the ranked styles and their trade-offs', detail: '' },
      { step: 'Copy the summary for your design notes', detail: '' },
    ],
    faqs: [
      { question: 'REST or GraphQL?', answer: 'REST is simpler, cache-friendly and universally understood, so it’s best for public APIs. GraphQL suits front ends that need data from many sources in one round trip and change often.' },
      { question: 'Queue or event stream?', answer: 'Use a queue (RabbitMQ, Service Bus, SQS) when each message should be processed once by one consumer. Use a stream (Kafka, Event Hubs, Kinesis) when many consumers need the same events, or you need to replay history.' },
      { question: 'When should I use gRPC?', answer: 'For high-volume, low-latency calls between your own services, especially polyglot ones, where a strongly typed contract and streaming help. It isn’t natively usable from browsers.' },
    ],
  },
  'ioc-extractor': {
    component: 'ioc-extractor',
    features: [
      { title: 'Every common indicator', description: 'URLs, domains, IPv4 and IPv6 addresses, email addresses, MD5, SHA-1, SHA-256 and SHA-512 hashes, CVE IDs and MITRE ATT&CK technique IDs.' },
      { title: 'Defang and refang', description: 'Reads already-defanged text (hxxp, [.], [at]) and outputs safe, non-clickable indicators for tickets and chat.' },
      { title: 'Less noise', description: 'File names like invoice.xlsm aren’t mistaken for domains, times aren’t mistaken for IPv6, and you can ignore your own domains and private IPs.' },
      { title: 'Private', description: 'Runs entirely in your browser. Nothing you paste is sent, stored or put in the URL.' },
    ],
    howTo: [
      { step: 'Paste the email, alert, log or report', detail: '' },
      { step: 'Ignore your own domains and, if you like, private IPs', detail: '' },
      { step: 'Choose a grouped list, CSV or JSON', detail: 'Keep defang on for anything pasted into a ticket or chat.' },
      { step: 'Copy or download the indicators', detail: 'Review them before adding any to a block list.' },
    ],
    faqs: [
      { question: 'What does defanging mean?', answer: 'Changing an indicator so it can’t be clicked or resolved by accident, for example https://evil.com becomes hxxps[://]evil[.]com. It is the convention for sharing malicious URLs and domains in tickets, email and chat.' },
      { question: 'Is this a threat intelligence lookup?', answer: 'No. It finds anything shaped like an indicator in the text. Check the results against your threat intelligence or tools such as VirusTotal before acting on them.' },
      { question: 'Why are some domains missing?', answer: 'Names ending in common file extensions (.exe, .txt, .xlsm, .log) are skipped, as are domains on your ignore list. Domains inside URLs are listed separately if that option is on.' },
    ],
  },
  'mtu-mss-calculator': {
    component: 'mtu-mss-calculator',
    features: [
      { title: 'Every common encapsulation', description: 'PPPoE, MPLS, GRE, IP-in-IP, VXLAN, Geneve, IPsec (GCM and CBC, with NAT traversal), WireGuard and OpenVPN, stacked in any combination.' },
      { title: 'MTU and MSS', description: 'Effective MTU, TCP MSS for IPv4 and IPv6, and the largest ping that gets through without fragmenting.' },
      { title: 'Ready-made commands', description: 'Ping tests for Windows, Linux and macOS, plus Cisco, iptables, nftables, Juniper and Windows MTU and MSS clamping commands.' },
      { title: 'Worst case by design', description: 'IPsec padding varies, so overheads use the worst case to avoid fragmentation and black-holed packets.' },
    ],
    howTo: [
      { step: 'Set the underlying link MTU', detail: '1500 for most links, 9000 for jumbo frames.' },
      { step: 'Tick each layer the traffic passes through', detail: 'Or pick a preset such as a site-to-site VPN.' },
      { step: 'Read the MTU and MSS', detail: '' },
      { step: 'Test with the ping command, then apply the clamp', detail: '' },
    ],
    faqs: [
      { question: 'What is the difference between MTU and MSS?', answer: 'MTU is the largest IP packet a link carries, including headers. MSS is the largest TCP payload, so it is the MTU minus the IP and TCP headers: 40 bytes for IPv4 and 60 for IPv6.' },
      { question: 'Why clamp MSS rather than rely on path MTU discovery?', answer: 'Path MTU discovery needs ICMP “fragmentation needed” messages, which firewalls often block. Clamping the MSS on the tunnel makes both ends send small enough segments from the start.' },
      { question: 'What MSS should I use for an Azure VPN?', answer: 'Microsoft recommends clamping TCP MSS to 1350 on traffic through Azure VPN gateways, which leaves room for IPsec, NAT traversal and PPPoE on most connections.' },
    ],
  },
  'bandwidth-calculator': {
    component: 'bandwidth-calculator',
    features: [
      { title: 'Any two give the third', description: 'Work out transfer time, the link speed you need, or how much data fits in a window.' },
      { title: 'Realistic numbers', description: 'Allows for protocol overhead and how much of the link you can actually use.' },
      { title: 'Bits, bytes, GB and GiB', description: 'Link speeds in Mbit/s or Gbit/s, sizes in decimal or binary units, so the maths matches your bill and your file explorer.' },
      { title: 'Compare links', description: 'See the same transfer on 100 Mbit/s to 100 Gbit/s, and when shipping disks would be faster.' },
    ],
    howTo: [
      { step: 'Choose what to work out', detail: '' },
      { step: 'Enter the size, speed or time window', detail: '' },
      { step: 'Adjust overhead and the usable share of the link', detail: 'Lower the share for busy or long-distance links.' },
    ],
    faqs: [
      { question: 'Why is my copy slower than the link speed?', answer: 'Links are sold in bits per second (1 Gbit/s is 125 MB/s), protocols add 5–10% overhead, other traffic shares the link, and over long distances TCP throughput is limited by latency and window size. Disk speed and file counts matter too.' },
      { question: 'What is the difference between GB and GiB?', answer: 'A GB is 1,000,000,000 bytes and a GiB is 1,073,741,824 bytes. Disk makers and cloud bills use GB and TB; Windows shows GiB and TiB but labels them GB and TB.' },
      { question: 'When should I ship data instead?', answer: 'For one-off migrations that would take more than about a week over the network, an offline device such as Azure Data Box or AWS Snowball is often faster and cheaper.' },
    ],
  },
  'uuid-ulid-tool': {
    component: 'uuid-ulid-tool',
    features: [
      { title: 'v4, v7 and ULID', description: 'Random UUID v4, time-ordered UUID v7 and ULIDs, up to 1,000 at a time.' },
      { title: 'Any format', description: 'Lowercase, uppercase, {braces} for Windows GUIDs, no hyphens, or urn:uuid:.' },
      { title: 'Decode anything', description: 'Shows the version, variant and creation time of UUID v1, v6 and v7 and ULIDs, and spots Microsoft GUIDs, nil and max UUIDs.' },
      { title: 'Secure and local', description: 'Generated with your browser’s secure random number generator. Nothing is sent anywhere.' },
    ],
    howTo: [
      { step: 'Choose UUID v4, v7 or ULID', detail: '' },
      { step: 'Set how many and the format', detail: '' },
      { step: 'Copy or download them', detail: '' },
      { step: 'Paste any ID into the decoder to see what it contains', detail: '' },
    ],
    faqs: [
      { question: 'Is a GUID the same as a UUID?', answer: 'Yes. GUID is Microsoft’s name for a UUID. Windows often shows them in upper case inside braces, such as {0F8FAD5B-D9CB-469F-A165-70867728950E}.' },
      { question: 'Should I use UUID v4 or v7?', answer: 'v7 starts with a timestamp, so new IDs sort after old ones. That keeps database indexes compact and fast. v4 is fully random, which is better when you don’t want to reveal when an ID was created.' },
      { question: 'What is a ULID?', answer: 'A 26-character, time-ordered identifier in Crockford base32. Like UUID v7 it sorts by creation time, and it is shorter and URL-safe.' },
    ],
  },
  'http-reference': {
    component: 'http-reference',
    features: [
      { title: 'Every status code', description: 'All standard codes plus common IIS, Nginx and Cloudflare codes, with common causes and which side to look at.' },
      { title: 'Headers explained', description: 'Routing, auth, caching, CORS, security and diagnostic headers, with examples and gotchas.' },
      { title: 'Explain a response', description: 'Paste curl -I or browser developer tools output and get each status and header explained.' },
      { title: 'Search your way', description: 'By number, by class (5xx) or by words such as “timeout” or “cors”.' },
    ],
    howTo: [
      { step: 'Search for a code or header', detail: 'Or switch to “Explain a response” and paste the headers.' },
      { step: 'Read the common causes', detail: '' },
      { step: 'Check the side it points to', detail: 'Client, server, or the proxy and load balancer in between.' },
    ],
    faqs: [
      { question: 'What is the difference between 502 and 504?', answer: 'Both come from a proxy or load balancer. 502 means the server behind it sent a bad response or none at all (crashed, wrong port, connection reset). 504 means it waited too long for an answer.' },
      { question: 'What is the difference between 401 and 403?', answer: '401 means you aren’t authenticated, or your credentials failed. 403 means the server knows who you are but you aren’t allowed.' },
      { question: 'Why do I see 499 in Nginx logs?', answer: '499 is Nginx’s own code for “client closed the request”: the client or an upstream proxy gave up before the server replied, usually because the backend was slow.' },
    ],
  },
  'kubernetes-yaml-generator': {
    component: 'kubernetes-yaml-generator',
    features: [
      { title: 'Everything an app needs', description: 'Namespace, ConfigMap, Deployment, Service, Ingress with TLS, HorizontalPodAutoscaler and PodDisruptionBudget in one file.' },
      { title: 'Production defaults', description: 'Readiness and liveness probes, resource requests and limits, zero-downtime rolling updates and spreading across nodes.' },
      { title: 'Hardened', description: 'Optional restricted Pod Security Standard: non-root user, read-only root filesystem, no privilege escalation, all capabilities dropped, seccomp.' },
      { title: 'Checked as you type', description: 'Catches invalid names, memory in “m” instead of Mi, limits below requests, an autoscaler without a CPU request and secrets in plain env vars.' },
    ],
    howTo: [
      { step: 'Enter the app name, namespace, image and port', detail: '' },
      { step: 'Set resources and health checks', detail: '' },
      { step: 'Choose how it is exposed and scaled', detail: '' },
      { step: 'Download the YAML and apply it with a server-side dry run first', detail: '' },
    ],
    faqs: [
      { question: 'Should I set CPU limits?', answer: 'Opinions differ. CPU limits can throttle a pod even when the node has spare CPU, so many teams set CPU requests and memory limits but no CPU limit. Memory limits matter more, because one pod can otherwise exhaust a node.' },
      { question: 'Why doesn’t the Deployment have a replicas field?', answer: 'When an autoscaler manages the Deployment, setting replicas as well makes every kubectl apply reset the count. The HorizontalPodAutoscaler’s min and max replicas take over.' },
      { question: 'Where should passwords go?', answer: 'In a Kubernetes Secret, or better an external secrets store such as Azure Key Vault or AWS Secrets Manager via the Secrets Store CSI driver or External Secrets Operator, never in a ConfigMap.' },
    ],
  },
  'docker-compose-builder': {
    component: 'docker-compose-builder',
    features: [
      { title: 'Presets for common stacks', description: 'PostgreSQL, MySQL, Redis, MongoDB, RabbitMQ, Nginx, Adminer and your own app, each with sensible volumes and health checks.' },
      { title: 'Current Compose Specification', description: 'No obsolete version line; depends_on waits for health checks; named volumes and networks are declared for you.' },
      { title: 'Mistakes caught', description: 'Port clashes, databases published to the internet, missing or circular dependencies, unpinned images and plain-text passwords.' },
      { title: '.env included', description: 'Every ${VARIABLE} you use is listed in a ready-to-fill .env file, so secrets stay out of the compose file.' },
    ],
    howTo: [
      { step: 'Add services from the presets', detail: 'Or start blank.' },
      { step: 'Set ports, environment, volumes and dependencies', detail: '' },
      { step: 'Fix anything flagged', detail: '' },
      { step: 'Download docker-compose.yml and .env, then run docker compose up -d', detail: '' },
    ],
    faqs: [
      { question: 'Do I still need “version:” at the top?', answer: 'No. Docker Compose v2 follows the Compose Specification, which ignores the version line and warns that it is obsolete.' },
      { question: 'Should I publish my database port?', answer: 'Usually not. Containers on the same Compose network reach each other by service name without published ports. If you need access from the host, bind to 127.0.0.1 so it isn’t exposed to the network.' },
      { question: 'What is the difference between a named volume and a bind mount?', answer: 'A named volume (pgdata:/var/lib/postgresql/data) is managed by Docker and is the safe choice for databases. A bind mount (./config:/etc/app) maps a folder from the host, which suits config files and source code during development.' },
    ],
  },
  'dns-record-generator': {
    component: 'dns-record-generator',
    features: [
      { title: 'Every common record type', description: 'A, AAAA, CNAME, MX, TXT, SRV, CAA, NS and PTR, with the fields each needs.' },
      { title: 'Presets', description: 'Microsoft 365 mail and DKIM, Intune enrolment, Google Workspace, CAA for Let’s Encrypt and DigiCert, and a “never sends mail” lockdown.' },
      { title: 'Mistakes caught', description: 'CNAMEs at the apex or alongside other records, MX records pointing at IPs, duplicate SPF records, DMARC in the wrong place and names with the domain typed twice.' },
      { title: 'Ready to import', description: 'A BIND zone file most DNS hosts can import, plus Azure CLI and Windows DNS PowerShell, and dig commands to check the result.' },
    ],
    howTo: [
      { step: 'Enter your domain', detail: '' },
      { step: 'Add presets or individual records', detail: 'Names are relative: use @ for the domain and www, not www.contoso.com.' },
      { step: 'Fix anything flagged', detail: '' },
      { step: 'Import the zone file or run the commands, then check with dig', detail: '' },
    ],
    faqs: [
      { question: 'Why can’t I put a CNAME on my root domain?', answer: 'The DNS standard doesn’t allow a CNAME alongside other records, and the zone apex always has SOA and NS records. Use an A record, or your DNS host’s ALIAS, ANAME or alias record (Azure DNS, Route 53 and Cloudflare all offer one).' },
      { question: 'What does a CAA record do?', answer: 'It lists the certificate authorities allowed to issue certificates for your domain. Others must refuse, which makes it harder for someone to get a certificate for your domain fraudulently.' },
      { question: 'What is a null MX record?', answer: 'An MX record with priority 0 pointing to “.” (RFC 7505). It says the domain never receives email, so senders fail immediately instead of retrying for days.' },
    ],
  },
  'windows-event-id-lookup': {
    component: 'windows-event-id-lookup',
    features: [
      { title: 'The events that matter', description: 'Logons, lockouts, account and group changes, Kerberos, services, scheduled tasks, crashes, disks, updates, RDP, PowerShell and Defender.' },
      { title: 'What to look for', description: 'Each event explains what it means and the patterns that suggest an attack or a fault.' },
      { title: 'Codes decoded', description: 'Logon types, 4625 status codes and Kerberos failure codes in plain English.' },
      { title: 'Ready-made queries', description: 'Pick events and get PowerShell, an Event Viewer XML filter, or KQL for Microsoft Sentinel and Log Analytics.' },
    ],
    howTo: [
      { step: 'Search by ID or by what happened', detail: 'e.g. 4625, lockout or “service installed”.' },
      { step: 'Decode any status or logon type codes', detail: '' },
      { step: 'Tick the events you want to query', detail: '' },
      { step: 'Copy the PowerShell, XML filter or KQL', detail: '' },
    ],
    faqs: [
      { question: 'Why can’t I find 4740 on the user’s PC?', answer: 'Account lockouts for domain accounts are logged on domain controllers, specifically the one holding the PDC emulator role. Its Caller Computer Name field shows where the bad passwords came from.' },
      { question: 'Why are some Security events missing?', answer: 'Many are only logged when the matching advanced audit policy is enabled, for example process creation (4688), directory service changes (5136) and object access (4663). Configure them through Group Policy or Intune.' },
      { question: 'What is the difference between 4625 status and sub status?', answer: 'Status is the general reason, often 0xC000006D (bad user name or password). Sub Status is the specific cause, such as 0xC000006A (wrong password) or 0xC0000064 (user doesn’t exist).' },
    ],
  },
  'logrotate-generator': {
    component: 'logrotate-generator',
    features: [
      { title: 'Presets', description: 'Nginx, Apache, an app without a reload signal, Docker json-file logs and a custom syslog file.' },
      { title: 'Every common option', description: 'Daily, weekly, monthly or size-based rotation, retention, compression, date suffixes, create or copytruncate, su and postrotate scripts.' },
      { title: 'Explained, correctly', description: 'Optional comments explain each directive, on their own lines, because logrotate doesn’t allow comments after a directive.' },
      { title: 'Install and test', description: 'Commands to install the file, dry-run it with --debug and force a rotation.' },
    ],
    howTo: [
      { step: 'Pick a preset or enter your log paths', detail: '' },
      { step: 'Choose how often to rotate and how many to keep', detail: '' },
      { step: 'Choose create plus a reload, or copytruncate', detail: '' },
      { step: 'Install it in /etc/logrotate.d and test with --debug', detail: '' },
    ],
    faqs: [
      { question: 'Should I use copytruncate?', answer: 'Only when the application can’t reopen its log file. copytruncate copies the log and then empties it, and anything written in between is lost. If the app supports a reload or signal (like Nginx’s USR1), use create with a postrotate command instead.' },
      { question: 'Why does logrotate say “insecure permissions”?', answer: 'The log folder is writable by a user other than root. Add su with the owning user and group (for example su myapp myapp) so logrotate rotates as that user.' },
      { question: 'When does logrotate run?', answer: 'Once a day on most distributions, from a systemd timer (logrotate.timer) or /etc/cron.daily. Size limits are only checked then, so run it more often if logs grow quickly.' },
    ],
  },
  'linux-acl-builder': {
    component: 'linux-acl-builder',
    features: [
      { title: 'setfacl without the syntax', description: 'Add, change, remove or replace ACL entries for users, groups, the mask and others, recursively if you like.' },
      { title: 'Inheritance done right', description: 'Optionally adds matching default ACLs so new files and folders get the same access, and uses X so files don’t become executable.' },
      { title: 'See the result first', description: 'Previews what getfacl will show, including the recalculated mask and effective rights.' },
      { title: 'Explain getfacl', description: 'Paste getfacl output and each line is explained in plain English.' },
    ],
    howTo: [
      { step: 'Enter the path and choose add, remove or replace', detail: '' },
      { step: 'Add users and groups with their permissions', detail: '' },
      { step: 'Check the getfacl preview', detail: '' },
      { step: 'Copy the commands and run them', detail: '' },
    ],
    faqs: [
      { question: 'What is the ACL mask?', answer: 'The most permission any named user, named group or the owning group can get. If the mask is r-x, a user given rwx effectively only has r-x. setfacl recalculates it automatically unless you set it, and chmod on the group bits changes it.' },
      { question: 'What is a default ACL?', answer: 'An ACL on a folder that new files and subfolders inherit. Without one, files created later only get normal permissions.' },
      { question: 'What is the difference between x and X?', answer: 'x makes everything executable. X only adds execute to folders, and to files that already have execute for someone, which is what you want when applying access recursively.' },
    ],
  },
  'gitignore-generator': {
    component: 'gitignore-generator',
    features: [
      { title: 'Combine any stack', description: 'Languages and frameworks, infrastructure tools, editors and operating systems, merged into one tidy file without duplicates.' },
      { title: 'Secrets protection', description: 'A safety section ignores .env files, keys, certificates and credential files, while keeping .env.example.' },
      { title: '.editorconfig too', description: 'Consistent indentation, line endings and whitespace, with sensible overrides for Go, Python, PowerShell, YAML and Makefiles.' },
      { title: 'Fix what’s already tracked', description: 'Commands to stop tracking files you’ve committed and now want ignored.' },
    ],
    howTo: [
      { step: 'Tick your languages, tools, editors and operating systems', detail: '' },
      { step: 'Add any project-specific rules', detail: '' },
      { step: 'Set your editor preferences', detail: '' },
      { step: 'Download both files into the root of your repository', detail: '' },
    ],
    faqs: [
      { question: 'Why is a file still tracked after I added it to .gitignore?', answer: '.gitignore only applies to files that aren’t tracked yet. Remove it from the index with git rm --cached (your local copy stays), then commit.' },
      { question: 'I committed a secret. Is ignoring it enough?', answer: 'No. It stays in the repository history. Rotate the secret (change the password or key) straight away, then remove it from history if needed.' },
      { question: 'What does .editorconfig do?', answer: 'It tells editors and IDEs which indentation, line endings and character set to use for each file type, so everyone on a project formats files the same way.' },
    ],
  },
  'password-policy-checker': {
    component: 'password-policy-checker',
    features: [
      { title: 'Checked against current guidance', description: 'NIST SP 800-63B-4 (2025), NCSC and Microsoft recommendations on length, complexity, expiry, blocklists, lockout, paste and security questions.' },
      { title: 'Clear verdicts', description: 'Each rule is marked aligned, could be better or conflicts with guidance, with the reason and what to change.' },
      { title: 'Settings to apply', description: 'Active Directory default and fine-grained password policy PowerShell, plus the Entra ID expiry and Password Protection settings.' },
      { title: 'Policy wording', description: 'A plain-English password standard you can paste into your handbook or ISMS.' },
    ],
    howTo: [
      { step: 'Enter your current password rules', detail: 'The sample is a typical older policy.' },
      { step: 'Read the findings', detail: 'Start with anything marked as a conflict.' },
      { step: 'Apply the settings and update your written policy', detail: '' },
    ],
    faqs: [
      { question: 'Does NIST still recommend changing passwords every 90 days?', answer: 'No. NIST SP 800-63B-4 says verifiers shall not require periodic password changes, but shall force a change when there is evidence a password has been compromised. NCSC and Microsoft give the same advice.' },
      { question: 'What minimum length does NIST require?', answer: 'At least 15 characters where the password is the only authentication factor, and at least 8 where it is one factor of multifactor authentication. Systems should accept at least 64 characters.' },
      { question: 'Are complexity rules bad?', answer: 'NIST now says they shall not be imposed. Rules like “one capital, one number, one symbol” lead to predictable passwords such as Summer2026!. Length plus a check against breached and common passwords works better.' },
    ],
  },
  'phishing-triage-checklist': {
    component: 'phishing-triage-checklist',
    features: [
      { title: 'Guided questions', description: 'Sender, content, links, attachments and verification checks, with examples of what to look for.' },
      { title: 'A verdict and its type', description: 'Likely safe, spam, suspicious, phishing or business email compromise, and whether it’s after credentials, money or a malware foothold.' },
      { title: 'Next steps that fit', description: 'Containment first if credentials were entered or a file was opened, then purge, block, submit and warn.' },
      { title: 'Ticket note', description: 'A ready-to-paste note with the indicators, what the user did and a checklist of actions, with the sender defanged.' },
    ],
    howTo: [
      { step: 'Enter the basic details of the reported email', detail: '' },
      { step: 'Answer the questions: Yes, No or Not sure', detail: '' },
      { step: 'Record what the user did', detail: '' },
      { step: 'Follow the next steps and paste the ticket note', detail: '' },
    ],
    faqs: [
      { question: 'What should I do first if someone entered their password?', answer: 'Reset the password, revoke all sessions and review the account’s MFA methods straight away, then check sign-in logs, inbox rules, forwarding and app consents for signs the attacker got in.' },
      { question: 'What is business email compromise?', answer: 'Fraud where an attacker impersonates, or takes over, a trusted person or supplier to get money or data, often by changing bank details on an invoice. There may be no link or attachment at all, which is why it gets past filters.' },
      { question: 'Why are HTML and SVG attachments risky?', answer: 'They open in a browser and can show a convincing fake sign-in page or run script, without needing macros. They are now one of the most common phishing attachment types.' },
    ],
  },
  'storage-iops-calculator': {
    component: 'storage-iops-calculator',
    features: [
      { title: 'IOPS and throughput', description: 'Converts IOPS and block size to MB/s, with workload profiles for databases, file servers, VDI, backup and logs.' },
      { title: 'RAID write penalty', description: 'Back-end IOPS for RAID 0, 1/10, 5 and 6, and the number of disks needed for performance and for capacity.' },
      { title: 'Cloud disks', description: 'The Azure Premium SSD, Premium SSD v2, AWS gp3 and Google Hyperdisk options that meet the same IOPS and throughput.' },
      { title: 'Honest caveats', description: 'Typical per-drive figures, plus a reminder that VM and instance limits apply too.' },
    ],
    howTo: [
      { step: 'Pick a workload profile or enter the block size and read %', detail: '' },
      { step: 'Enter the IOPS you need', detail: '' },
      { step: 'Choose a RAID level, disk type and capacity', detail: '' },
      { step: 'Compare with the cloud disk options', detail: '' },
    ],
    faqs: [
      { question: 'What is the RAID write penalty?', answer: 'The extra disk operations each write causes: 2 for RAID 1 and 10 (two copies), 4 for RAID 5 (read data and parity, write both) and 6 for RAID 6. Writes therefore cost far more than reads on parity RAID.' },
      { question: 'How do IOPS and throughput relate?', answer: 'Throughput is IOPS multiplied by block size. 5,000 IOPS at 8 KB is about 39 MB/s; the same IOPS at 64 KB is about 312 MB/s. Small random I/O is limited by IOPS, large sequential I/O by throughput.' },
      { question: 'How do I measure my real IOPS?', answer: 'On Windows use Performance Monitor (Disk Transfers/sec) or diskspd; on Linux use iostat or fio. Measure at peak times rather than averages.' },
    ],
  },
  'power-cooling-calculator': {
    component: 'power-cooling-calculator',
    features: [
      { title: 'Add up a rack', description: 'List equipment with quantities and watts, or use typical figures for servers, storage, switches and firewalls.' },
      { title: 'Power and heat', description: 'Watts, kVA, BTU/h, cooling kW and tons, allowing for real load, power factor and growth.' },
      { title: 'Current and PDUs', description: 'Amps for single- or three-phase supplies, and how many PDUs you need at the 80% continuous-load limit, with A+B feeds.' },
      { title: 'Saved locally', description: 'Your equipment list stays in your browser for next time.' },
    ],
    howTo: [
      { step: 'Add the equipment in the rack', detail: 'Use measured watts where you have them.' },
      { step: 'Set the load %, power factor and growth', detail: '' },
      { step: 'Choose the supply and PDU rating', detail: '' },
      { step: 'Read the power, cooling and PDU results', detail: '' },
    ],
    faqs: [
      { question: 'How do I convert watts to BTU/h?', answer: 'Multiply by 3.412. Nearly all the electrical power used by IT equipment turns into heat, so a 5 kW rack needs about 17,000 BTU/h (roughly 1.4 tons) of cooling.' },
      { question: 'Why not use the nameplate wattage?', answer: 'Power supply ratings are the maximum the PSU can deliver, not what the server draws. Typical servers draw 40–70% of nameplate, so planning on nameplate wastes power and cooling capacity.' },
      { question: 'What is the 80% rule?', answer: 'Circuits and PDUs shouldn’t carry more than 80% of their rating continuously. With dual A and B feeds, each side must be able to carry the whole load if the other fails, so plan each at 40% or less.' },
    ],
  },
  'capacity-planner': {
    component: 'capacity-planner',
    features: [
      { title: 'Users to requests per second', description: 'From total users, how many are active, what they do and how spiky the peak is.' },
      { title: 'Instances that survive failure', description: 'Instances or pods from CPU time per request, with spare capacity spread evenly across zones, and the load if a zone fails.' },
      { title: 'Concurrency and bandwidth', description: 'Requests in flight (Little’s law) and peak bandwidth, for connection pools and network sizing.' },
      { title: 'Autoscaling settings', description: 'Suggested minimum and maximum for VM scale sets, auto scaling groups and Kubernetes autoscalers.' },
    ],
    howTo: [
      { step: 'Describe the users and how they use the app', detail: '' },
      { step: 'Enter CPU time per request and the instance size', detail: 'From profiling or a quick load test.' },
      { step: 'Choose zones and spares', detail: '' },
      { step: 'Check the zone-failure result and copy the autoscaling settings', detail: '' },
    ],
    faqs: [
      { question: 'How do I find CPU time per request?', answer: 'Run a load test at a steady rate and note CPU use: if one 2-vCPU instance handles 40 requests per second at 50% CPU, each request uses 2 × 1000 ms × 0.5 ÷ 40 = 25 ms of CPU.' },
      { question: 'What is Little’s law?', answer: 'The average number of requests in the system equals the arrival rate multiplied by the average time each spends there. 500 requests per second at 120 ms means about 60 requests in flight, which guides thread and connection pool sizes.' },
      { question: 'Why spread instances evenly across zones?', answer: 'If a zone fails you lose its share of capacity. With equal numbers per zone you can predict exactly what the survivors must carry, and size so they stay below about 90% CPU.' },
    ],
  },
  'raci-matrix-builder': {
    component: 'raci-matrix-builder',
    features: [
      { title: 'Click to fill', description: 'Add roles and tasks, then click cells to cycle through R, A, A/R, C and I.' },
      { title: 'Mistakes caught', description: 'Tasks with no Accountable owner, more than one, nobody Responsible, too many Consulted, bottleneck roles and roles with nothing to do.' },
      { title: 'Templates', description: 'Change and release, major incidents, a cloud landing zone, and joiners, movers and leavers.' },
      { title: 'Export', description: 'Markdown for Confluence, wikis and Teams, or CSV for Excel. Saved in your browser.' },
    ],
    howTo: [
      { step: 'Start from a template or blank', detail: '' },
      { step: 'Add your roles and tasks', detail: 'Use roles rather than named people where you can.' },
      { step: 'Click cells to assign R, A, C or I', detail: '' },
      { step: 'Fix anything flagged, then export', detail: '' },
    ],
    faqs: [
      { question: 'What is the difference between Responsible and Accountable?', answer: 'Responsible people do the work; there can be several. The Accountable person owns the outcome, makes the final decision and signs it off; there should be exactly one per task.' },
      { question: 'What is the difference between Consulted and Informed?', answer: 'Consulted people are asked for their input before or during the work, which is a two-way conversation. Informed people are told the result afterwards.' },
      { question: 'Can the same person be Accountable and Responsible?', answer: 'Yes, often on smaller tasks: mark them A/R. If one role is accountable for most tasks, it is probably a bottleneck.' },
    ],
  },
  'iac-snippet-generator': {
    component: 'iac-snippet-generator',
    features: [
      { title: 'Three outputs', description: 'Terraform for Azure (AzureRM 4.x), Bicep, and Terraform for AWS (provider 6.x), from the same choices.' },
      { title: 'Common building blocks', description: 'Networks and subnets, storage accounts or S3 buckets, key vaults or KMS keys, Log Analytics or CloudWatch, and a Linux VM or EC2 instance.' },
      { title: 'Secure by default', description: 'No public blob or bucket access, TLS 1.2, versioning and soft delete, RBAC key vaults with purge protection, IMDSv2, SSH keys and no public IPs.' },
      { title: 'Names and tags done for you', description: 'CAF-style names that fit each resource’s length rules, unique suffixes for global names, and owner and cost centre tags on everything.' },
    ],
    howTo: [
      { step: 'Pick Terraform for Azure, Bicep or Terraform for AWS', detail: '' },
      { step: 'Enter the workload, environment, region and tags', detail: '' },
      { step: 'Tick the resources you need and set the address space', detail: 'Subnets are carved out with cidrsubnet() or cidrSubnet().' },
      { step: 'Copy or download the code, then plan and review it', detail: 'Run terraform plan or az deployment group what-if before applying.' },
    ],
    faqs: [
      { question: 'Should I use Terraform or Bicep for Azure?', answer: 'Bicep is Azure-only, needs no state file and supports new Azure features on day one. Terraform works across clouds and SaaS providers and has a larger module ecosystem, but you manage state. Teams that are all-in on Azure often pick Bicep; multi-cloud teams pick Terraform.' },
      { question: 'Why does the storage account have shared key access turned off?', answer: 'Account keys give full access to everything in the account and are easy to leak. With shared keys off, apps must use Entra ID and RBAC. Turn it back on only if an app or tool still needs keys or SAS tokens signed with them.' },
      { question: 'Why is the VM not given a public IP?', answer: 'Public SSH and RDP are among the most attacked services on the internet. Reach the VM through Azure Bastion, AWS Session Manager or a VPN instead. The AWS output already sets up the Session Manager role.' },
    ],
  },
  'intune-compliance-baseline': {
    component: 'intune-compliance-baseline',
    features: [
      { title: 'Four platforms', description: 'Windows 10/11, macOS, iOS/iPadOS and Android Enterprise work profile compliance policies.' },
      { title: 'Basic, Standard or Strict', description: 'Encryption and screen lock for BYOD, through Secure Boot, antivirus and minimum OS versions, to TPM and Defender for Endpoint risk scores.' },
      { title: 'Graph-ready output', description: 'JSON bodies with the correct Microsoft Graph types and a PowerShell script that creates the policies and can assign them to a group.' },
      { title: 'Plain-English summary', description: 'A Markdown summary of every setting for your change request or documentation.' },
    ],
    howTo: [
      { step: 'Choose a baseline level and platforms', detail: '' },
      { step: 'Set minimum OS versions and a grace period', detail: 'The grace period gives users time to fix an issue before access is blocked.' },
      { step: 'Run the PowerShell script or import the JSON', detail: 'Then require a compliant device in Conditional Access, starting in report-only mode.' },
    ],
    faqs: [
      { question: 'Does a compliance policy block access on its own?', answer: 'No. A compliance policy marks a device compliant or not. Conditional Access uses that status to allow or block access to Microsoft 365 and other apps.' },
      { question: 'What happens to devices with no compliance policy?', answer: 'By default they are marked compliant. Change “Mark devices with no compliance policy assigned as” to Not compliant in the Intune compliance policy settings, after your policies are assigned.' },
      { question: 'Should Windows compliance require a password?', answer: 'Usually not. Windows Hello for Business and a device configuration profile handle sign-in better, and a password rule in compliance can mark Hello users non-compliant. This tool leaves the Windows password rule out.' },
    ],
  },
  'copilot-readiness-checklist': {
    component: 'copilot-readiness-checklist',
    features: [
      { title: '25 readiness checks', description: 'Licensing and prerequisites, identity and access, oversharing and permissions, data protection, and adoption and governance.' },
      { title: 'Weighted score and verdict', description: 'Blockers count most. See whether you are ready for a pilot, a wider rollout, or neither yet.' },
      { title: 'Prioritised action plan', description: 'Blockers first, then high and medium actions, each with what to change and why it matters for Copilot.' },
      { title: 'Private by design', description: 'Your answers stay in your browser. Export a Markdown report for your project or steering group.' },
    ],
    howTo: [
      { step: 'Answer each question: Yes, Partly, No or Not sure', detail: '' },
      { step: 'Check the score for each area and the verdict', detail: '' },
      { step: 'Work through the action plan and export the report', detail: '' },
    ],
    faqs: [
      { question: 'Can Copilot see data users don’t have access to?', answer: 'No. Microsoft 365 Copilot only uses content the signed-in user can already open. The risk is that many users can open far more than they should, through sites shared with everyone or organisation-wide links, and Copilot makes that content easy to find.' },
      { question: 'What is the biggest Copilot readiness risk?', answer: 'Oversharing in SharePoint and OneDrive. Find and fix sites and files shared with “Everyone” or “Everyone except external users” before rollout, using the SharePoint Advanced Management reports.' },
      { question: 'Do we need sensitivity labels before Copilot?', answer: 'They are not required, but they are strongly recommended. Copilot respects labels and encryption, and DLP for Copilot can stop it using your most sensitive labelled content.' },
    ],
  },
  'm365-governance-generator': {
    component: 'm365-governance-generator',
    features: [
      { title: 'Naming policy builder', description: 'Prefix and suffix with Entra attributes such as [Department], a live example name, the 53-character check and blocked words.' },
      { title: 'Creation, guests and expiry', description: 'Who can create Teams and groups, guest access and ownership, expiry for inactive groups and minimum owners.' },
      { title: 'SharePoint sharing', description: 'External sharing level, default link type and guest access expiry, with safe defaults if you allow links that need no sign-in.' },
      { title: 'Policy and script', description: 'A plain-English governance policy for staff and a PowerShell script (Microsoft Graph and SharePoint Online) that applies the settings.' },
    ],
    howTo: [
      { step: 'Build the naming policy and blocked words list', detail: '' },
      { step: 'Choose who can create groups, guest access and expiry', detail: '' },
      { step: 'Set SharePoint and OneDrive sharing', detail: '' },
      { step: 'Publish the policy and run the script', detail: 'Test with a non-admin account: admins are exempt from the naming policy.' },
    ],
    faqs: [
      { question: 'What licence does the group naming policy need?', answer: 'Microsoft Entra ID P1 for the users who create, edit or are members of Microsoft 365 groups covered by the policy. The same applies to group expiry and restricting group creation.' },
      { question: 'Does restricting group creation stop people creating Teams?', answer: 'Yes. Creating a Team creates a Microsoft 365 group, so only members of the allowed security group (and admins) can create Teams, Planner plans and SharePoint team sites.' },
      { question: 'What happens when a group expires?', answer: 'Owners get renewal emails 30, 15 and 1 days before. Groups with recent activity renew automatically. Expired groups are soft-deleted and can be restored within 30 days.' },
    ],
  },
  'tag-strategy-builder': {
    component: 'tag-strategy-builder',
    features: [
      { title: 'Ready-made tag sets', description: 'Minimum, standard and full presets covering cost centre, owner, environment, application, data classification and more.' },
      { title: 'One standard, every cloud', description: 'Choose a key convention and see the exact key for Azure, AWS and Google Cloud labels, with each cloud’s rules checked.' },
      { title: 'Enforcement as code', description: 'Azure Policy definitions and an initiative (require, inherit from resource group, allowed values), an AWS tag policy and an SCP.' },
      { title: 'Practical advice', description: 'Warnings for too many required tags, missing owner or cost tags, and values Google Cloud will change.' },
    ],
    howTo: [
      { step: 'Start from a preset and edit the tags', detail: 'Add allowed values where you want a fixed list.' },
      { step: 'Choose a key convention, clouds and enforcement', detail: 'Start with Audit and move to Deny once existing resources are fixed.' },
      { step: 'Export the standard and the policies', detail: 'Then activate the tags for cost allocation in each cloud’s billing.' },
    ],
    faqs: [
      { question: 'How many tags should be required?', answer: 'Four to six. Cost centre, owner, environment and application cover cost allocation and accountability. More required tags tend to fill up with junk values.' },
      { question: 'Are cloud tags case-sensitive?', answer: 'Azure tag names are not case-sensitive but values are. AWS keys and values are case-sensitive. Google Cloud labels must be lower-case. Pick one convention and enforce it.' },
      { question: 'Why inherit tags from the resource group?', answer: 'It means people only have to tag the resource group, and every resource in it gets the cost centre and owner automatically, which makes cost reports far more complete.' },
    ],
  },
  'budget-alert-generator': {
    component: 'budget-alert-generator',
    features: [
      { title: 'Azure, AWS and Google Cloud', description: 'Subscription or resource group budgets, AWS account or organisation budgets, and GCP billing account or project budgets.' },
      { title: 'CLI, Terraform or Bicep', description: 'Azure REST via az, AWS CLI and gcloud scripts, Terraform for all three clouds, and Bicep for Azure.' },
      { title: 'Actual and forecast alerts', description: 'Sensible 50%, 80% and 100% actual alerts plus a 100% forecast alert, with the amount each one fires at.' },
      { title: 'Limits checked', description: 'Warns when you exceed the alerts per budget or email subscribers each cloud allows.' },
    ],
    howTo: [
      { step: 'Choose the cloud and output format', detail: '' },
      { step: 'Enter the budget amount, period and start month', detail: '' },
      { step: 'Adjust the thresholds and add alert emails', detail: 'Use a team mailbox so alerts survive staff changes.' },
      { step: 'Run the script or add the code to your repo', detail: '' },
    ],
    faqs: [
      { question: 'Do cloud budgets stop spending when they are reached?', answer: 'No. Budgets send alerts. To stop spend you need automation, such as an Azure action group that runs a runbook or an AWS Budgets action that applies an IAM or SCP policy.' },
      { question: 'What is a forecast alert?', answer: 'It fires when the cloud predicts you will go over the threshold by the end of the period, based on spend so far. It gives the earliest warning of an overspend.' },
      { question: 'Why does the AWS budget use USD?', answer: 'AWS Budgets uses your billing currency, which is USD for most accounts. The amount you enter must be in that currency.' },
    ],
  },
  'data-size-converter': {
    component: 'data-size-converter',
    features: [
      { title: 'Decimal and binary side by side', description: 'See any size in kB, MB, GB, TB and PB alongside KiB, MiB, GiB, TiB and PiB, so you know exactly which one a vendor or tool means.' },
      { title: 'Bits and bytes', description: 'Type 100 Mbps or 1 Gbit and get bytes; a lower-case b always means bits, as in network speeds.' },
      { title: 'Why the drive looks smaller', description: 'Shows what Windows will display for a drive, which explains the “missing” space on a 1 TB disk.' },
      { title: 'Number bases and IPv4', description: 'Convert between decimal, hex, binary and octal up to 128 bits, and between IPv4 addresses and integers, including signed 32-bit values.' },
    ],
    howTo: [
      { step: 'Type a size with its unit, such as 1 TB, 500 GiB or 100 Mbps', detail: '' },
      { step: 'Read the decimal and binary tables', detail: 'Decimal units are powers of 1,000; binary units are powers of 1,024.' },
      { step: 'Enter a number or IPv4 address to convert between bases', detail: 'Prefix hex with 0x, binary with 0b and octal with 0o, or pick the base.' },
    ],
    faqs: [
      { question: 'What is the difference between GB and GiB?', answer: 'A GB (gigabyte) is 1,000,000,000 bytes. A GiB (gibibyte) is 1,073,741,824 bytes (1,024³). Storage vendors and network speeds use decimal units; operating systems and many tools calculate in binary.' },
      { question: 'Why does my 1 TB drive show as 931 GB?', answer: 'The drive holds 10¹² bytes. Windows divides by 1,024 at each step but still labels the result “GB”, so 10¹² bytes shows as about 931 GB. Nothing is missing.' },
      { question: 'Is Mb the same as MB?', answer: 'No. Mb (lower-case b) is megabits and MB is megabytes; there are 8 bits in a byte. A 100 Mbps connection moves at most 12.5 MB per second.' },
    ],
  },
  'dev-test-shutdown-savings': {
    component: 'dev-test-shutdown-savings',
    features: [
      { title: 'Savings in money and hours', description: 'Monthly and annual savings from running non-production VMs only in working hours, with disk costs that keep charging shown separately.' },
      { title: 'Your hours and time zone', description: 'Set start and end times, weekdays or every day, and the time zone the schedule runs in.' },
      { title: 'Ready-made schedules', description: 'Commands for Azure auto-shutdown, AWS EventBridge Scheduler and a Google Cloud instance schedule policy.' },
      { title: 'Shareable estimate', description: 'Copy a link to the exact calculation for a business case or a FinOps ticket.' },
    ],
    howTo: [
      { step: 'Enter the number of non-production VMs and their hourly compute price', detail: 'Use pay-as-you-go prices; reserved capacity doesn’t benefit from shutdowns.' },
      { step: 'Add the monthly disk cost per VM', detail: 'Disks are charged whether the VM runs or not.' },
      { step: 'Set the working hours, days and time zone', detail: '' },
      { step: 'Pick your cloud and copy the schedule commands', detail: '' },
    ],
    faqs: [
      { question: 'How much can scheduling dev/test VMs save?', answer: 'Running 12 hours a day on weekdays means a VM is on for 60 of 168 hours a week, which cuts its compute cost by about 64%. Disks, IPs and licences billed monthly still charge.' },
      { question: 'Does stopping an Azure VM stop billing?', answer: 'Only when it is deallocated. Shutting down from inside the operating system leaves it “Stopped” and still billed for compute. Azure auto-shutdown and Start/Stop VMs deallocate.' },
      { question: 'Should I schedule VMs covered by reserved instances?', answer: 'No. Reservations and savings plans are paid whether the VM runs or not, so schedule pay-as-you-go VMs and keep commitments for always-on workloads.' },
    ],
  },
  'latency-throughput-calculator': {
    component: 'latency-throughput-calculator',
    features: [
      { title: 'RTT from distance', description: 'Estimate round-trip time from the distance between sites, with common routes such as London to New York or Singapore, or enter a measured ping.' },
      { title: 'What limits one TCP stream', description: 'Compares the link speed with the TCP window limit and the packet loss limit, and tells you which one is holding you back.' },
      { title: 'Bandwidth-delay product', description: 'Shows the TCP window needed to fill the link and how many parallel streams you need instead.' },
      { title: 'Transfer times', description: 'How long a migration or backup copy takes with one stream versus at full link speed.' },
    ],
    howTo: [
      { step: 'Pick a route or enter the distance (or your measured RTT)', detail: '' },
      { step: 'Enter the link speed, TCP window and packet loss', detail: 'Use 64 KB to see the effect of no window scaling, or several MB for modern defaults.' },
      { step: 'Read which limit applies and how many streams you need', detail: '' },
    ],
    faqs: [
      { question: 'Why is my file copy slow on a fast WAN link?', answer: 'A single TCP stream can only have one window of data in flight per round trip. Over long distances the window divided by the RTT is often far below the link speed, so use parallel streams or a larger window.' },
      { question: 'What is the bandwidth-delay product?', answer: 'Link speed multiplied by round-trip time: the amount of data that must be in flight to keep the link full. 1 Gbps at 80 ms needs 10 MB in flight.' },
      { question: 'How does packet loss affect throughput?', answer: 'TCP halves its sending rate on loss, so throughput falls roughly with the square root of the loss rate (the Mathis formula). Even 0.1% loss badly hurts long-distance transfers.' },
    ],
  },
  'route-summarisation-calculator': {
    component: 'route-summarisation-calculator',
    features: [
      { title: 'Exact summary', description: 'The smallest set of CIDR blocks that covers exactly your networks, with no extra address space.' },
      { title: 'Single supernet', description: 'One covering network, with how many addresses outside your list it would attract.' },
      { title: 'Clean-up checks', description: 'Fixes host bits, flags invalid lines and lists routes already covered by a larger one.' },
      { title: 'Router-ready output', description: 'As CIDR, Cisco static routes, a prefix list or Linux ip route commands. Your ranges stay in this browser.' },
    ],
    howTo: [
      { step: 'Paste your IPv4 networks, one per line', detail: '' },
      { step: 'Check the exact summary and the single supernet', detail: '' },
      { step: 'Choose an output format and copy the routes', detail: '' },
    ],
    faqs: [
      { question: 'What is route summarisation?', answer: 'Combining several contiguous networks into fewer, larger prefixes so routers carry fewer routes. Four /24s that start on a /22 boundary can be advertised as one /22.' },
      { question: 'Why can’t 10.0.1.0/24 and 10.0.2.0/24 become a /23?', answer: 'A /23 must start on an even third octet. 10.0.1.0 isn’t aligned, so the only /23s nearby are 10.0.0.0/23 and 10.0.2.0/23, each of which includes space that isn’t yours.' },
      { question: 'Is it safe to advertise the single supernet?', answer: 'Only if you own the extra addresses it covers and they aren’t used elsewhere. Otherwise traffic for them will be drawn towards you; use the exact summary instead.' },
    ],
  },
  'dscp-qos-reference': {
    component: 'dscp-qos-reference',
    features: [
      { title: 'Convert any marking', description: 'DSCP number or name, ToS byte, IP precedence and CoS in one place, with binary and hex.' },
      { title: 'Every standard code point', description: 'CS, AF, EF, LE and VOICE-ADMIT with their RFC 4594 service classes and typical uses.' },
      { title: 'Teams QoS', description: 'Microsoft’s recommended ports and markings for Teams audio, video and screen sharing.' },
      { title: 'Marking commands', description: 'Examples for Windows QoS policies, Cisco IOS policy maps and Linux iptables or nftables, plus a tcpdump check.' },
    ],
    howTo: [
      { step: 'Type a value such as 46, EF, AF41 or tos 184', detail: '' },
      { step: 'Read the conversions and the class it belongs to', detail: '' },
      { step: 'Copy the marking example for your platform', detail: '' },
    ],
    faqs: [
      { question: 'What DSCP value should voice use?', answer: 'EF (46) for voice media, with call signalling on CS3 (24). Microsoft recommends EF for Teams audio, AF41 (34) for video and AF21 (18) for screen sharing.' },
      { question: 'How do I convert DSCP to a ToS byte?', answer: 'Multiply by 4 (shift left two bits): DSCP 46 is ToS 184 (0xB8). The last two bits of the ToS byte are used for ECN.' },
      { question: 'Does DSCP work over the internet?', answer: 'Usually not: most providers ignore or reset markings. QoS is effective on your LAN, Wi-Fi and private WAN where every device trusts and queues on the markings.' },
    ],
  },
  'semver-range-tester': {
    component: 'semver-range-tester',
    features: [
      { title: 'Every npm range form', description: 'Caret, tilde, x-ranges, hyphen ranges, comparators and || alternatives, following node-semver’s rules.' },
      { title: 'Plain-English meaning', description: 'Each range expanded to its comparators and explained, such as “at least 1.2.3 and below 2.0.0”.' },
      { title: 'Test a list of versions', description: 'See which versions match and which is the highest, with pre-releases handled the way npm does.' },
      { title: 'Shareable', description: 'Copy a link to a range and version list for a code review or a dependency discussion.' },
    ],
    howTo: [
      { step: 'Enter a range, or pick an example', detail: '' },
      { step: 'Paste the versions you want to test', detail: '' },
      { step: 'Tick “include pre-releases” to see how betas behave', detail: '' },
    ],
    faqs: [
      { question: 'What does ^1.2.3 mean?', answer: 'Any version from 1.2.3 up to, but not including, 2.0.0. The caret allows changes that don’t change the left-most non-zero number.' },
      { question: 'Why does ^0.2.3 not allow 0.3.0?', answer: 'For versions below 1.0.0, the minor number is treated as breaking, so ^0.2.3 means at least 0.2.3 and below 0.3.0.' },
      { question: 'Why doesn’t ^1.2.3 match 1.5.0-beta?', answer: 'Pre-releases only match a range that names a pre-release on the same major.minor.patch, so ranges don’t pull in betas by accident. npm’s --include-prerelease flag changes this.' },
    ],
  },
  'decision-matrix': {
    component: 'decision-matrix',
    features: [
      { title: 'Weighted scoring', description: 'Weight your criteria, score each option from 0 to 5 and get a weighted percentage and ranking.' },
      { title: 'Why it wins', description: 'Names the criteria that contribute most to the winner and flags near ties.' },
      { title: 'Sensitivity check', description: 'Shows whether removing or doubling any single weight would change the winner, so you know how robust the decision is.' },
      { title: 'Export', description: 'Markdown for an ADR, wiki or Confluence page, and CSV for Excel. The matrix is saved in this browser only.' },
    ],
    howTo: [
      { step: 'Name the decision and list your criteria', detail: 'Set the weights before you score, so they reflect what matters.' },
      { step: 'Add the options and score each one from 0 to 5', detail: '' },
      { step: 'Check the ranking, the margin and the sensitivity table', detail: '' },
      { step: 'Export the matrix to Markdown or CSV', detail: '' },
    ],
    faqs: [
      { question: 'How is the weighted score calculated?', answer: 'Each score is multiplied by its criterion’s weight, the results are added up and divided by the maximum possible (the sum of the weights × 5), giving a percentage.' },
      { question: 'What counts as a near tie?', answer: 'Less than 5 percentage points between first and second place. At that point the scores are within the margin of judgement, so decide on the criteria that matter most or gather more evidence.' },
      { question: 'Is my data stored anywhere?', answer: 'Only in your browser’s local storage, so you can come back to it. Nothing is sent to our server, and Clear removes it.' },
    ],
  },
  'tls-config-generator': {
    component: 'tls-config-generator',
    features: [
      { title: 'Three compatibility levels', description: 'Modern (TLS 1.3 only), intermediate (TLS 1.2 and 1.3, recommended) and old, following Mozilla’s Server Side TLS guidelines.' },
      { title: 'Six servers', description: 'Nginx, Apache, HAProxy, Caddy, Traefik and IIS, including the Schannel registry settings and cipher suite order for Windows.' },
      { title: 'HSTS and stapling', description: 'Optional Strict-Transport-Security with preload, and OCSP stapling where your CA still supports it.' },
      { title: 'Test commands', description: 'openssl, nmap and curl commands to confirm the protocols, ciphers and headers after you deploy.' },
    ],
    howTo: [
      { step: 'Choose a compatibility level', detail: 'Intermediate suits almost every public website.' },
      { step: 'Choose your server and enter the domain', detail: '' },
      { step: 'Decide on HSTS and stapling', detail: '' },
      { step: 'Copy the configuration, reload the server and run the tests', detail: '' },
    ],
    faqs: [
      { question: 'Which TLS versions should I enable?', answer: 'TLS 1.2 and TLS 1.3 for most sites. TLS 1.0 and 1.1 are deprecated (RFC 8996) and fail PCI DSS; only keep them on a separate endpoint for clients that can’t be upgraded.' },
      { question: 'Why are there no cipher suites in the modern profile?', answer: 'TLS 1.3 has a short fixed list of secure cipher suites, so there’s nothing to configure. The cipher list only applies to TLS 1.2 and older.' },
      { question: 'Should I turn on HSTS preload?', answer: 'Only when every subdomain serves HTTPS and you’re sure it will stay that way. Removal from browsers’ preload lists can take months.' },
    ],
  },
  'secrets-scanner': {
    component: 'secrets-scanner',
    features: [
      { title: 'Known secret formats', description: 'AWS, Azure storage and Entra client secrets, GitHub, GitLab, Slack, Google, Stripe, SendGrid, npm and AI provider keys, private keys and JWTs.' },
      { title: 'Passwords in config', description: 'Finds passwords in connection strings and URLs, and secrets assigned to variables, while ignoring placeholders such as ${VAR} or changeme.' },
      { title: 'Redacted copy', description: 'A copy with every finding replaced by a labelled marker, safe to paste into a ticket or send to a vendor.' },
      { title: 'Never leaves your browser', description: 'Scanning happens on this page. Nothing is uploaded, stored or put in the URL.' },
    ],
    howTo: [
      { step: 'Paste code, config, a diff or a log, or open a file', detail: '' },
      { step: 'Review the findings, highest severity first', detail: '' },
      { step: 'Rotate anything real, then copy the redacted version if you need to share it', detail: '' },
    ],
    faqs: [
      { question: 'I found a secret in a Git repository. Is deleting it enough?', answer: 'No. It stays in the history and in any clones or forks. Revoke or rotate it first, then remove it from history with git filter-repo or BFG if needed.' },
      { question: 'Does this catch every secret?', answer: 'No scanner can. It finds known key formats and obvious assignments. Use it alongside a pre-commit hook such as gitleaks and push protection in GitHub or GitLab.' },
      { question: 'Is it safe to paste real secrets here?', answer: 'The scan runs entirely in your browser and nothing is sent or stored. Even so, treat any secret you’ve had to search for as exposed and rotate it.' },
    ],
  },
  'packet-capture-filter-builder': {
    component: 'packet-capture-filter-builder',
    features: [
      { title: 'One set of choices, five outputs', description: 'tcpdump, Wireshark capture filters, Wireshark display filters, tshark and Windows pktmon from the same hosts, ports and protocol.' },
      { title: 'Direction and flags', description: 'Source or destination hosts and ports, port ranges, SYN-only for connection attempts and RST-only for refused connections.' },
      { title: 'Plain-English summary', description: 'Explains what the filter will and won’t capture before you run it.' },
      { title: 'Kept private', description: 'Host names and addresses stay in this browser rather than a share link.' },
    ],
    howTo: [
      { step: 'Pick a protocol and enter hosts, ports or a network', detail: '' },
      { step: 'Choose directions and any TCP flags', detail: '' },
      { step: 'Copy the command for your platform and reproduce the problem', detail: '' },
    ],
    faqs: [
      { question: 'What’s the difference between a capture filter and a display filter?', answer: 'A capture filter (BPF, as used by tcpdump) decides what gets recorded. A display filter in Wireshark only hides packets that were already captured, and uses different syntax such as ip.addr == 192.0.2.1.' },
      { question: 'How do I capture on Windows without installing Wireshark?', answer: 'Use pktmon, built into Windows 10 2004 and later and Windows Server 2022. Capture, stop, then convert the .etl file to pcapng with pktmon etl2pcap and open it in Wireshark anywhere.' },
      { question: 'Why exclude port 22?', answer: 'If you’re connected over SSH, your own session generates packets that get captured and printed, which generates more packets. Excluding port 22 stops the capture flooding.' },
    ],
  },
  'vpn-tunnel-builder': {
    component: 'vpn-tunnel-builder',
    features: [
      { title: 'Both ends from one form', description: 'Azure VPN Gateway, AWS Site-to-Site VPN, FortiGate, Palo Alto, Cisco IOS-XE, strongSwan and pfSense, with matching phase 1 and phase 2 settings.' },
      { title: 'Mismatch checks', description: 'Catches settings one end doesn’t support, such as DH groups, fixed lifetimes, PFS rules and overlapping networks, before you configure anything.' },
      { title: 'Security guidance', description: 'Warns about IKEv1, SHA-1, DH group 14 and missing PFS, and recommends stronger options.' },
      { title: 'Pre-shared key generator', description: 'Creates a strong random key in your browser. Your IPs and networks stay on this device.' },
    ],
    howTo: [
      { step: 'Choose the platform at each end and enter public IPs and networks', detail: '' },
      { step: 'Pick the phase 1 and phase 2 settings', detail: 'IKEv2, AES-256-GCM and DH group 20 work almost everywhere.' },
      { step: 'Fix any red checks, then copy each end’s configuration', detail: '' },
      { step: 'Send the agreed settings to the other team and the key separately', detail: '' },
    ],
    faqs: [
      { question: 'Why won’t my site-to-site VPN come up?', answer: 'Usually a mismatch: encryption, integrity, DH group, lifetime, PFS or the traffic selectors (networks) must agree exactly on both ends. Check phase 1 first, then phase 2.' },
      { question: 'What settings should I use?', answer: 'IKEv2 with AES-256-GCM, SHA-384 (PRF), DH group 20 or 19, and PFS with the same group. Lifetimes of 28,800 seconds for phase 1 and 3,600 for phase 2 suit most platforms.' },
      { question: 'Can the networks at each end overlap?', answer: 'No. Routing can’t tell which side an address belongs to. Re-address one side or use NAT on the tunnel.' },
    ],
  },
  'reverse-proxy-generator': {
    component: 'reverse-proxy-generator',
    features: [
      { title: 'Six proxies', description: 'Nginx, Apache, Caddy, Traefik labels for Docker Compose, HAProxy and IIS with URL Rewrite and ARR.' },
      { title: 'The settings people forget', description: 'Forwarded headers, WebSocket upgrades, upload limits, timeouts and HTTP to HTTPS redirects.' },
      { title: 'Security built in', description: 'Optional security headers, HSTS and an IP allow list for admin tools.' },
      { title: 'Install and test commands', description: 'Enable the site, get a certificate, check the syntax and reload.' },
    ],
    howTo: [
      { step: 'Choose your proxy', detail: '' },
      { step: 'Enter the public domain and the backend address', detail: '' },
      { step: 'Set the path, upload limit, timeout and options', detail: '' },
      { step: 'Copy the config and run the install commands', detail: '' },
    ],
    faqs: [
      { question: 'Why does my app think every request comes from 127.0.0.1?', answer: 'The proxy makes the connection. Pass X-Forwarded-For and X-Forwarded-Proto, and configure the app to trust them from the proxy’s address only.' },
      { question: 'Why do uploads fail with 413 Request Entity Too Large?', answer: 'Nginx limits request bodies to 1 MB by default. Raise client_max_body_size (or the equivalent setting in other proxies).' },
      { question: 'Why do WebSockets disconnect behind the proxy?', answer: 'The proxy must pass the Upgrade and Connection headers and use HTTP/1.1, and its read timeout must be longer than the gap between messages.' },
    ],
  },
  'sudoers-builder': {
    component: 'sudoers-builder',
    features: [
      { title: 'Least-privilege rules', description: 'Who, which commands, as which user and on which hosts, with or without a password, written in correct sudoers syntax.' },
      { title: 'Privilege escalation checks', description: 'Warns about editors, pagers, interpreters and tools that can open a root shell, wildcards, relative paths and scripts in writable folders.' },
      { title: 'Plain-English explanations', description: 'Each rule is explained in a comment and on screen.' },
      { title: 'Safe install', description: 'Commands to install the file with the right permissions and check it with visudo before you log out.' },
    ],
    howTo: [
      { step: 'Name the file and add a rule for each user or group', detail: '' },
      { step: 'List the exact commands with full paths', detail: '' },
      { step: 'Fix errors and review the warnings', detail: '' },
      { step: 'Install with the commands shown and test with sudo -l', detail: '' },
    ],
    faqs: [
      { question: 'Why is allowing vim or less through sudo dangerous?', answer: 'Both can run shell commands (:!bash in vim, !bash in less), and the shell runs as root. The same applies to many tools, including find, awk, python, tar and docker.' },
      { question: 'Why is my file in /etc/sudoers.d ignored?', answer: 'sudo skips files whose names contain a dot or end in ~, and the file must be owned by root with mode 0440.' },
      { question: 'Should I use NOPASSWD?', answer: 'For automation that needs it, yes, but only with a short list of fixed commands. For people, asking for their password limits the damage if their session is hijacked.' },
    ],
  },
  'ssh-config-builder': {
    component: 'ssh-config-builder',
    features: [
      { title: 'Readable ~/.ssh/config', description: 'Aliases, users, ports, keys, ProxyJump through bastions and local port forwards, with sensible defaults in the right order.' },
      { title: 'Modern keys', description: 'The ssh-keygen command for Ed25519, Ed25519 on a FIDO2 security key, ECDSA or RSA, and how to install it.' },
      { title: 'Restricted authorized_keys', description: 'Limit a key by source address, force a command, allow only specific forwarding and set an expiry date.' },
      { title: 'Private by design', description: 'Your hosts and users stay in this browser.' },
    ],
    howTo: [
      { step: 'Add your hosts and any jump hosts', detail: '' },
      { step: 'Copy the config into ~/.ssh/config', detail: '' },
      { step: 'Create a key if you need one', detail: '' },
      { step: 'Build a restricted authorized_keys line for automation keys', detail: '' },
    ],
    faqs: [
      { question: 'What is ProxyJump?', answer: 'It connects through a bastion host to reach servers that aren’t directly reachable, without copying your private key to the bastion. ssh web1 then works in one step.' },
      { question: 'Why do I get “Too many authentication failures”?', answer: 'Your agent offers every key it holds and the server gives up. IdentitiesOnly yes makes SSH offer only the key named for that host.' },
      { question: 'Which key type should I use?', answer: 'Ed25519 for almost everything. Use an Ed25519 security key (ed25519-sk) for extra protection, and RSA 4096 only for old systems that don’t support Ed25519.' },
    ],
  },
  'fstab-mount-builder': {
    component: 'fstab-mount-builder',
    features: [
      { title: 'Four mount types', description: 'Local disks by UUID, NFS, SMB/CIFS shares from Windows servers and NAS devices, and Azure Files.' },
      { title: 'Boot-safe options', description: 'nofail, _netdev and systemd automount so a missing share doesn’t stop the server booting.' },
      { title: 'Credentials kept out of fstab', description: 'Creates a root-only credentials file for SMB rather than putting the password in /etc/fstab.' },
      { title: 'Set-up and test commands', description: 'Packages, folders, the fstab entry and findmnt --verify, plus a one-off mount command.' },
    ],
    howTo: [
      { step: 'Choose what you’re mounting', detail: '' },
      { step: 'Enter the source and mount point', detail: '' },
      { step: 'Choose the options and copy the fstab line', detail: '' },
      { step: 'Run the set-up commands and verify before rebooting', detail: '' },
    ],
    faqs: [
      { question: 'Why use a UUID instead of /dev/sdb1?', answer: 'Device names can change between boots when disks are added or detected in a different order. The filesystem UUID never changes.' },
      { question: 'What does nofail do?', answer: 'If the device or share isn’t available at boot, the system carries on instead of dropping into emergency mode. Use it for everything except the root filesystem.' },
      { question: 'How do I mount a Windows share without the password in fstab?', answer: 'Put the username and password in a credentials file owned by root with mode 600, and reference it with credentials= in the fstab options.' },
    ],
  },
  'powershell-bash-translator': {
    component: 'powershell-bash-translator',
    features: [
      { title: 'Side-by-side commands', description: 'Over 80 everyday tasks with the PowerShell and Bash way to do each one.' },
      { title: 'Grouped by job', description: 'Files, text, processes, services, networking, system and scripting.' },
      { title: 'Search both ways', description: 'Search by task, cmdlet or Linux command, such as Get-Content, grep or “listening ports”.' },
      { title: 'Notes on the differences', description: 'Where behaviour differs, such as default case sensitivity, file encodings and objects versus text.' },
    ],
    howTo: [
      { step: 'Search for a task or a command you know', detail: '' },
      { step: 'Filter by category if needed', detail: '' },
      { step: 'Read the equivalent on the other side and any notes', detail: '' },
    ],
    faqs: [
      { question: 'What is the PowerShell equivalent of grep?', answer: 'Select-String. For example, Select-String -Path *.log -Pattern error. It’s case-insensitive by default, unlike grep.' },
      { question: 'What is the PowerShell equivalent of tail -f?', answer: 'Get-Content app.log -Wait -Tail 50.' },
      { question: 'Can I use Bash on Windows or PowerShell on Linux?', answer: 'Yes. WSL runs Linux and Bash on Windows, and PowerShell 7 runs natively on Linux and macOS.' },
    ],
  },
  'nfr-builder': {
    component: 'nfr-builder',
    features: [
      { title: 'Eleven quality attributes', description: 'Availability, performance, scalability, recoverability, security, data, observability, maintainability, accessibility, support and cost.' },
      { title: 'Measurable statements', description: 'Each requirement has a number, how it will be measured and an acceptance test, with IDs such as NFR-AV-01.' },
      { title: 'Vague wording checker', description: 'Paste existing requirements to flag words like fast, scalable and user-friendly that can’t be tested.' },
      { title: 'Export', description: 'Markdown for a design document, or CSV for Excel and Jira import.' },
    ],
    howTo: [
      { step: 'Tick the quality attributes that matter for the system', detail: '' },
      { step: 'Set the targets, such as availability, response times, RPO and RTO', detail: '' },
      { step: 'Review the generated requirements and export them', detail: '' },
    ],
    faqs: [
      { question: 'What is a non-functional requirement?', answer: 'A requirement about how well a system works rather than what it does: availability, performance, security, recoverability, accessibility and so on.' },
      { question: 'What makes an NFR good?', answer: 'It’s measurable and testable: a number, the conditions it applies under, how it’s measured and how you’ll prove it before go-live. “The system must be fast” fails all four.' },
      { question: 'How much downtime does 99.9% allow?', answer: 'About 43 minutes a month, or 8.8 hours a year. 99.99% allows about 4.4 minutes a month.' },
    ],
  },
  'tech-debt-register': {
    component: 'tech-debt-register',
    features: [
      { title: 'Simple scoring', description: 'Score each item for impact, risk and effort from 1 to 5; priority is (impact + risk) ÷ effort.' },
      { title: 'Four categories', description: 'Quick wins, major projects, fill-ins and items to reconsider, each with advice on what to do.' },
      { title: 'Ranked backlog', description: 'A prioritised list you can take to sprint planning or a steering group.' },
      { title: 'Private and exportable', description: 'Saved in this browser only, and exports to Markdown or CSV for Excel and Jira.' },
    ],
    howTo: [
      { step: 'Add each debt item with the system it affects', detail: '' },
      { step: 'Score impact, risk and effort with the owning team', detail: '' },
      { step: 'Work through the ranked list, starting with quick wins', detail: '' },
      { step: 'Export the register for your backlog or report', detail: '' },
    ],
    faqs: [
      { question: 'How should technical debt be prioritised?', answer: 'By the value of fixing it (how much it slows delivery and how much risk it carries) divided by the effort to fix it. Quick wins, high value and low effort, go first.' },
      { question: 'What counts as technical debt?', answer: 'Anything that makes change slower or riskier than it should be: unsupported versions, missing tests, manual deployments, duplicated code, hard-coded secrets and shortcuts taken to hit a deadline.' },
      { question: 'Should we fix every item?', answer: 'No. Low-value, high-effort items are often better accepted and documented, or retired with the system they belong to.' },
    ],
  },
  'architecture-principles': {
    component: 'architecture-principles',
    features: [
      { title: 'Principle library', description: 'Twenty common principles across business, data, application, technology and security, each with a statement, rationale and implications.' },
      { title: 'Edit and add your own', description: 'Reword any principle, reorder the list and write organisation-specific ones.' },
      { title: 'Quality checks', description: 'Warns when a list is too long to remember or a principle has no implications.' },
      { title: 'TOGAF format', description: 'Markdown ready for a wiki, Confluence or a design authority pack.' },
    ],
    howTo: [
      { step: 'Pick principles from the library', detail: '' },
      { step: 'Adapt the wording and implications to your organisation', detail: '' },
      { step: 'Order them and copy the Markdown', detail: '' },
    ],
    faqs: [
      { question: 'What are architecture principles?', answer: 'Short, durable rules that guide technology decisions, such as “reuse before buy before build” or “data has one system of record”. TOGAF describes each with a statement, rationale and implications.' },
      { question: 'How many principles should we have?', answer: 'Usually 8 to 12. More than 15 and people stop remembering or applying them.' },
      { question: 'How do we use them?', answer: 'Reference them in design reviews and decision records: each option should be checked against them, and any exception recorded with a reason.' },
    ],
  },
  'hld-generator': {
    component: 'hld-generator',
    features: [
      { title: 'Every section reviewers expect', description: 'Overview, scope, stakeholders, requirements, solution, integrations, data, security, infrastructure, operations, costs, decisions and risks.' },
      { title: 'Completeness tracking', description: 'Shows which essential sections are still empty, and turns them into TODO prompts in the document.' },
      { title: 'Tables from simple lines', description: 'Write “component – responsibility – technology” and get a table.' },
      { title: 'Markdown output', description: 'Paste into Confluence, SharePoint, a Git repo or Word. Saved in this browser only.' },
    ],
    howTo: [
      { step: 'Fill in the solution name, owner and status', detail: '' },
      { step: 'Work through the sections; leave unknowns blank', detail: '' },
      { step: 'Check the completeness bar and the TODOs', detail: '' },
      { step: 'Download the Markdown and add your diagrams', detail: '' },
    ],
    faqs: [
      { question: 'What is a high-level design?', answer: 'A document describing a solution’s structure, components, integrations, data, security and operations at a level that lets stakeholders and a design authority approve it before detailed design and build.' },
      { question: 'What’s the difference between an HLD and an LLD?', answer: 'The HLD covers what the solution is and how the parts fit together. The low-level design specifies the detail needed to build it: configurations, schemas, interfaces and settings.' },
      { question: 'Is my design stored anywhere?', answer: 'Only in your browser’s local storage. Nothing is sent to our server, and Clear removes it.' },
    ],
  },
  'rack-elevation-planner': {
    component: 'rack-elevation-planner',
    features: [
      { title: 'Elevation view', description: 'Place equipment by U position and see the rack from the front, with gaps and overlaps clear.' },
      { title: 'Power per feed', description: 'Load on A and B feeds in normal running and when one feed fails, against the circuit limit.' },
      { title: 'Weight and heat', description: 'Total weight against the rack rating, heat output in BTU/h and a UPS size in kVA.' },
      { title: 'Practical warnings', description: 'Single-fed devices, top-heavy racks and failover overloads, plus a CSV schedule to export.' },
    ],
    howTo: [
      { step: 'Set the rack height, weight rating and power feeds', detail: '' },
      { step: 'Add each device with its height, position, power and weight', detail: '' },
      { step: 'Fix any overlaps and check the power and weight results', detail: '' },
      { step: 'Export the schedule', detail: '' },
    ],
    faqs: [
      { question: 'How do I convert watts to BTU/h?', answer: 'Multiply by 3.412. A 5 kW rack gives off about 17,000 BTU/h of heat that the cooling must remove.' },
      { question: 'Why check power with one feed failed?', answer: 'Dual-corded equipment splits its load across both feeds. If one fails, the other carries everything; if that exceeds its breaker, the whole rack goes down.' },
      { question: 'Should I plan with PSU ratings?', answer: 'No. A server’s PSU rating is a maximum it rarely reaches. Use measured or vendor-typical power, then add headroom.' },
    ],
  },
  'link-budget-calculator': {
    component: 'link-budget-calculator',
    features: [
      { title: 'Common optics', description: '1G, 10G, 25G, 40G and 100G SR and LR optics, plus 10GBASE-ER, with their reach and loss limits on OM3, OM4, OM5 and OS2.' },
      { title: 'Loss breakdown', description: 'Cable, connector and splice loss added up and compared with what the optic allows.' },
      { title: 'Clear verdict', description: 'Works, marginal or over budget, with what to change.' },
      { title: 'Copper limits', description: 'Cat5e, Cat6, Cat6A and Cat8 speeds and distances.' },
    ],
    howTo: [
      { step: 'Choose the optic and fibre type', detail: '' },
      { step: 'Enter the length, connector pairs and splices', detail: '' },
      { step: 'Check the margin and reach', detail: '' },
    ],
    faqs: [
      { question: 'How far does 10GBASE-SR go?', answer: 'About 300 m on OM3 and 400 m on OM4 multimode fibre. For longer runs use 10GBASE-LR on single-mode fibre (10 km).' },
      { question: 'How much loss does a connector add?', answer: 'Standards allow up to 0.75 dB per mated pair; clean, good-quality connectors are usually 0.3–0.5 dB. Short-reach optics have little budget, so each patch panel matters.' },
      { question: 'Can I use a single-mode optic on multimode fibre?', answer: 'No, apart from special conditioning patch cords for some older LX links. Match the optic to the fibre type.' },
    ],
  },
  'ansible-snippet-generator': {
    component: 'ansible-snippet-generator',
    features: [
      { title: 'Common baseline tasks', description: 'Updates, packages, users and SSH keys, time zone, sysctl, firewall, cron jobs, config templates, services and reboots.' },
      { title: 'Idempotent modules', description: 'Uses the right Ansible modules rather than shell commands, so running it again changes nothing.' },
      { title: 'Debian or RHEL', description: 'apt and ufw for Debian and Ubuntu, dnf and firewalld for RHEL, Rocky and Alma.' },
      { title: 'Safety checks', description: 'Warns if the firewall would block SSH and lock Ansible out.' },
    ],
    howTo: [
      { step: 'Choose the OS family and inventory group', detail: '' },
      { step: 'Fill in packages, users, ports and other tasks', detail: '' },
      { step: 'Copy site.yml and inventory.ini', detail: '' },
      { step: 'Run with --check --diff first, then for real', detail: '' },
    ],
    faqs: [
      { question: 'What does idempotent mean in Ansible?', answer: 'Running the playbook again leaves the system unchanged if it’s already in the desired state. Modules such as apt and user check first; raw shell commands usually don’t.' },
      { question: 'Why do I need ansible-galaxy collection install?', answer: 'Modules such as ufw, timezone, sysctl and authorized_key live in the community.general and ansible.posix collections, which aren’t in ansible-core.' },
      { question: 'How do I test without changing anything?', answer: 'Run ansible-playbook with --check --diff to see what would change.' },
    ],
  },
  'load-balancer-health-check-planner': {
    component: 'load-balancer-health-check-planner',
    features: [
      { title: 'Failover timing', description: 'How long a failed backend keeps receiving traffic, and how long a recovered one takes to come back.' },
      { title: 'Seven platforms', description: 'Azure Load Balancer, Application Gateway, AWS ALB and NLB, HAProxy, Nginx and F5 BIG-IP.' },
      { title: 'Platform limits checked', description: 'Interval, timeout and threshold ranges for each platform, plus flapping and probe-path warnings.' },
      { title: 'Ready-to-run settings', description: 'Azure CLI, AWS CLI, HAProxy, Nginx and tmsh configuration.' },
    ],
    howTo: [
      { step: 'Choose the load balancer and the probe protocol, port and path', detail: '' },
      { step: 'Set the interval, timeout and thresholds', detail: '' },
      { step: 'Check the detection time and warnings', detail: '' },
      { step: 'Copy the configuration', detail: '' },
    ],
    faqs: [
      { question: 'How quickly does a load balancer remove a failed server?', answer: 'Roughly interval × unhealthy threshold, plus the timeout. With a 10-second interval and a threshold of 3, that’s 25–35 seconds.' },
      { question: 'Why not check every second with a threshold of 1?', answer: 'One slow response would remove a healthy server, causing flapping, and frequent probes add load on every backend.' },
      { question: 'What should a health endpoint check?', answer: 'That the instance can serve requests, quickly and without authentication. Don’t fail it for a shared dependency, or every backend goes unhealthy at once.' },
    ],
  },
  'cicd-pipeline-generator': {
    component: 'cicd-pipeline-generator',
    features: [
      { title: 'GitHub Actions and Azure Pipelines', description: 'The same build, from one form, for either platform.' },
      { title: 'Six stacks', description: 'Node.js, .NET, Python, Go, Docker images and Terraform, with install, lint, test and build steps.' },
      { title: 'Secure defaults', description: 'Read-only token, pull requests never deploy, cancel superseded runs, and Dependabot to keep actions current.' },
      { title: 'Staged deployments', description: 'Staging then production through environments, ready for approvals.' },
    ],
    howTo: [
      { step: 'Choose GitHub Actions or Azure Pipelines and your stack', detail: '' },
      { step: 'Set the version, branch and folder', detail: '' },
      { step: 'Pick lint, tests, caching and deployment', detail: '' },
      { step: 'Commit the YAML and replace the deploy placeholders', detail: '' },
    ],
    faqs: [
      { question: 'Where does the workflow file go?', answer: 'GitHub Actions: .github/workflows/ci.yml. Azure Pipelines: azure-pipelines.yml in the repository root, then create a pipeline that points at it.' },
      { question: 'How do I add an approval before production?', answer: 'In GitHub, add required reviewers to the production environment. In Azure DevOps, add an approval check to the production environment.' },
      { question: 'Should I pin actions to a SHA?', answer: 'For the strongest supply-chain protection, yes: pin each action to a full commit SHA and let Dependabot raise updates. Major version tags like @v4 are convenient but can be moved.' },
    ],
  },
  'jq-playground': {
    component: 'jq-playground',
    features: [
      { title: 'Live jq', description: 'Paths, iteration, select, map, group_by, sort_by, unique, keys, to_entries, test, split, join, if/else and object construction.' },
      { title: 'JSONPath too', description: 'Wildcards, slices, deep scan and filters such as $.value[?(@.location == \'ukwest\')].' },
      { title: 'Cloud CLI examples', description: 'Common queries for az, aws and kubectl JSON output, ready to adapt.' },
      { title: 'Command line', description: 'The matching jq command with -r and -c, and nothing leaves your browser.' },
    ],
    howTo: [
      { step: 'Paste JSON or use the sample', detail: '' },
      { step: 'Type a jq filter or JSONPath, or pick an example', detail: '' },
      { step: 'Refine until the result is right, then copy the command', detail: '' },
    ],
    faqs: [
      { question: 'How do I filter an array by a field in jq?', answer: 'Iterate and select: .items[] | select(.status == "Running"). Wrap it in [ ] to get an array back.' },
      { question: 'What does -r do?', answer: 'Prints strings without quotes, which is what you want when feeding the output to another command.' },
      { question: 'Is this the full jq language?', answer: 'It covers the parts people use most. Variables, reduce, paths(f) and string interpolation need the real jq.' },
    ],
  },
  'dockerfile-generator': {
    component: 'dockerfile-generator',
    features: [
      { title: 'Multi-stage Dockerfiles', description: 'Node.js, Python, .NET, Go, Java and static sites, with build tools left out of the final image.' },
      { title: 'Secure by default', description: 'Non-root users, pinned versions, optional distroless or chiseled images and a .dockerignore that keeps secrets out.' },
      { title: 'Fast rebuilds', description: 'Dependencies installed before source is copied, plus BuildKit cache mounts.' },
      { title: 'Linter', description: 'Paste a Dockerfile to catch :latest, root users, secrets in ENV, ADD misuse, shell-form CMD and cache-busting layers.' },
    ],
    howTo: [
      { step: 'Choose your stack, version and port', detail: '' },
      { step: 'Copy the Dockerfile and .dockerignore', detail: '' },
      { step: 'Or switch to “Check my Dockerfile” and paste yours', detail: '' },
    ],
    faqs: [
      { question: 'Why use a multi-stage build?', answer: 'Compilers, SDKs and build caches stay in the build stage. The final image only has what runs, so it’s smaller, faster to pull and has fewer vulnerabilities.' },
      { question: 'Why shouldn’t containers run as root?', answer: 'If the app is compromised, root in the container makes escaping to the host and changing files much easier. Add a user and a USER line.' },
      { question: 'Why use the JSON form of CMD?', answer: 'Shell form runs your app under /bin/sh, which doesn’t pass on SIGTERM, so containers are killed instead of shutting down cleanly.' },
    ],
  },
  'entra-role-finder': {
    component: 'entra-role-finder',
    features: [
      { title: 'Task first', description: 'Search for what the admin needs to do and get the least-privileged Entra or Microsoft 365 role.' },
      { title: 'Alternatives and notes', description: 'Other roles that work, and where a workload’s own RBAC (Intune, Purview, Azure) is narrower.' },
      { title: 'Privileged roles marked', description: 'Shows which roles Microsoft treats as privileged and what each one can do.' },
      { title: 'PIM command', description: 'Graph PowerShell to make someone eligible for the role rather than permanently assigned.' },
    ],
    howTo: [
      { step: 'Describe the task, such as “reset MFA” or “read sign-in logs”', detail: '' },
      { step: 'Read the least-privileged role and alternatives', detail: '' },
      { step: 'Click a role to see its scope and the PIM assignment command', detail: '' },
    ],
    faqs: [
      { question: 'Why not just use Global Administrator?', answer: 'Global Administrator can do everything, so a compromised account or a mistake affects the whole tenant. Microsoft recommends fewer than five Global Administrators.' },
      { question: 'Which role can reset passwords?', answer: 'Password Administrator, Helpdesk Administrator or User Administrator for non-admins. Resetting an admin’s password needs Privileged Authentication Administrator.' },
      { question: 'What is PIM?', answer: 'Privileged Identity Management (Entra ID P2) makes roles eligible rather than permanent: people activate them for a limited time, with MFA, justification and optional approval.' },
    ],
  },
  'graph-permission-finder': {
    component: 'graph-permission-finder',
    features: [
      { title: 'Least-privileged permissions', description: 'For about 50 common Graph calls across users, groups, mail, calendars, files, Teams, identity, devices and security.' },
      { title: 'Delegated or application', description: 'Switch between signed-in-user and app-only permissions, with admin consent shown.' },
      { title: 'PowerShell equivalents', description: 'The Microsoft Graph PowerShell cmdlet for each call, and a Connect-MgGraph line with exactly the scopes needed.' },
      { title: 'Gotchas', description: 'Notes on Sites.Selected, RBAC for Applications, licences and calls apps can’t make.' },
    ],
    howTo: [
      { step: 'Search for a task, endpoint or cmdlet', detail: '' },
      { step: 'Choose delegated or application permissions', detail: '' },
      { step: 'Request only the permissions listed, and copy the connect command', detail: '' },
    ],
    faqs: [
      { question: 'What’s the difference between delegated and application permissions?', answer: 'Delegated permissions act as the signed-in user and can only do what they can. Application permissions let the app act as itself across the whole tenant, so they always need admin consent.' },
      { question: 'How do I limit an app to some SharePoint sites?', answer: 'Grant Sites.Selected, then give the app access to specific sites. Without that step Sites.Selected grants nothing.' },
      { question: 'How do I limit an app to some mailboxes?', answer: 'Use Exchange RBAC for Applications (or the older application access policies) to scope Mail and Calendar application permissions to a group of mailboxes.' },
    ],
  },
  'purview-label-planner': {
    component: 'purview-label-planner',
    features: [
      { title: 'Sensitivity labels', description: 'A taxonomy with sub-labels, tooltips, encryption, footers and watermarks, in priority order.' },
      { title: 'Retention labels', description: 'Retention periods, start points, deletion or disposition review, and record labels.' },
      { title: 'Checks', description: 'Warns about too many top-level labels, missing tooltips, encrypted Public labels, nesting and unclear encryption audiences.' },
      { title: 'Plan and PowerShell', description: 'A Markdown plan for sign-off and Security & Compliance PowerShell to create and publish the labels.' },
    ],
    howTo: [
      { step: 'Start from the sample taxonomy and adapt the labels', detail: '' },
      { step: 'Add retention labels for your record types', detail: '' },
      { step: 'Fix the warnings and export the plan for approval', detail: '' },
      { step: 'Run the PowerShell against a pilot first', detail: '' },
    ],
    faqs: [
      { question: 'How many sensitivity labels should we have?', answer: 'Microsoft recommends no more than five top-level labels, with sub-labels where needed. Fewer, clearer labels get used correctly.' },
      { question: 'What’s the difference between sensitivity and retention labels?', answer: 'Sensitivity labels protect content (encryption, marking, DLP). Retention labels control how long it’s kept and what happens afterwards.' },
      { question: 'What does a record label do?', answer: 'It stops content being edited or deleted until the retention period ends, so you can prove it hasn’t changed.' },
    ],
  },
  'mailbox-type-chooser': {
    component: 'mailbox-type-chooser',
    features: [
      { title: 'Nine quick questions', description: 'How the team uses email, calendars, files, chat and permissions, and who manages membership.' },
      { title: 'All six options compared', description: 'Shared mailbox, Microsoft 365 group, distribution list, mail-enabled security group, dynamic distribution group and Team.' },
      { title: 'Reasons, pros and cons', description: 'Why the recommendation fits, with cost and complexity for every option.' },
      { title: 'Create command', description: 'Exchange Online or Teams PowerShell to create the recommended object.' },
    ],
    howTo: [
      { step: 'Tick what the team needs', detail: '' },
      { step: 'Read the recommendation and compare the alternatives', detail: '' },
      { step: 'Copy the PowerShell to create it', detail: '' },
    ],
    faqs: [
      { question: 'When should I use a shared mailbox?', answer: 'When a team works from one inbox and replies as the shared address, such as support@ or accounts@. Shared mailboxes under 50 GB don’t need a licence.' },
      { question: 'Shared mailbox or Microsoft 365 group?', answer: 'A shared mailbox is best for handling inbound email together. A Microsoft 365 group adds files, a SharePoint site and Planner, and owners can manage membership.' },
      { question: 'When is a distribution list enough?', answer: 'When the address only needs to reach everyone’s own inbox and nobody replies as the group.' },
    ],
  },
  'windows11-readiness': {
    component: 'windows11-readiness',
    features: [
      { title: 'One device or a whole fleet', description: 'Check a single PC, or paste a hardware inventory CSV to check hundreds at once.' },
      { title: 'Every requirement', description: 'Supported Intel, AMD and Qualcomm processors, TPM 2.0, Secure Boot, UEFI, RAM and storage.' },
      { title: 'Clear reasons', description: 'Ready, not supported or needs a check, with what fails and how to fix the fixable ones.' },
      { title: 'Autopilot checklist', description: 'Licensing, enrolment, profiles, ESP and network prerequisites for Windows Autopilot.' },
    ],
    howTo: [
      { step: 'Enter one device’s details, or run the PowerShell to collect them', detail: '' },
      { step: 'For a fleet, paste a CSV export from Intune, ConfigMgr or your asset tool', detail: '' },
      { step: 'Export the results and work through the Autopilot checklist', detail: '' },
    ],
    faqs: [
      { question: 'What are the Windows 11 requirements?', answer: 'A supported 64-bit processor (roughly Intel 8th generation, AMD Ryzen 2000 (Zen+) and newer), TPM 2.0, UEFI with Secure Boot capability, 4 GB RAM and 64 GB storage.' },
      { question: 'My PC has no TPM. Is it really unsupported?', answer: 'Often a firmware TPM (Intel PTT or AMD fTPM) is just switched off. Turn it on in the UEFI settings and check again with tpm.msc.' },
      { question: 'What happens to PCs that can’t upgrade?', answer: 'Windows 10 reached end of support on 14 October 2025. Unsupported PCs need Extended Security Updates, replacing, or a move to Windows 365 or Azure Virtual Desktop.' },
    ],
  },
  'hybrid-benefit-calculator': {
    component: 'hybrid-benefit-calculator',
    features: [
      { title: 'Licences needed', description: 'Windows Server and SQL Server core licences required for your Azure VMs, using the per-VM minimums.' },
      { title: 'Coverage and shortfall', description: 'Compares what you own with Software Assurance against what you need, including Enterprise cores covering SQL Standard at 1:4.' },
      { title: 'Savings', description: 'Monthly and annual savings with your current licences, and the maximum if fully covered.' },
      { title: 'Turn it on', description: 'Azure CLI and Resource Graph queries to find and enable Hybrid Benefit on existing VMs.' },
    ],
    howTo: [
      { step: 'List your Windows and SQL Server VM groups with vCPUs and hours', detail: '' },
      { step: 'Enter the licences you own with Software Assurance', detail: '' },
      { step: 'Check or adjust the licence rates for your region', detail: '' },
      { step: 'Review the shortfall and savings, then enable it on eligible VMs', detail: '' },
    ],
    faqs: [
      { question: 'What is Azure Hybrid Benefit?', answer: 'It lets you use Windows Server and SQL Server licences you already own with Software Assurance (or qualifying subscriptions) in Azure, so you pay only for the base compute.' },
      { question: 'How many licences does a VM need?', answer: 'Windows Server needs at least 8 core licences per VM, then one per vCPU. SQL Server needs at least 4 core licences per VM.' },
      { question: 'Can I use the same licences on-premises and in Azure?', answer: 'Windows Server Datacenter licences can be used in both at once. Standard licences must move, except for a 180-day dual-use period during migration.' },
    ],
  },
  'storage-lifecycle-savings': {
    component: 'storage-lifecycle-savings',
    features: [
      { title: 'Azure Blob and Amazon S3', description: 'Hot, cool, cold and archive tiers with example prices you can change for your region.' },
      { title: 'Savings from your data’s age', description: 'Split your data by age and see where it lands under the policy and what it saves.' },
      { title: 'Retrieval and minimum days', description: 'Includes retrieval charges and warns when tier moves would trigger early-deletion fees.' },
      { title: 'Lifecycle policy JSON', description: 'Ready-to-apply Azure management policy or S3 lifecycle configuration, with the CLI command.' },
    ],
    howTo: [
      { step: 'Choose Azure or AWS and enter how much data you store', detail: '' },
      { step: 'Estimate how old the data is and how much is read back', detail: '' },
      { step: 'Set when data moves tier and when it’s deleted', detail: '' },
      { step: 'Apply the generated policy', detail: '' },
    ],
    faqs: [
      { question: 'When should data move to a cooler tier?', answer: 'When it’s rarely read. Cool and Standard-IA suit data read less than monthly; cold and Glacier Instant Retrieval suit data read a few times a year; archive suits data you almost never read.' },
      { question: 'What is an early-deletion charge?', answer: 'Cooler tiers have minimum storage periods (30, 90 or 180 days). Moving or deleting data sooner charges the remaining days.' },
      { question: 'Why can archived data take hours to read?', answer: 'Azure Archive and S3 Glacier Deep Archive are offline. Data must be rehydrated or restored first, which takes up to 15 hours (Azure) or 12–48 hours (S3).' },
    ],
  },
  'spot-savings-estimator': {
    component: 'spot-savings-estimator',
    features: [
      { title: 'Suitability per workload', description: 'Rates batch, CI, web, container, stateful and database workloads for spot, with the reasons.' },
      { title: 'Savings after interruptions', description: 'Spot discount minus the cost of work lost to evictions, reduced when jobs checkpoint.' },
      { title: 'Only where it fits', description: 'Totals savings for suitable workloads, and shows what you’d risk by including the rest.' },
      { title: 'Set-up commands', description: 'Azure Spot VMs, AKS spot node pools, AWS mixed-instance Auto Scaling groups and GCP Spot VMs.' },
    ],
    howTo: [
      { step: 'List workloads with their type, instances, on-demand price and hours', detail: '' },
      { step: 'Set the spot discount and expected interruptions', detail: '' },
      { step: 'Review suitability and net savings', detail: '' },
      { step: 'Copy the set-up commands for suitable workloads', detail: '' },
    ],
    faqs: [
      { question: 'What are spot instances?', answer: 'Spare cloud capacity sold at a large discount (often 60–90%) that the provider can reclaim with as little as 30 seconds’ notice.' },
      { question: 'Which workloads suit spot?', answer: 'Anything that can be interrupted and retried: batch jobs, CI builds, dev and test, and scale-out stateless tiers mixed with on-demand capacity. Not databases or single-instance production apps.' },
      { question: 'How do I reduce interruptions?', answer: 'Use several instance types and zones, the price-capacity-optimised allocation strategy, and handle the eviction notice to drain work cleanly.' },
    ],
  },
  'unit-economics-calculator': {
    component: 'unit-economics-calculator',
    features: [
      { title: 'Cost per business unit', description: 'Cloud cost per customer, order, transaction or GB, split into fixed and variable parts.' },
      { title: 'Growth projection', description: 'How the unit cost changes as volume grows or shrinks over the coming months.' },
      { title: 'Target and break-even', description: 'The volume needed to hit a target unit cost, or a warning when only cost cuts will get there.' },
      { title: 'Plain-English insights', description: 'Where to focus: fixed platform costs or per-request efficiency. Kept in this browser only.' },
    ],
    howTo: [
      { step: 'Name your business unit and enter this month’s volume', detail: '' },
      { step: 'List cost lines and how much of each is fixed', detail: '' },
      { step: 'Set growth and an optional target', detail: '' },
      { step: 'Read the unit cost, projection and insights', detail: '' },
    ],
    faqs: [
      { question: 'What is cloud unit economics?', answer: 'Cloud cost expressed per unit of business value, such as per customer or per order, so you can tell whether spending is efficient as the business grows.' },
      { question: 'Which unit should I use?', answer: 'One that drives cost and that the business already tracks: active customers for SaaS, orders for e-commerce, transactions for payments, GB for data platforms.' },
      { question: 'Why does unit cost fall as we grow?', answer: 'Fixed costs such as baseline servers, licences and support are shared across more units. Variable costs per unit stay roughly the same unless you improve efficiency.' },
    ],
  },
  'vendor-security-questionnaire': {
    component: 'vendor-security-questionnaire',
    features: [
      { title: 'Risk-based tiers', description: 'Answer five questions about the supplier and get a tier from 1 (low) to 3 (high), with the reasons.' },
      { title: 'Only relevant questions', description: 'Data protection questions only when they hold data, access questions only when they connect, PCI only for card data.' },
      { title: 'Mapped to standards', description: 'Each question references ISO 27001:2022 Annex A and, where relevant, Cyber Essentials.' },
      { title: 'Ready to send', description: 'A Markdown questionnaire or a CSV with answer and rating columns.' },
    ],
    howTo: [
      { step: 'Describe the supplier, the data and access involved and how critical they are', detail: '' },
      { step: 'Check the tier and the selected questions', detail: '' },
      { step: 'Export the questionnaire and send it with a request for certificates', detail: '' },
    ],
    faqs: [
      { question: 'What is a supplier security questionnaire?', answer: 'A set of questions that checks how a supplier protects your data and systems before you contract, often called a security assessment questionnaire or third-party risk assessment.' },
      { question: 'Do I need a questionnaire if they have ISO 27001?', answer: 'Check the certificate’s scope covers the service you’re buying. A current ISO 27001 or SOC 2 report answers most questions, so focus on gaps such as data location and breach notification.' },
      { question: 'How often should suppliers be reassessed?', answer: 'High and medium risk suppliers annually and after major changes; low risk suppliers every two years.' },
    ],
  },
  'dpia-screening': {
    component: 'dpia-screening',
    features: [
      { title: 'Three sets of tests', description: 'UK GDPR Article 35(3), the ICO’s list of high-risk processing and the EDPB’s nine criteria.' },
      { title: 'Clear outcome', description: 'Required, likely or not required, with the reasons that led there.' },
      { title: 'Examples for each test', description: 'Everyday IT examples such as employee monitoring, telematics and AI analysis.' },
      { title: 'A record to keep', description: 'A dated screening record listing every criterion considered and the next steps.' },
    ],
    howTo: [
      { step: 'Name the project and who screened it', detail: '' },
      { step: 'Tick every criterion that applies', detail: '' },
      { step: 'Read the outcome and save the screening record with the project', detail: '' },
    ],
    faqs: [
      { question: 'When is a DPIA required?', answer: 'Under UK GDPR, when processing is likely to result in a high risk to people. It’s mandatory for the three Article 35(3) cases and for the processing on the ICO’s list, and likely when two or more EDPB criteria apply.' },
      { question: 'Does employee monitoring need a DPIA?', answer: 'Usually yes: systematic monitoring of employees, who are considered vulnerable because of the power imbalance, meets two EDPB criteria.' },
      { question: 'What if a DPIA isn’t required?', answer: 'Keep the screening record to show you considered it, and screen again if the purpose, data or technology changes.' },
    ],
  },
  'jml-access-checklist': {
    component: 'jml-access-checklist',
    features: [
      { title: 'Joiner, mover and leaver', description: 'Step-by-step checklists with an owner and timing for each step, sized to the role and systems.' },
      { title: 'Immediate leavers', description: 'A tighter sequence for urgent or hostile departures that cuts access at the right moment.' },
      { title: 'Microsoft 365 done properly', description: 'Mailbox to shared, manager access, OneDrive handover, licence removal and device retirement.' },
      { title: 'PowerShell included', description: 'Microsoft Graph and Exchange Online commands for each stage.' },
    ],
    howTo: [
      { step: 'Choose joiner, mover or leaver', detail: '' },
      { step: 'Enter the user, manager, role type and the systems they use', detail: '' },
      { step: 'Copy the checklist into the ticket', detail: '' },
      { step: 'Review and run the PowerShell', detail: '' },
    ],
    faqs: [
      { question: 'What should happen first when someone leaves?', answer: 'Block sign-in and revoke sessions, then reset the password and remove MFA methods. Disabling the account alone doesn’t end existing sessions straight away.' },
      { question: 'What happens to a leaver’s mailbox?', answer: 'Convert it to a shared mailbox (no licence needed under 50 GB), give the manager access and set an automatic reply, then remove the licence.' },
      { question: 'How do we stop movers keeping old access?', answer: 'Grant access through role-based groups and remove the old groups on the move date, then have the new manager review what’s left.' },
    ],
  },
  'raid-log-generator': {
    component: 'raid-log-generator',
    features: [
      { title: 'Risks, assumptions, issues and dependencies', description: 'One log for all four, numbered R01, A01, I01 and D01, with owners, actions, due dates and status.' },
      { title: '5×5 scoring and heat map', description: 'Likelihood × impact gives low, medium, high or critical, and a heat map shows where your open risks sit.' },
      { title: 'Checks that keep it honest', description: 'Flags items with no owner, high risks with no mitigation, overdue actions and accepted critical risks.' },
      { title: 'Export for the board pack', description: 'Markdown for Confluence, Teams or wikis, and CSV for Excel, sorted highest risk first.' },
    ],
    howTo: [
      { step: 'Load the sample or add your own items', detail: 'Use + Risk, + Assumption, + Issue and + Dependency.' },
      { step: 'Score each risk and give it an owner and an action', detail: 'Issues have already happened, so they score on impact alone.' },
      { step: 'Fix anything the checks flag', detail: '' },
      { step: 'Export it for your project board and review it every meeting', detail: 'Close items rather than deleting them, so the history stays.' },
    ],
    faqs: [
      { question: 'What is a RAID log?', answer: 'A project control document that tracks Risks (things that might happen), Assumptions (things treated as true without proof), Issues (things that have happened) and Dependencies (things you need from others). Some teams use D for Decisions instead.' },
      { question: 'What is the difference between a risk and an issue?', answer: 'A risk might happen in the future; an issue is happening now. When a risk happens it becomes an issue, and you move from mitigation to resolution.' },
      { question: 'How do you score a risk on a 5×5 matrix?', answer: 'Rate likelihood and impact from 1 to 5 and multiply them. On this scale 1–3 is low, 4–6 medium, 8–12 high and 15–25 critical. Agree the descriptions for each level with your sponsor so scores mean the same thing to everyone.' },
    ],
  },
  'migration-wave-planner': {
    component: 'migration-wave-planner',
    features: [
      { title: 'The 7 Rs for every app', description: 'Retire, retain, rehost, relocate, replatform, refactor or repurchase, with a short guide to each and a “help me choose” question set.' },
      { title: 'Move groups from dependencies', description: 'Applications that depend on each other, in either direction, are kept in the same wave so nothing is split across the network.' },
      { title: 'Waves from pilot to critical', description: 'An optional pilot of a simple, low-risk group, then waves packed from least to most critical, with relative effort per wave.' },
      { title: 'Checks and exports', description: 'Flags missing or retired dependencies and apps that move away from systems that stay. Export the plan to Markdown or the inventory to CSV.' },
    ],
    howTo: [
      { step: 'List your applications', detail: 'Or load the sample to see how it works.' },
      { step: 'Choose a strategy, criticality and complexity for each', detail: 'Use “Help me choose” if you are unsure of the strategy.' },
      { step: 'Add dependencies and set how many apps fit in a wave', detail: '' },
      { step: 'Review the waves and checks, then export the plan', detail: '' },
    ],
    faqs: [
      { question: 'What are the 7 Rs of cloud migration?', answer: 'Retire, retain, rehost (lift and shift), relocate (move a VMware estate as is), replatform (lift and reshape onto managed services), refactor (re-architect) and repurchase (replace with SaaS). AWS popularised the list; Microsoft’s Cloud Adoption Framework uses similar terms.' },
      { question: 'Why keep dependent applications in the same wave?', answer: 'If an application moves to the cloud while a system it calls stays on premises, every call crosses the WAN or VPN. That adds latency and new failure points, and is a common reason migrations get rolled back.' },
      { question: 'What should go in the first migration wave?', answer: 'A pilot: a simple, low-criticality application with few dependencies. It proves the landing zone, tooling, runbooks and cut-over process before anything important moves.' },
    ],
  },
  'vm-size-converter': {
    component: 'vm-size-converter',
    features: [
      { title: 'Three clouds side by side', description: 'The closest AWS, Azure and Google Cloud sizes for any vCPU and memory, smallest that fits first.' },
      { title: 'Convert an instance name', description: 'Type m5.xlarge, Standard_D8s_v3 or n2-highmem-4 to see what it is and its equivalents. Older generations are worked out from the naming scheme.' },
      { title: 'Workload and processor', description: 'Filter to general purpose, compute or memory optimised, x86 or Arm, and include burstable sizes if you want them.' },
      { title: 'Shareable', description: 'Copy a link to the comparison for a design review or migration plan.' },
    ],
    howTo: [
      { step: 'Enter vCPU and memory, or an instance name', detail: '' },
      { step: 'Choose the workload type and processor if you know them', detail: 'The GiB-per-vCPU ratio hints at the right family.' },
      { step: 'Compare the closest sizes in each cloud', detail: 'Then check price and regional availability in each provider’s calculator.' },
    ],
    faqs: [
      { question: 'What is the Azure equivalent of an AWS m5.xlarge?', answer: 'An m5.xlarge has 4 vCPU and 16 GiB. The general purpose Azure equivalent is a Standard_D4s_v5 (4 vCPU, 16 GiB), and in Google Cloud an e2-standard-4 or n2-standard-4.' },
      { question: 'Is a vCPU the same in every cloud?', answer: 'No. On Intel and AMD sizes a vCPU is usually one hyper-thread, half a physical core. On Arm sizes such as AWS Graviton, Azure Dpsv5 and Google T2A, a vCPU is a full core, so they often need fewer vCPUs for the same work.' },
      { question: 'Should I size cloud VMs from my current servers?', answer: 'Use current specs as a starting point, but size from measured CPU and memory use. On-premises servers are often oversized, and right-sizing during migration is one of the biggest cost savings.' },
    ],
  },
  'idle-resource-finder': {
    component: 'idle-resource-finder',
    features: [
      { title: 'Azure, AWS and Google Cloud', description: 'Azure CLI and Az PowerShell, AWS CLI and AWS Tools for PowerShell, and gcloud for Bash or PowerShell.' },
      { title: 'The usual suspects', description: 'Unattached disks, unused public IPs, stopped VMs, old snapshots and images, orphaned network interfaces, empty resource groups and App Service plans with no apps.' },
      { title: 'Read-only and safe', description: 'The scripts only list resources, so they run with reader permissions and change nothing.' },
      { title: 'Every AWS region', description: 'Optionally loops through all enabled regions, where forgotten resources often hide.' },
    ],
    howTo: [
      { step: 'Choose your cloud and shell', detail: '' },
      { step: 'Tick what to look for and how old a snapshot must be', detail: '' },
      { step: 'Run the script in Cloud Shell or your terminal', detail: 'Run it per subscription, account or project.' },
      { step: 'Check each result with its owner before deleting anything', detail: '' },
    ],
    faqs: [
      { question: 'Do stopped VMs cost money?', answer: 'Their disks and reserved IP addresses still cost money. In Azure, a VM that is “Stopped” rather than “Stopped (deallocated)” is also still billed for compute, so deallocate it from the portal or with az vm deallocate.' },
      { question: 'Are unattached disks billed?', answer: 'Yes. Azure managed disks, AWS EBS volumes and Google persistent disks are billed for their provisioned size whether or not a VM uses them, and they are often left behind when a VM is deleted.' },
      { question: 'Do public IP addresses cost money when unused?', answer: 'Yes. AWS charges for every public IPv4 address, Azure charges for Standard public IPs whether or not they are associated, and Google charges for reserved static addresses that are not in use.' },
    ],
  },
  'k8s-cost-estimator': {
    component: 'k8s-cost-estimator',
    features: [
      { title: 'Cost per namespace', description: 'Splits node and control plane cost by each namespace’s CPU and memory requests, with a per-core and per-GiB rate.' },
      { title: 'Shared services handled fairly', description: 'kube-system, monitoring and ingress costs can be charged to the namespaces that use the platform.' },
      { title: 'Idle capacity made visible', description: 'Show unrequested capacity as its own line, or spread it across namespaces for full recovery.' },
      { title: 'Paste from your cluster', description: 'A kubectl and jq command sums requests per namespace; paste the output in. Export the result to CSV.' },
    ],
    howTo: [
      { step: 'Enter your node pools and their price per node per hour', detail: 'Include reservations or savings plans in the price.' },
      { step: 'Add namespaces, or paste the output of the kubectl command', detail: '' },
      { step: 'Choose how to treat shared services and idle capacity', detail: '' },
      { step: 'Review the split and export it for showback or chargeback', detail: '' },
    ],
    faqs: [
      { question: 'Should Kubernetes costs be split by requests or usage?', answer: 'Requests are the usual basis, because the scheduler reserves requested CPU and memory on a node whether it is used or not. Usage-based splits reward teams that over-request. Many tools charge the higher of the two.' },
      { question: 'What is idle capacity in a Kubernetes cluster?', answer: 'Node CPU and memory that no pod has requested. You pay for it anyway. Showing it separately highlights over-provisioned node pools; spreading it recovers the full bill.' },
      { question: 'How do you split cost between CPU and memory?', answer: 'Cloud providers price VMs as a bundle, so you choose a ratio. Around 60–70% CPU and 30–40% memory matches the per-vCPU and per-GiB prices of most general purpose instances.' },
    ],
  },
  'saas-spend-tracker': {
    component: 'saas-spend-tracker',
    features: [
      { title: 'Spend at a glance', description: 'Annual cost of every subscription, and how much goes on seats nobody uses.' },
      { title: 'Renewals and notice deadlines', description: 'Everything renewing in the next 120 days, with the date you must give notice by, so you can cut seats or cancel in time.' },
      { title: 'Overlapping tools', description: 'Spots categories with more than one tool, such as two project management or collaboration apps.' },
      { title: 'Private', description: 'Your subscriptions stay in your browser. Export to CSV for finance.' },
    ],
    howTo: [
      { step: 'Add your subscriptions', detail: 'Seats paid for, seats used, price per seat and how it is billed.' },
      { step: 'Add renewal dates and notice periods', detail: 'They are in the contract or the billing page.' },
      { step: 'Work through renewals, unused seats and overlaps', detail: '' },
      { step: 'Export the list for finance', detail: '' },
    ],
    faqs: [
      { question: 'How do I find unused SaaS licences?', answer: 'Compare seats paid for with active users in each tool’s admin console, usually over the last 30 or 90 days. Microsoft 365, Google Workspace, Slack and Zoom all report this. Single sign-on logs help for tools without good reporting.' },
      { question: 'Why do SaaS notice periods matter?', answer: 'Many annual contracts renew automatically unless you give notice 30–90 days before the renewal date. Miss it and you are committed to another year at the same seat count.' },
      { question: 'What is SaaS sprawl?', answer: 'When teams buy their own tools, an organisation ends up paying for several apps that do the same job, often with unused seats in each. Consolidating overlapping tools is usually the quickest saving.' },
    ],
  },
  'security-policy-generator': {
    component: 'security-policy-generator',
    features: [
      { title: '16 policies from one set of answers', description: 'Information security, acceptable use, passwords and MFA, access control, data classification, devices and BYOD, remote working, patching, malware, network, backup, incidents, logging, suppliers, clear desk and training.' },
      { title: 'Mapped to ISO 27001 and Cyber Essentials', description: 'Every clause references its ISO/IEC 27001:2022 Annex A controls and the Cyber Essentials control it supports, with a coverage report and a CSV mapping.' },
      { title: 'Checks your settings', description: 'Flags anything that would fail Cyber Essentials (MFA, password length, lockout, 14-day patching, admin accounts, PINs) and weak spots such as SMS codes, forced password expiry or no immutable backup.' },
      { title: 'Edit clause by clause', description: 'Turn individual clauses off, add your own requirements, and export one policy or the whole pack as Markdown with version, owner and review dates.' },
    ],
    howTo: [
      { step: 'Enter your organisation details', detail: 'Owner, approver, contact and review cycle go into every policy.' },
      { step: 'Answer the sign-in, device, operations and data questions', detail: 'The clauses are written from your answers.' },
      { step: 'Fix anything the checks flag', detail: 'Red items would fail Cyber Essentials.' },
      { step: 'Review each policy, untick clauses that don’t apply and export', detail: 'Paste into Word or your policy system, or keep the Markdown in Git.' },
    ],
    faqs: [
      { question: 'What policies does a small business need for Cyber Essentials?', answer: 'Cyber Essentials checks technical controls rather than documents, but you need to describe and follow them: firewalls, secure configuration, security updates, user access control and malware protection. An acceptable use policy, a password and MFA policy, a device policy and a patching policy cover most of it.' },
      { question: 'Do these policies make us ISO 27001 compliant?', answer: 'No. They cover the policy side of many Annex A controls, which is a good start for the statement of applicability, but ISO 27001 also needs risk assessment, an ISMS, evidence that controls operate, internal audits and management review.' },
      { question: 'Should passwords expire every 90 days?', answer: 'No. NCSC and NIST SP 800-63B advise against forced expiry because it leads to predictable passwords. Use long passwords, block common ones, add MFA, and change passwords only when they may have been compromised.' },
    ],
  },
  'gpo-intune-mapper': {
    component: 'gpo-intune-mapper',
    features: [
      { title: 'Paste a GPO report', description: 'Reads Get-GPOReport XML for one GPO or the whole domain: Administrative Templates, security options, account policies, user rights, audit settings, firewall and Group Policy Preferences.' },
      { title: 'Where each setting goes in Intune', description: 'Settings catalog, Endpoint security policy, another profile type, a script or remediation, or a cloud replacement, with the Policy CSP path where one exists.' },
      { title: 'Migration advice, not just mapping', description: 'Notes on behaviour changes (lockout triggers BitLocker recovery), settings to drop (WSUS, Internet Explorer, roaming profiles) and conflicts between GPOs.' },
      { title: 'Searchable reference', description: 'Browse more than 150 common settings by area, name, registry value or Se* right. Export the report as Markdown or CSV.' },
    ],
    howTo: [
      { step: 'Export your GPOs with Get-GPOReport -ReportType Xml', detail: 'One GPO, or -All for the domain.' },
      { step: 'Paste the XML or open the file', detail: 'It stays in the page; nothing is uploaded.' },
      { step: 'Work through the settings by approach', detail: 'Start with Settings catalog and Endpoint security, then scripts and replacements.' },
      { step: 'Resolve conflicts and export the migration report', detail: '' },
    ],
    faqs: [
      { question: 'Can Intune use Group Policy settings?', answer: 'Not directly. Intune uses configuration service providers (CSPs). Most security settings and Administrative Templates have a Settings catalog equivalent with the same name, and Intune can ingest third-party ADMX files.' },
      { question: 'What happens to Group Policy Preferences like drive maps and printers?', answer: 'They have no Intune policy equivalent. Move file shares to SharePoint or Teams where you can, use Universal Print for printers, and use platform scripts or Remediations for anything that remains.' },
      { question: 'Should I copy every GPO setting into Intune?', answer: 'No. Many settings exist for on-premises features that cloud-managed devices don’t use, and Windows defaults are much more secure than they were. Start from the Intune security baselines and add only the settings you still need.' },
    ],
  },
  'teams-policy-comparer': {
    component: 'teams-policy-comparer',
    features: [
      { title: 'Side-by-side comparison', description: 'Paste the output of Get-CsTeamsMeetingPolicy, Get-CsTeamsMessagingPolicy or Get-CsTeamsCallingPolicy and see every policy in a column, with differences highlighted.' },
      { title: 'Every setting explained', description: 'Plain-English descriptions of over 100 meeting, messaging and calling settings, and what each value means.' },
      { title: 'Security and privacy checks', description: 'Flags lobby bypass for everyone, anonymous meeting starts, external screen control, recordings that never expire and unrestricted GIFs.' },
      { title: 'PowerShell to fix it', description: 'Make one policy match another, or copy a policy to a new one, with a readable splatted script.' },
    ],
    howTo: [
      { step: 'Run Get-CsTeamsMeetingPolicy | Format-List', detail: 'Or the messaging or calling equivalents, or ConvertTo-Json.' },
      { step: 'Paste the output', detail: 'The policy type is detected automatically.' },
      { step: 'Review the differences and findings', detail: '' },
      { step: 'Generate a script to align or copy policies', detail: 'Review it, then run it in the MicrosoftTeams module.' },
    ],
    faqs: [
      { question: 'What is the most important Teams meeting policy setting for security?', answer: 'Who can bypass the lobby (AutoAdmittedUsers). If it’s set to Everyone, anyone with the link joins straight in. People in the organisation, excluding guests, is a good default.' },
      { question: 'Why are my Teams policy changes not working?', answer: 'Policy changes can take several hours to reach users, and users only get the policy assigned to them directly, through a group (by rank) or the Global default. Check the effective policy with Get-CsOnlineUser.' },
      { question: 'Do Teams policies apply to guests?', answer: 'Meeting policies of the organiser control the meeting, so guests are affected by your organisers’ settings. Guests’ own messaging and calling abilities are set in the tenant’s guest access settings.' },
    ],
  },
  'sharepoint-permission-planner': {
    component: 'sharepoint-permission-planner',
    features: [
      { title: 'Plan sites, libraries and folders', description: 'Team sites, communication sites and team sites without a group, with owners, members, visitors and unique permissions where you really need them.' },
      { title: 'See who can reach what', description: 'An effective-access matrix shows every person and group against every location, with inherited and unique permissions marked.' },
      { title: 'Oversharing checks', description: 'Flags Everyone except external users on sensitive content, guests on highly confidential sites, sharing beyond the site’s classification, direct user grants, folder-level and nested permissions, and single-owner sites.' },
      { title: 'PnP PowerShell', description: 'Creates the sites, sets sharing, adds people and applies library and folder permissions. Also exports the plan and a permission matrix.' },
    ],
    howTo: [
      { step: 'Start from a template or a blank site', detail: 'Department, project with a partner, intranet or HR confidential.' },
      { step: 'Set the type, classification, sharing and site groups', detail: '' },
      { step: 'Add libraries and folders, and give unique permissions only where needed', detail: 'The matrix shows the effect straight away.' },
      { step: 'Fix the findings and export the PnP script', detail: 'Test it on a non-production site first.' },
    ],
    faqs: [
      { question: 'Should I break permission inheritance in SharePoint?', answer: 'As little as possible. Each break makes access harder to see and review. Give access at site level through the Owners, Members and Visitors groups, and create a separate site for content that needs different access, rather than breaking inheritance on folders.' },
      { question: 'What is Everyone except external users?', answer: 'A built-in claim that includes every internal account in your tenant. Granting it access makes content available to the whole organisation, including through search and Microsoft 365 Copilot, so use it only for content meant for everyone.' },
      { question: 'What is the difference between Edit and Contribute?', answer: 'Both let people add, change and delete documents. Edit also lets them create and delete lists and libraries. Contribute is safer for most users.' },
    ],
  },
  'sql-formatter': {
    component: 'sql-formatter',
    features: [
      { title: 'Three dialects', description: 'SQL Server (T-SQL), PostgreSQL and MySQL, with each dialect’s quoting, comments, variables and syntax.' },
      { title: 'Readable formatting', description: 'Clauses, columns, joins, conditions, CASE expressions and subqueries on their own lines; keyword case, indent and comma style options; or minify to one line.' },
      { title: 'Plain-English explanation', description: 'What the query reads, which tables it joins and how, what it filters, groups, sorts and limits.' },
      { title: 'Safety and performance checks', description: 'Catches UPDATE or DELETE without WHERE, = NULL, NOT IN traps, missing join conditions, SELECT *, non-sargable filters, leading wildcards, NOLOCK, large OFFSETs and dialect mix-ups.' },
    ],
    howTo: [
      { step: 'Choose the dialect and paste your SQL', detail: 'It stays in the page.' },
      { step: 'Pick the formatting style', detail: 'Keyword case, indent and comma position.' },
      { step: 'Copy the formatted query and read the explanation', detail: '' },
      { step: 'Work through the checks, then confirm with the execution plan', detail: '' },
    ],
    faqs: [
      { question: 'Why is WHERE column = NULL wrong?', answer: 'NULL means unknown, so comparing anything with NULL using = or <> gives unknown, not true, and no rows match. Use IS NULL or IS NOT NULL.' },
      { question: 'What is a non-sargable query?', answer: 'A condition the database can’t use an index for, usually because the column is wrapped in a function, such as WHERE YEAR(order_date) = 2026. Rewrite it as a range on the bare column: order_date >= \'2026-01-01\' AND order_date < \'2027-01-01\'.' },
      { question: 'Why avoid NOT IN with a subquery?', answer: 'If the subquery returns a NULL, NOT IN returns no rows at all. NOT EXISTS doesn’t have this problem and is usually just as fast.' },
    ],
  },
  'wifi-planner': {
    component: 'wifi-planner',
    features: [
      { title: 'How many access points', description: 'Works out APs for coverage, for capacity (peak demand against realistic throughput per radio) and for client count, and tells you which one drives the design.' },
      { title: 'Channel plans for UK, EU and US', description: 'Non-overlapping 2.4, 5 and 6 GHz channels at each width, with DFS, UK 5.8 GHz channels, weather radar channels and 6 GHz preferred scanning channels.' },
      { title: 'Channel assignment across floors', description: 'Assigns channels so neighbouring APs, including those directly above and below, avoid sharing, and turns off spare 2.4 GHz radios in dense layouts.' },
      { title: 'Design notes', description: 'Warnings about wide channels in busy spaces, Wi-Fi 6 vs 6E vs 7 capabilities, WPA3 on 6 GHz and older 2.4 GHz-only devices. Export the AP list as CSV.' },
    ],
    howTo: [
      { step: 'Choose your region, AP generation and environment', detail: '' },
      { step: 'Enter the floor area, people and devices', detail: 'Peak concurrency and per-device demand drive capacity.' },
      { step: 'Pick bands and channel widths', detail: '40 MHz at 5 GHz and 80 MHz at 6 GHz suit most offices.' },
      { step: 'Review the AP count and channel plan, then export', detail: 'Confirm with a predictive design and site survey.' },
    ],
    faqs: [
      { question: 'What channel width should I use for 5 GHz?', answer: '40 MHz for most offices: it balances speed against the number of non-overlapping channels. Use 20 MHz in very dense spaces such as lecture halls, and 80 MHz only where there are few APs or plenty of DFS channels.' },
      { question: 'Which 2.4 GHz channels should I use?', answer: 'Only 1, 6 and 11 don’t overlap at 20 MHz. Never use 40 MHz at 2.4 GHz in a business, and consider turning some 2.4 GHz radios off where APs are close together.' },
      { question: 'Can I use 6 GHz Wi-Fi in the UK?', answer: 'Yes. Ofcom allows the lower 6 GHz band (5925–6425 MHz) for indoor low-power Wi-Fi, which gives six 80 MHz channels. It needs Wi-Fi 6E or Wi-Fi 7 access points and clients, and WPA3.' },
    ],
  },
  'mail-flow-troubleshooter': {
    component: 'mail-flow-troubleshooter',
    features: [
      { title: 'Bounce decoder', description: 'Paste a non-delivery report and get the status code explained: what failed, how to fix it and who needs to act. Covers RFC 3463 and 7372 codes plus specific Exchange Online and Gmail codes such as 5.7.509, 5.1.10, 5.7.57 and 5.7.26.' },
      { title: 'Full domain check', description: 'MX, SPF, DKIM, DMARC, MTA-STS, TLS-RPT and BIMI in one go, with every SPF include expanded so lookups and void lookups are counted the way receivers count them.' },
      { title: 'Knows your mail provider', description: 'Detects Microsoft 365, Google Workspace and common gateways from the MX records, then checks for their SPF include and DKIM selectors.' },
      { title: 'Private by design', description: 'Bounces never leave the page. The DNS check is opt-in, runs in your browser over DNS-over-HTTPS to Cloudflare or Google, and sends nothing to Techies Help.' },
    ],
    howTo: [
      { step: 'Pick what’s happening', detail: 'Bounces, junk folder, missing mail, delays or spoofing each get their own checklist.' },
      { step: 'Paste the bounce message', detail: 'The decoder finds the status code and explains it.' },
      { step: 'Check the sender’s or recipient’s domain', detail: 'Choose a resolver and run the check. Problems come first, with the record to publish.' },
      { step: 'Export the report', detail: 'Copy the Markdown report or the suggested DNS records for your change request.' },
    ],
    faqs: [
      { question: 'What does 550 5.7.509 mean?', answer: 'Exchange Online rejected the message because it failed DMARC for the sender’s domain, and that domain’s policy is p=reject. The sender’s admin needs to make SPF or DKIM pass and align with the From domain for whichever service sent it.' },
      { question: 'Why does SPF fail when my server is listed?', answer: 'Usually because the record needs more than 10 DNS lookups once every nested include is counted, there are two SPF records, or an include points at a name with no SPF record. Any of these is a permanent error, so SPF fails for every message.' },
      { question: 'Is my domain sent anywhere?', answer: 'Only if you run the domain check. Your browser then asks Cloudflare or Google public DNS (your choice) for the domain’s records over HTTPS. Bounce messages you paste are never sent anywhere.' },
    ],
  },
  'it-deadline-calendar': {
    component: 'it-deadline-calendar',
    features: [
      { title: 'Every 2027 deadline, checked', description: 'End of support, end of servicing, the last Extended Security Updates, cloud retirements, certificate rule changes and regulations, each linked to the vendor’s or regulator’s own page.' },
      { title: 'Mark the products you run', description: 'Tick the products in your estate and show only those. The list is remembered in this browser only.' },
      { title: 'Straight into your calendar', description: 'Download the dates as an .ics file with reminders 90 and 30 days before, each event carrying what to do and the source. Works with Outlook, Google Calendar and Apple Calendar.' },
      { title: 'What to do next', description: 'Each date says what it means and links to our step-by-step guide where there is one, such as upgrading Windows Server 2016 or buying its ESUs.' },
    ],
    howTo: [
      { step: 'Filter by vendor or type, or search', detail: 'For example “SQL” or “Retirement”.' },
      { step: 'Tick ☆ on the products you run', detail: 'Then turn on “Only products we run”.' },
      { step: 'Choose reminders and download the .ics', detail: 'Import it into your team calendar, or download a CSV for your change board.' },
      { step: 'Check back during the year', detail: 'Vendors add and move dates; we re-check the sources and update the list.' },
    ],
    faqs: [
      { question: 'What reaches end of support in 2027?', answer: 'The biggest dates are Windows Server 2016 and System Center 2016 (11–12 January), the last SQL Server 2014 Extended Security Updates (12 July), vSphere 8 (11 October), and SQL Server 2017 and Windows 11 Enterprise 24H2 (12 October). The UK PSTN switch-off (31 January), 100-day TLS certificates (15 March) and the EU Cyber Resilience Act (11 December) land the same year.' },
      { question: 'Does software stop working at end of support?', answer: 'No. It keeps running, but security fixes and vendor help stop. Cloud retirements are different: the service is switched off.' },
      { question: 'How do I add these dates to Outlook or Google Calendar?', answer: 'Download the .ics file and import it: in Outlook, open it or use Add calendar › Upload from file; in Google Calendar, Settings › Import. Each event has the source link and what to do.' },
      { question: 'Are the products I mark sent anywhere?', answer: 'No. Your list is saved in this browser only, and the calendar file is made in your browser.' },
    ],
  },
  'archimate-4-converter': {
    component: 'archimate-4-converter',
    features: [
      { title: 'Open the model you already have', description: 'Reads ArchiMate 3.1 and 3.2 models in The Open Group’s exchange format, which Archi, Sparx EA, BiZZdesign, ADOIT and most modelling tools export, and Archi’s own .archimate files. Paste the XML or open the file.' },
      { title: 'A report of every change', description: 'Which elements change type (a Business Process becomes a Process), which need a choice (an Interaction becomes a Process or a Function), which have no ArchiMate 4 equivalent, and which relationships to check against the version 4 rules.' },
      { title: 'Your model back, with notes', description: 'Download your original file with an “ArchiMate 4 type” and an “ArchiMate 4 note” property on each affected element and relationship. It stays a valid 3.x file, so it re-imports into your tool with its views and layout intact.' },
      { title: 'Private by design', description: 'The model is read and converted in your browser. Nothing is uploaded, stored or logged, so you can use it on real architecture models.' },
    ],
    howTo: [
      { step: 'Export your model', detail: 'In Archi: File → Export → Model to Open Exchange File, or use the .archimate file itself. Other tools: export to the Open Group exchange format.' },
      { step: 'Open the file or paste the XML', detail: 'It stays in the page.' },
      { step: 'Work through the report', detail: 'Start with “Needs a choice” and “No ArchiMate 4 equivalent”, then check the flagged relationships.' },
      { step: 'Download the model with notes, or the report', detail: 'Re-import the model and filter on the “ArchiMate 4 type” property, or share the Markdown or CSV report with your team.' },
    ],
    faqs: [
      { question: 'What changes in ArchiMate 4?', answer: 'The layer-specific behaviour elements are merged into generic ones: business, application and technology processes become one Process, and the same for functions, events and services. Interactions, collaborations and roles are simplified, and a few elements such as Constraint, Gap, Representation, Contract and Implementation Event are removed or folded into others. Our 3.2 to 4 changes cheat sheet lists every one.' },
      { question: 'Can my modelling tool open an ArchiMate 4 file yet?', answer: 'Check with your vendor. There is no published version of the Open Group exchange format for ArchiMate 4 yet, so this converter doesn’t write one. It gives you the plan and a 3.x file with notes, which every tool can open, so you can make the changes in your tool when it supports version 4.' },
      { question: 'Does converting lose anything?', answer: 'Nothing is lost from your file: the download is your original model with two properties added. In the conversion itself, elements with no ArchiMate 4 equivalent are listed so you can decide what to do with them, and relationships that don’t match the version 4 rules are flagged rather than removed.' },
      { question: 'Is my model uploaded?', answer: 'No. The file is read and converted in your browser and never leaves your device. Nothing is stored, and analytics only records that the tool was used.' },
    ],
  },
  'architecture-diagram-generator': {
    component: 'architecture-diagram-generator',
    features: [
      { title: 'Real ArchiMate notation', description: 'Every element is drawn with its ArchiMate 3.2 shape, corner icon and layer colour, and every relationship with the right line style and ends: dashed flows, open serving arrows, hollow realization triangles, composition diamonds and the rest.' },
      { title: 'Laid out and routed for you', description: 'Business actors on top, capability groups in rows, technology below and a legend of only the types you used. Lines are routed round boxes on a fine grid, with few bends and even spacing, in a background worker so large landscapes don’t freeze the page.' },
      { title: 'Opens in the tools architects use', description: 'Export Open Group Exchange XML with positions and bendpoints for Archi, BiZZdesign and Sparx, draw.io files for diagrams.net and Confluence, PlantUML ArchiMate, Mermaid C4 and C4-PlantUML, plus SVG and PNG.' },
      { title: 'Import and export as a spreadsheet', description: 'Import and export the landscape as Excel, CSV or JSON, so it can be edited in a spreadsheet and loaded again. Landscapes stay in your browser; share links carry the model compressed after the #.' },
    ],
    howTo: [
      { step: 'Load the sample or describe your landscape', detail: 'Groups, systems and their functions, actors, technology and relationships, one line each. Or import an Excel, CSV or JSON landscape file.' },
      { step: 'Fix anything flagged', detail: 'Unknown IDs, duplicates and relationships that ArchiMate doesn’t allow are listed with the reason.' },
      { step: 'Pick the ArchiMate view or the coloured systems map', detail: 'Click a box to highlight its lines.' },
      { step: 'Export', detail: 'Download SVG or PNG, or the Exchange XML, draw.io, PlantUML or C4 files to keep editing elsewhere.' },
    ],
    faqs: [
      { question: 'What is the difference between C4 and ArchiMate?', answer: 'C4 is a lightweight way to draw software architecture at four zoom levels (context, containers, components and code), aimed at developers. ArchiMate is The Open Group’s full enterprise architecture language, covering business, application and technology layers with a formal set of elements and relationships. This tool keeps one model and outputs both.' },
      { question: 'Can I edit the diagram in Archi afterwards?', answer: 'Yes. Download the Exchange XML and use File › Import › Open Exchange XML Model in Archi. Elements, relationships and the view come across with the same positions and line bendpoints, and you can carry on editing there.' },
      { question: 'Is my landscape uploaded anywhere?', answer: 'No. Everything is drawn in your browser and the text is saved in this browser only. A share link puts the compressed model after the # in the URL, which browsers never send to the server.' },
    ],
  },
  'llm-vram-calculator': {
    component: 'llm-vram-calculator',
    features: [
      { title: 'Weights, KV cache and overhead', description: 'Memory is split into the model weights, the KV cache (which grows with context and concurrent users) and runtime overhead, so you can see what to cut.' },
      { title: 'Every quantisation side by side', description: 'FP16, FP8, GGUF Q8 to Q2 and 4-bit GPU formats compared on your hardware, with what each costs in quality.' },
      { title: 'GPUs and Macs', description: 'Consumer and data centre NVIDIA cards, Radeon and Apple silicon (with the macOS GPU memory limit), including how many cards you need.' },
      { title: 'Speed and context limits', description: 'Rough tokens per second from memory bandwidth, and the longest context that fits.' },
    ],
    howTo: [
      { step: 'Pick a model and quantisation', detail: 'Or enter the parameters and architecture of any model from its config.json.' },
      { step: 'Set the context length and concurrent sequences', detail: 'Long contexts and several users at once grow the KV cache fast.' },
      { step: 'Choose your GPU or Mac', detail: 'The verdict shows whether it fits, the headroom and the expected speed.' },
      { step: 'Compare alternatives', detail: 'Use the quantisation and hardware tables to find the cheapest setup that works.' },
    ],
    faqs: [
      { question: 'How much VRAM do I need for an 8B model?', answer: 'About 6.5 GB at 4-bit (Q4_K_M) with an 8K context, about 10 GB at 8-bit and about 18 GB at FP16. A 12 GB card runs it comfortably at 4 or 8 bits.' },
      { question: 'What is the KV cache?', answer: 'The attention keys and values the model keeps for every token in the context, so it doesn’t recompute them. It grows linearly with context length and the number of concurrent sequences, and at long contexts it can be bigger than the model itself.' },
      { question: 'Why is the speed only an estimate?', answer: 'Generating text is limited by how fast the GPU can read the weights for each token, so bandwidth sets the ceiling. Real speed depends on the runtime, drivers, batch size and settings, so expect ±20%.' },
    ],
  },
  'lorawan-airtime': {
    component: 'lorawan-airtime',
    features: [
      { title: 'Exact time on air', description: 'The Semtech LoRa formula for every data rate, including preamble, header, CRC, coding rate and low data rate optimisation.' },
      { title: 'Regional rules', description: 'EU868 duty cycle, US915 dwell time and maximum payloads per data rate for EU868, US915, AU915, AS923 and IN865.' },
      { title: 'TTN fair use', description: 'Checks your send interval against The Things Network’s 30 seconds of uplink airtime per device per day.' },
      { title: 'A recommendation', description: 'The slowest, longest-range data rate that still meets every limit, with advice on payload size and confirmed uplinks.' },
    ],
    howTo: [
      { step: 'Choose your region', detail: 'The data rates, payload limits and duty cycle follow the LoRaWAN regional parameters.' },
      { step: 'Enter the payload and how often you send', detail: 'The 13 bytes of LoRaWAN overhead are added for you.' },
      { step: 'Read the table', detail: 'Each data rate shows time on air, duty-cycle gap and fair-use allowance.' },
      { step: 'Design for the worst case', detail: 'Devices far from a gateway use SF11–SF12, so make sure your plan still works there.' },
    ],
    faqs: [
      { question: 'What is the LoRaWAN duty cycle in Europe?', answer: 'Most EU868 channels allow a device to transmit 1% of the time, so a message with 1 second of airtime must be followed by 99 seconds of silence on that sub-band. Some sub-bands allow 0.1% or 10%.' },
      { question: 'How often can I send on The Things Network?', answer: 'The fair use policy allows 30 seconds of uplink airtime per device per day and 10 downlinks. At SF7 with a 12-byte payload that is nearly 500 messages a day; at SF12 it’s about 20.' },
      { question: 'Why does spreading factor matter so much?', answer: 'Each step up in spreading factor roughly doubles the time on air but gains about 2.5 dB of sensitivity, so range improves at the cost of airtime and battery.' },
    ],
  },
  'schema-converter': {
    component: 'schema-converter',
    features: [
      { title: 'Infers types from your data', description: 'Integers, big integers, decimals, dates, timestamps, UUIDs, booleans, nested objects and arrays, with nullability, uniqueness and maximum lengths.' },
      { title: 'Seven outputs', description: 'DDL for PostgreSQL, SQL Server, Snowflake and BigQuery, plus Avro, Parquet/Glue, JSON Schema, Pydantic models and TypeScript interfaces.' },
      { title: 'You stay in control', description: 'Override any type or nullability, choose snake_case names and set how much headroom varchar columns get.' },
      { title: 'Sensible warnings', description: 'Flags money stored as floats, mixed types, leading zeros and samples too small to be reliable.' },
    ],
    howTo: [
      { step: 'Paste sample data', detail: 'A JSON array, newline-delimited JSON or CSV with a header row.' },
      { step: 'Check the inferred fields', detail: 'Change any type the sample got wrong.' },
      { step: 'Pick an output', detail: 'DDL, Avro, Glue, JSON Schema, Pydantic or TypeScript.' },
      { step: 'Copy or download', detail: 'Review before running against production.' },
    ],
    faqs: [
      { question: 'How are nested JSON objects handled?', answer: 'BigQuery gets STRUCT and ARRAY columns, Glue and Parquet get struct and array types, Avro gets nested records, Snowflake gets OBJECT and ARRAY, and PostgreSQL and SQL Server store them as JSON.' },
      { question: 'Should prices be FLOAT or DECIMAL?', answer: 'DECIMAL (NUMERIC). Floating-point types can’t represent most decimal fractions exactly, so sums of prices drift by fractions of a penny.' },
      { question: 'Is my data uploaded?', answer: 'No. Inference runs in your browser and the sample stays in the page; nothing is saved or sent.' },
    ],
  },
  'incident-priority-matrix': {
    component: 'incident-priority-matrix',
    features: [
      { title: 'Impact × urgency, your way', description: '3 × 3 or 4 × 4 matrices with your own level names; click any cell to change its priority.' },
      { title: 'Guided classification', description: 'Answer plain questions about who is affected, workarounds and whether damage is growing, and see the priority with the reasons.' },
      { title: 'Targets and due times', description: 'Response, resolution and update targets per priority, in 24×7 or business hours that skip weekends and UK bank holidays.' },
      { title: 'Sanity checks', description: 'Catches inverted cells, too many P1s, P1s that only run in business hours and targets that don’t step down.' },
    ],
    howTo: [
      { step: 'Set up the matrix', detail: 'Pick 3 × 3 or 4 × 4, name the levels and adjust cells and targets.' },
      { step: 'Classify an incident', detail: 'Answer the questions; the matching cell lights up.' },
      { step: 'Enter when it was logged', detail: 'See exactly when the response and resolution are due.' },
      { step: 'Export the policy', detail: 'Copy the matrix and targets as Markdown for your process documents.' },
    ],
    faqs: [
      { question: 'What is the difference between impact and urgency?', answer: 'Impact is how much of the business is affected: one person, a team, a site or everyone. Urgency is how quickly the damage grows or how soon it must be fixed. Priority combines the two.' },
      { question: 'What should count as P1?', answer: 'Something that stops a critical business service for many people with no workaround, or where harm is growing by the minute. If more than a few incidents a month are P1, the matrix is probably too generous.' },
      { question: 'Should P1 targets run 24×7?', answer: 'Usually yes. Business-hours targets for P1 mean an outage on Friday evening waits until Monday morning, which few organisations accept for critical services.' },
    ],
  },
  'slo-error-budget': {
    component: 'slo-error-budget',
    features: [
      { title: 'Error budget in time and requests', description: 'How much downtime or how many failed requests your SLO allows per day, week and window.' },
      { title: 'Budget status', description: 'Enter failures so far and see the burn rate, whether you’ll finish the window within budget, and when it runs out.' },
      { title: 'Multi-window burn-rate alerts', description: 'The SRE Workbook’s page and ticket thresholds for your window, with how fast each alert fires for a given error rate.' },
      { title: 'Rules and policy', description: 'Prometheus recording and alerting rules ready for promtool, plus an error budget policy in Markdown.' },
    ],
    howTo: [
      { step: 'Set the SLO and window', detail: 'For example 99.9% over a rolling 30 days.' },
      { step: 'Add your traffic and failures so far', detail: 'See how much budget is left and whether you’re on track.' },
      { step: 'Try an error rate', detail: 'See which alerts fire and how much budget is spent before they do.' },
      { step: 'Export the rules', detail: 'Enter your PromQL selectors and copy the YAML.' },
    ],
    faqs: [
      { question: 'What is an error budget?', answer: 'The amount of unreliability your SLO allows. At 99.9% over 30 days that is 0.1% of requests, or about 43 minutes of complete downtime. While budget remains you can ship; when it runs out you prioritise reliability.' },
      { question: 'What is a burn rate?', answer: 'How fast you are spending the budget compared with spending it evenly over the window. A burn rate of 1 uses it all exactly by the end of the window; 14.4 uses 2% of a 30-day budget in one hour.' },
      { question: 'Why use two windows for each alert?', answer: 'The long window makes sure the problem is significant; the short window makes the alert stop soon after the problem is fixed. Together they cut noise without slowing detection.' },
    ],
  },
  'business-case-builder': {
    component: 'business-case-builder',
    features: [
      { title: 'Options compared properly', description: 'Do nothing, do minimum and preferred options, each judged against the baseline with NPV, payback and IRR.' },
      { title: 'Realistic numbers', description: 'One-off and running costs, benefits that ramp up over time, and an optimism bias allowance on costs.' },
      { title: 'Sensitivity and switching value', description: 'What happens if costs rise or benefits fall by 20%, and the benefit level at which the case breaks even.' },
      { title: 'Five-case write-up', description: 'Strategic, economic, commercial, financial and management cases in Markdown, ready to edit.' },
    ],
    howTo: [
      { step: 'Describe the problem and objectives', detail: 'This is the strategic case.' },
      { step: 'Enter each option’s costs and benefits', detail: 'Start with do nothing: it has costs too.' },
      { step: 'Check the comparison and sensitivity', detail: 'Make sure the preferred option still stands up if things go worse than planned.' },
      { step: 'Export the business case', detail: 'Copy the Markdown into your template or document.' },
    ],
    faqs: [
      { question: 'What is NPV?', answer: 'Net present value adds up each year’s benefits minus costs, discounting future years because money later is worth less than money now. A positive NPV means the option creates value at the chosen discount rate.' },
      { question: 'What discount rate should I use?', answer: 'UK public sector bodies use the Green Book rate of 3.5%. Companies usually use their weighted average cost of capital, often 8–12%. Ask your finance team.' },
      { question: 'What is optimism bias?', answer: 'The tendency to underestimate costs and timescales. The Green Book recommends adding an uplift to costs, often 10–40% for IT projects, reducing it as the project becomes more certain.' },
    ],
  },
  'iot-battery-calculator': {
    component: 'iot-battery-calculator',
    features: [
      { title: 'Every phase counted', description: 'Sleep, active, transmit and receive currents and durations give the average current over each wake cycle, and where the charge goes.' },
      { title: 'Real batteries', description: 'Coin cells, alkaline and lithium AA, Li-SOCl2 bobbin cells and rechargeables, with self-discharge, derating and a warning when radio peaks are too much for the cell.' },
      { title: 'Profiles to start from', description: 'Typical figures for LoRaWAN, BLE, Zigbee, NB-IoT and ESP32 Wi-Fi devices, to replace with your own measurements.' },
      { title: 'Design to a target', description: 'Life for every send interval and every battery, and the longest interval that still reaches your target life.' },
    ],
    howTo: [
      { step: 'Load a profile or enter measured currents', detail: 'A power profiler gives the most accurate sleep and transmit figures.' },
      { step: 'Choose the battery', detail: 'Capacity and self-discharge fill in automatically; adjust derating for cold sites.' },
      { step: 'Set how often the device wakes', detail: 'See average current, life and where the charge goes.' },
      { step: 'Compare intervals and batteries', detail: 'Or enter a target life to find the interval you need.' },
    ],
    faqs: [
      { question: 'Why is my real battery life shorter than the calculation?', answer: 'Usually because sleep current is higher than expected (regulators, sensors and pull-up resistors left powered), the device retries failed transmissions, or the cold reduces capacity. Measure the whole board in sleep and add 20% or more derating.' },
      { question: 'Can a CR2032 power a LoRaWAN sensor?', answer: 'Only with care. A LoRa radio draws 30–120 mA while transmitting, but a CR2032 is rated for pulses of only about 10 mA (Duracell: 10 mA for 1 second); the voltage sags and the device resets. Add a large capacitor, lower the transmit power, or use an AA-size lithium cell.' },
      { question: 'What is self-discharge?', answer: 'Batteries lose charge even when nothing draws from them. Lithium thionyl chloride cells lose about 1% a year, alkaline 2–3%, and rechargeable lithium-ion 1–2% a month, which matters for devices meant to last years.' },
    ],
  },
  'rag-planner': {
    component: 'rag-planner',
    features: [
      { title: 'Chunking made visible', description: 'See how chunk size and overlap split a document, how many chunks the corpus becomes and how much overlap adds.' },
      { title: 'Storage you can plan for', description: 'Vector storage from dimensions, precision, metadata and stored text, plus the RAM a fast index needs.' },
      { title: 'Cost per question', description: 'Embedding, storage, re-embedding changes, query embeddings and generation, with the share each takes.' },
      { title: 'Advice that fits', description: 'Flags chunks too big for the embedding model, too much overlap, prompts that fill the context window and where the money really goes.' },
    ],
    howTo: [
      { step: 'Describe the documents', detail: 'Count, pages and how much changes each month.' },
      { step: 'Choose chunking', detail: 'Chunk size and overlap in tokens.' },
      { step: 'Pick an embedding model and vector store', detail: 'Prices are editable examples.' },
      { step: 'Set the questions and model', detail: 'See the monthly cost and cost per question.' },
    ],
    faqs: [
      { question: 'What chunk size should I use for RAG?', answer: 'Between 256 and 1,024 tokens suits most documents, with 10–20% overlap. Smaller chunks are more precise but lose context; larger ones blur several topics into one embedding and send more irrelevant text to the model.' },
      { question: 'Where does most of the cost in RAG come from?', answer: 'Usually generation: every question sends the retrieved chunks to the language model. Embedding the corpus is a one-off and storage is cheap at most scales, so retrieving fewer, better chunks saves the most.' },
      { question: 'How much space do embeddings take?', answer: 'Dimensions × bytes per dimension: a 1,536-dimension float32 vector is 6 KB. A million chunks is about 6 GB of vectors, plus the index, metadata and any stored text.' },
    ],
  },
  'file-format-comparer': {
    component: 'file-format-comparer',
    features: [
      { title: 'Five formats, several codecs', description: 'CSV, JSON lines, Avro, Parquet and ORC with gzip, Snappy or zstd, estimated from your columns and rows.' },
      { title: 'Scan cost, not just size', description: 'Columnar formats read only the columns a query needs; see the bytes scanned and monthly cost for Athena, BigQuery or Spectrum.' },
      { title: 'The effects that matter', description: 'Dictionary encoding for repeated values, repeated JSON keys, partition pruning and unsplittable gzip files.' },
      { title: 'Plain guidance', description: 'Which format suits exchange, streaming and analytics, and what to watch out for with each.' },
    ],
    howTo: [
      { step: 'Describe the data', detail: 'Rows, column types, text length and how often values repeat.' },
      { step: 'Describe the queries', detail: 'Columns read, how much partitioning prunes, and queries per month.' },
      { step: 'Compare formats', detail: 'Size, scan per query and monthly cost.' },
      { step: 'Test with a sample', detail: 'Convert a real sample and measure before committing.' },
    ],
    faqs: [
      { question: 'Why is Parquet cheaper to query than CSV?', answer: 'Parquet stores each column together and compresses it well, so a query reading 4 of 20 columns scans perhaps a twentieth of the bytes. Query engines that charge per byte scanned charge far less.' },
      { question: 'Should I use Avro or Parquet?', answer: 'Avro for streaming and messages, where whole records are written and read one at a time. Parquet for analytics, where queries read some columns from many rows.' },
      { question: 'Why does gzip make CSV slow to query?', answer: 'A gzip file can only be decompressed from the start, so one worker must read the whole file. Several smaller files, or splittable formats such as Parquet, let the engine read in parallel.' },
    ],
  },
  'change-risk-assessment': {
    component: 'change-risk-assessment',
    features: [
      { title: 'Impact × likelihood', description: 'Eight plain questions on what could break, complexity, experience, testing, backout and timing give a scored risk with the reasons behind it.' },
      { title: 'Change type and approvals', description: 'Standard, normal or emergency, with who needs to approve and how much notice to give.' },
      { title: 'Mitigations', description: 'Specific steps that bring the risk down: pilots, tested backouts, smaller changes and better timing.' },
      { title: 'CAB-ready summary', description: 'A complete change request in Markdown: plan, backout, verification, communications and risk.' },
    ],
    howTo: [
      { step: 'Answer the risk questions', detail: 'Impact questions first, then the likelihood ones.' },
      { step: 'Read the result and mitigations', detail: 'Lower the risk where you can before submitting.' },
      { step: 'Fill in the change details', detail: 'Window, steps, backout, verification and comms.' },
      { step: 'Copy the CAB summary', detail: 'Paste it into your change record.' },
    ],
    faqs: [
      { question: 'What is a standard change?', answer: 'A low-risk, well-understood change that is pre-approved and done the same way each time, such as adding a user to a group or a routine patch. It follows a template and doesn’t go to CAB.' },
      { question: 'When is a change an emergency change?', answer: 'When it must happen faster than the normal process allows to restore service or stop active harm, such as fixing a major incident or patching a vulnerability being exploited. It is approved by an emergency CAB and reviewed afterwards.' },
      { question: 'What makes a good backout plan?', answer: 'Specific steps, how long they take, and the point at which you will decide to use them. A backout plan that has been tested, ideally automated, lowers the risk more than almost anything else.' },
    ],
  },
  'log-query-translator': {
    component: 'log-query-translator',
    features: [
      { title: 'Five query languages', description: 'KQL (Log Analytics and Sentinel), Splunk SPL, Grafana Loki LogQL, CloudWatch Logs Insights and Elasticsearch ES|QL from one builder.' },
      { title: 'Filters and summaries', description: 'Equals, contains, regex, comparisons, lists and exists; then counts, distinct counts, sums, averages and percentiles by any fields.' },
      { title: 'Over time', description: 'Bucket results by minute, hour or day for charts and dashboards.' },
      { title: 'Ready-made examples', description: 'HTTP errors, failed sign-ins, latency percentiles and error searches to start from.' },
    ],
    howTo: [
      { step: 'Set the source and time range', detail: 'A table, index, stream selector or log group.' },
      { step: 'Add filters', detail: 'All filters must match.' },
      { step: 'Choose events or a summary', detail: 'Pick the calculation, grouping and time buckets.' },
      { step: 'Copy the query for your platform', detail: 'Check field names match your schema.' },
    ],
    faqs: [
      { question: 'What is the KQL equivalent of Splunk stats count by?', answer: 'summarize count() by field. For example index=web status>=500 | stats count by host becomes web | where status >= 500 | summarize count() by host.' },
      { question: 'How do I get a percentile in Loki?', answer: 'Unwrap the numeric field and use quantile_over_time, for example quantile_over_time(0.95, {job="api"} | json | unwrap duration_ms [5m]).' },
      { question: 'Does this send my queries anywhere?', answer: 'No. The translation runs in your browser and the query is saved in this browser only.' },
    ],
  },
  'it-budget-planner': {
    component: 'it-budget-planner',
    features: [
      { title: 'Budget by line and category', description: 'People, devices, software, cloud, network, security, services, projects and training, each marked run or change and opex or capex.' },
      { title: 'The numbers leaders ask for', description: 'Total, P&L charge with depreciation, cost per user and per device, run/change split and share of revenue.' },
      { title: 'Renewal calendar', description: 'Renewals by month for the next year, so notice periods don’t catch you out.' },
      { title: 'Indicative benchmarks', description: 'Run/change balance, users per IT staff member and security share, as prompts rather than targets.' },
    ],
    howTo: [
      { step: 'Enter the organisation details', detail: 'Users, devices, IT staff and optionally revenue.' },
      { step: 'Add the budget lines', detail: 'With category, run or change, opex or capex, annual cost, renewal and owner.' },
      { step: 'Review the summary and checks', detail: 'Look at the category split and renewal peaks.' },
      { step: 'Export', detail: 'Markdown for a paper, or CSV for a spreadsheet.' },
    ],
    faqs: [
      { question: 'What is the difference between run and change?', answer: 'Run (or "keep the lights on") is what it costs to operate what you already have. Change is spend on new or improved services, such as projects and upgrades. Many organisations aim for roughly 70–80% run, but it varies.' },
      { question: 'Should IT spend be capex or opex?', answer: 'It depends on your finance policy. Hardware and some implementation work can be capitalised and depreciated; SaaS, cloud and support are opex. The move to cloud and SaaS has shifted most IT spend to opex.' },
      { question: 'How much should we spend on IT?', answer: 'Surveys often put non-tech organisations at 2–6% of revenue, but sector, size and how digital the business is change it a lot. Compare cost per user and the run/change balance year on year rather than chasing a benchmark.' },
    ],
  },
  'modbus-decoder': {
    component: 'modbus-decoder',
    features: [
      { title: 'Every byte and word order', description: 'Decode registers as int16, uint16, int32, uint32, float32, int64 and float64 in ABCD, CDAB, BADC and DCBA order side by side, so the right one is obvious.' },
      { title: 'Value to registers', description: 'Encode a number into the registers a device expects, for writing setpoints or building test data.' },
      { title: 'Frames with CRC', description: 'Build Modbus RTU frames with CRC-16 and Modbus TCP frames with the MBAP header for reads and writes.' },
      { title: 'Decode captures', description: 'Paste a frame from a sniffer or log to see the slave ID, function, addresses, values, CRC check and exception meaning.' },
    ],
    howTo: [
      { step: 'Paste the registers', detail: 'Hex words, bytes or decimal values, as your tool or log shows them.' },
      { step: 'Find the row that makes sense', detail: 'That byte order is the device’s; use it for every value.' },
      { step: 'Build a request', detail: 'Choose the function, address and quantity; 40001-style references are converted.' },
      { step: 'Decode a reply or exception', detail: 'Paste the bytes to check the CRC and read the values.' },
    ],
    faqs: [
      { question: 'Why does my Modbus float read as a nonsense number?', answer: 'The device uses a different word or byte order. Modbus defines 16-bit registers as big-endian but leaves 32-bit values to each manufacturer, so try CDAB (word swap) first: it’s the most common alternative.' },
      { question: 'Is register 40001 address 0 or 1?', answer: 'On the wire it’s address 0. The 40001 style is a one-based reference that also encodes the table (4xxxx = holding registers), so subtract 40001 to get the address to send with function 3.' },
      { question: 'What does exception code 2 mean?', answer: 'Illegal data address: the register doesn’t exist on the device. It’s usually an off-by-one between one-based documentation and zero-based addresses, or reading past the end of a block.' },
    ],
  },
  'mqtt-topic-designer': {
    component: 'mqtt-topic-designer',
    features: [
      { title: 'Design the topic tree', description: 'Topics with placeholders, QoS, retain, and which roles publish and subscribe to each.' },
      { title: 'Naming checks', description: 'Catches leading slashes, empty levels, wildcards in topics, mixed case, reserved $ topics, depth and AWS limits.' },
      { title: 'Least-privilege ACLs', description: 'Mosquitto ACL with %c patterns and an AWS IoT Core policy scoped to each thing, so a device can only use its own topics.' },
      { title: 'Test routing', description: 'Enter a concrete topic to see which roles receive it, plus mosquitto_sub and mosquitto_pub examples.' },
    ],
    howTo: [
      { step: 'Name the roles', detail: 'For example device, backend and dashboard; choose which one is per-client.' },
      { step: 'Add topics', detail: 'Use placeholders such as {site} and {device}, and tick who publishes and subscribes.' },
      { step: 'Fix anything flagged', detail: 'Especially topics a device can publish to without its own ID in the path.' },
      { step: 'Copy the ACL or policy', detail: 'Mosquitto ACL file or AWS IoT policy JSON.' },
    ],
    faqs: [
      { question: 'Should MQTT topics start with a slash?', answer: 'No. A leading slash creates an empty first level, so “/sensors/x” and “sensors/x” are different topics. Start with your organisation or application name.' },
      { question: 'How do I stop one device publishing as another?', answer: 'Put the device ID in the topic and use the broker’s ACL to tie it to the client identity: %c (client ID) in Mosquitto patterns, or ${iot:Connection.Thing.ThingName} in AWS IoT policies.' },
      { question: 'What is the difference between + and #?', answer: '+ matches exactly one level (site/+/telemetry), # matches any number of remaining levels and must be last (site/#). Both are only for subscriptions, never for publishing.' },
    ],
  },
  'agent-instructions-builder': {
    component: 'agent-instructions-builder',
    features: [
      { title: 'One form, four files', description: 'CLAUDE.md, AGENTS.md, GitHub Copilot instructions and a Cursor rule from the same answers.' },
      { title: 'What agents actually need', description: 'Exact commands, project structure, conventions, always and never rules, testing, security, Git and a finish checklist.' },
      { title: 'Templates', description: 'Start from Next.js and TypeScript, Python and FastAPI, or Terraform and edit.' },
      { title: 'Quality checks', description: 'Warns about pasted secrets, missing test commands, vague rules and files too long to be useful.' },
    ],
    howTo: [
      { step: 'Start from a template or a blank form', detail: 'Describe the project and stack.' },
      { step: 'Add the commands', detail: 'Install, run, build, test, lint, type check and format.' },
      { step: 'Write the rules that matter', detail: 'The mistakes agents make in your codebase, as specific instructions.' },
      { step: 'Copy the file for your tool', detail: 'Commit it to the repository and review changes like code.' },
    ],
    faqs: [
      { question: 'What is CLAUDE.md?', answer: 'A Markdown file Claude Code reads at the start of every session in a repository. It tells the agent how to build, test and work in the codebase. Nested CLAUDE.md files apply to their folders.' },
      { question: 'What is AGENTS.md?', answer: 'An open format for the same purpose, read by several coding agents including OpenAI Codex, Jules, Cursor and Aider. Many teams keep one file and link or copy it for each tool.' },
      { question: 'How long should agent instructions be?', answer: 'Short. They’re loaded into every session, so every line costs context. Keep the essentials (commands, structure, key rules) in the file and link to longer docs.' },
    ],
  },
  'mcp-config-builder': {
    component: 'mcp-config-builder',
    features: [
      { title: 'Four clients', description: 'Configuration for Claude Desktop, Claude Code (.mcp.json and claude mcp add commands), VS Code and Grok Build (formerly Cursor).' },
      { title: 'Common servers', description: 'Filesystem, GitHub, Git, PostgreSQL, Fetch, Playwright, Memory and Time, plus your own local or remote servers.' },
      { title: 'Secrets kept out', description: 'Tokens and connection strings become environment variable references in each client’s own syntax.' },
      { title: 'Know what you’re granting', description: 'What each server can reach, its risk level, and warnings about risky combinations that enable prompt injection.' },
    ],
    howTo: [
      { step: 'Add the servers you want', detail: 'Name them and fill in folders or repository paths.' },
      { step: 'Read the access notes', detail: 'Narrow folders and token scopes before you start.' },
      { step: 'Choose your client', detail: 'Claude Desktop, Claude Code, VS Code or Grok Build (formerly Cursor).' },
      { step: 'Copy the config and set the secrets', detail: 'Put tokens in environment variables, not in the file.' },
    ],
    faqs: [
      { question: 'What is an MCP server?', answer: 'A program that gives an AI assistant tools through the Model Context Protocol: reading files, querying a database, calling an API. The assistant decides when to call them, with your permission.' },
      { question: 'Are MCP servers safe?', answer: 'They run with your permissions or credentials, so only install ones you trust, limit what each can reach, and approve calls individually. Servers that read web pages or issues can bring in instructions planted by someone else.' },
      { question: 'Where does the config file go?', answer: 'Claude Code and VS Code both read .mcp.json in the project root (VS Code’s older .vscode/mcp.json with a “servers” key is deprecated for new set-ups), Grok Build (formerly Cursor) reads .cursor/mcp.json, and Claude Desktop uses claude_desktop_config.json in its settings folder.' },
    ],
  },
  'postmortem-generator': {
    component: 'postmortem-generator',
    features: [
      { title: 'Timeline with the key times', description: 'Mark when impact started, was detected, mitigated and resolved, and get time to detect, mitigate and resolve.' },
      { title: 'Contributing factors, not blame', description: 'Trigger and contributing factors by type, with a check for blaming language such as “human error”.' },
      { title: 'Actions that get done', description: 'Prevent, detect, mitigate and process actions with owners, priorities, due dates and tickets, checked for gaps.' },
      { title: 'Ready to share', description: 'A complete postmortem in Markdown, including what went well and where you got lucky.' },
    ],
    howTo: [
      { step: 'Write the summary and impact', detail: 'With numbers where you have them.' },
      { step: 'Build the timeline', detail: 'Mark the start, detection, mitigation and resolution events.' },
      { step: 'List the trigger and contributing factors', detail: 'Ask how the system allowed it, not who caused it.' },
      { step: 'Agree actions and export', detail: 'Every action needs an owner and a due date.' },
    ],
    faqs: [
      { question: 'What is a blameless postmortem?', answer: 'A review that assumes people acted reasonably with the information they had, and looks for the conditions in systems and processes that allowed the incident. People share more when they aren’t afraid of blame, so you learn more.' },
      { question: 'When should we write a postmortem?', answer: 'For every major incident, any incident that breached an SLA or SLO, data loss, security incidents, and near misses that could have been serious. Hold the review within a week, while memories are fresh.' },
      { question: 'Why not just find the root cause?', answer: 'Complex systems rarely fail for one reason. Listing contributing factors (detection gaps, process issues, risky changes, dependencies) gives you several places to make the next incident less likely or less severe.' },
    ],
  },
  'alert-rule-builder': {
    component: 'alert-rule-builder',
    features: [
      { title: 'One alert, three platforms', description: 'Prometheus alerting rules, CloudWatch alarms (AWS CLI) and Azure Monitor metric or log alerts (Azure CLI).' },
      { title: 'Proven starting points', description: 'Error rate, p95 latency, target down, CPU, memory and disk, with the right metric names for each platform.' },
      { title: 'Routing and runbooks', description: 'Severity, team label and runbook link on every alert, mapped to each platform’s settings.' },
      { title: 'Noise checks', description: 'Warns about alerts that fire on blips, page on causes instead of symptoms, or lack a runbook or owner.' },
    ],
    howTo: [
      { step: 'Pick what to alert on', detail: 'Start with symptoms users feel: errors, latency and availability.' },
      { step: 'Set the threshold and duration', detail: '5–15 minutes avoids paging on brief spikes.' },
      { step: 'Add severity, team and runbook', detail: 'So the alert reaches someone who knows what to do.' },
      { step: 'Copy the rule for your platform', detail: 'Replace the example resource IDs and topics.' },
    ],
    faqs: [
      { question: 'What should page someone at night?', answer: 'Symptoms that hurt users now: high error rates, slow responses, the service down, or an SLO burning fast. CPU, memory and disk are causes; send them as tickets unless they are about to cause an outage.' },
      { question: 'What does the for clause do in Prometheus?', answer: 'The condition must stay true for that long before the alert fires. It filters out brief spikes; the alert shows as pending until then.' },
      { question: 'How do I alert before a disk fills?', answer: 'Use a prediction rather than a fixed threshold, for example predict_linear(node_filesystem_avail_bytes[6h], 24*3600) < 0 in Prometheus, which fires when the disk will be full within a day at the current rate.' },
    ],
  },
  'token-counter': {
    component: 'token-counter',
    features: [
      { title: 'Count every part', description: 'Paste a system prompt, documents and the question separately and see an estimated token count for each, with the likely range.' },
      { title: 'See the window fill up', description: 'A bar shows each part, extra input and the space reserved for the answer against a 32K to 2M token context window.' },
      { title: 'Which windows fit', description: 'One table shows how much of each common window size the prompt uses, and flags tight or failing fits.' },
      { title: 'Cost per call', description: 'Enter input and output prices per million tokens to see the cost of one call and of a day’s or month’s traffic.' },
      { title: 'How the text splits', description: 'An approximate token split shows why numbers, symbols and long or capitalised words cost more.' },
    ],
    howTo: [
      { step: 'Choose the model family', detail: 'Tokenizers differ, so the same text gives different counts for GPT, Claude, Gemini and Llama.' },
      { step: 'Paste each part', detail: 'Add a part for each document so you can see which one is taking the space.' },
      { step: 'Reserve room for the answer', detail: 'Output and reasoning tokens share the window on most models.' },
      { step: 'Check the fit and cost', detail: 'If it is tight, trim, summarise or retrieve only the relevant chunks.' },
    ],
    faqs: [
      { question: 'How many words is a token?', answer: 'For English, a token is about three quarters of a word, or around four characters. Code, numbers, other languages and unusual words use more tokens per word.' },
      { question: 'Why does my count differ from the provider’s?', answer: 'This tool estimates without downloading a tokenizer, so it is usually within about 15% for English prose and code. For an exact count use the provider’s own tool, such as tiktoken for OpenAI or the count tokens endpoint for Claude and Gemini.' },
      { question: 'Should I fill the whole context window?', answer: 'It works, but models find details less reliably in very long prompts and every token costs money. Sending only the relevant parts usually gives better and cheaper answers.' },
    ],
  },
  'ai-roi-calculator': {
    component: 'ai-roi-calculator',
    features: [
      { title: 'Month-by-month model', description: 'Adoption ramps up over the months you choose, with one-off costs up front and running costs spread across the year.' },
      { title: 'Break-even in minutes a day', description: 'See how many minutes each active user must save every working day to cover the licence and running costs.' },
      { title: 'What-if grid', description: 'Net value for six levels of hours saved against four adoption rates, so you can see where the case breaks.' },
      { title: 'What matters most', description: 'A sensitivity chart shows which inputs move the answer most, so you know what to measure in a pilot.' },
      { title: 'Current licence prices', description: 'Example list prices for Microsoft 365 Copilot, ChatGPT Business and GitHub Copilot, which you can edit.' },
    ],
    howTo: [
      { step: 'Pick the product', detail: 'Or enter your own price per user per month.' },
      { step: 'Estimate use and time saved', detail: 'Use pilot data where you can: active users, hours saved and how much of that time becomes useful work.' },
      { step: 'Add the other costs', detail: 'Training, data access clean-up and governance usually cost more than people expect.' },
      { step: 'Test the assumptions', detail: 'Use the grid and sensitivity chart before you take the case to finance.' },
    ],
    faqs: [
      { question: 'How many hours does Copilot save?', answer: 'It varies widely by role and how well people are trained. Many organisations measure around one to two hours a week for regular users; treat higher figures with caution until a pilot confirms them.' },
      { question: 'Why count only part of the time saved?', answer: 'Saved minutes only become value if they go into useful work. Unless freed time is redeployed and measured, finance teams treat it as a soft benefit, so 30–60% is a more defensible figure than 100%.' },
      { question: 'Should we license everyone?', answer: 'Usually not at first. Licences for people who rarely use the tool raise the real cost per active user, so start with a pilot, check usage reports and expand to regular users.' },
    ],
  },
  'ai-acceptable-use-policy': {
    component: 'ai-acceptable-use-policy',
    features: [
      { title: 'Approved tools register', description: 'List each AI tool as approved, limited or not allowed, with the most sensitive data it may hold and whether personal data is allowed.' },
      { title: 'Clear data rules', description: 'The policy shows which tools can take Public, Internal, Confidential and Restricted information, so staff can check in seconds.' },
      { title: 'Review, disclosure and bans', description: 'Choose what needs human review, when AI use must be disclosed, what is not allowed and how agents may be used.' },
      { title: 'Gap checks', description: 'Warns about missing contacts, credentials not being banned, unreviewed decisions about people and restricted data in AI tools.' },
      { title: 'Four outputs', description: 'A full policy, a one-page staff summary, a tool register as CSV and a map to ISO/IEC 42001 Annex A themes.' },
    ],
    howTo: [
      { step: 'Choose a stance', detail: 'Cautious, balanced or open sets sensible defaults you can change.' },
      { step: 'List your tools', detail: 'Include the ones people already use, and mark the ones you want to stop.' },
      { step: 'Set the rules', detail: 'Human review, disclosure, prohibited uses, agents and training.' },
      { step: 'Fix the gaps and export', detail: 'Download the policy and one-pager, and have HR and legal review them.' },
    ],
    faqs: [
      { question: 'Do we need an AI acceptable use policy?', answer: 'If staff use AI tools for work, yes. Without one people make their own rules, often pasting company data into consumer tools. A short policy with approved tools and clear data rules prevents most problems.' },
      { question: 'Should we just ban AI tools?', answer: 'Bans tend to push use onto personal accounts where you have no control. Approving at least one tool with suitable data terms, and saying clearly what can go into it, is safer.' },
      { question: 'Is this ISO 42001 compliant?', answer: 'It supports the policy-related themes of ISO/IEC 42001 Annex A, but certification needs a full AI management system with risk and impact assessments, objectives, internal audits and management review.' },
    ],
  },
  'ai-paste-redactor': {
    component: 'ai-paste-redactor',
    features: [
      { title: 'Secrets and identifiers', description: 'Finds passwords, API keys, tokens, private keys, connection strings, IPs, hostnames, emails, usernames, GUIDs, SIDs and MAC addresses.' },
      { title: 'Consistent placeholders', description: 'The same value always gets the same placeholder, so the AI can still follow which server talks to which.' },
      { title: 'Keeps the shape', description: 'Optionally swap in realistic fake values such as 10.99.0.1 and host1.example.internal instead of tags.' },
      { title: 'Cloud names done right', description: 'Hides only your tenant in names like contoso.blob.core.windows.net, so the AI still knows the service.' },
      { title: 'Put it back', description: 'Paste the AI’s reply and the placeholders are swapped back to your real values in the page.' },
    ],
    howTo: [
      { step: 'Paste the text', detail: 'A log, config, error or email. It stays in the page and isn’t saved.' },
      { step: 'Add your terms and domains', detail: 'Names, company and server names the patterns can’t know. These are remembered in your browser.' },
      { step: 'Read the result', detail: 'Check the highlighted text and add anything that was missed, then copy it.' },
      { step: 'Restore the answer', detail: 'Paste the reply to get the real names and addresses back.' },
    ],
    faqs: [
      { question: 'Is it safe to paste logs into ChatGPT or Copilot?', answer: 'It depends on your organisation’s policy and the tool’s data terms. Removing secrets and identifying details first reduces the risk either way, and secrets should never go into any AI tool.' },
      { question: 'Does this tool send my text anywhere?', answer: 'No. All matching happens in your browser. The text, the cleaned version and the mapping disappear when you close the page.' },
      { question: 'Can it catch every name?', answer: 'No. Pattern matching finds structured data well, but names and internal terms vary. The tool suggests capitalised names and hostname-like codes it left behind, and you can add your own terms.' },
    ],
  },
  'iot-data-volume': {
    component: 'iot-data-volume',
    features: [
      { title: 'Every byte on the wire', description: 'Payload, MQTT or CoAP headers, TLS or DTLS, IP and TCP or UDP, and ACKs for each message, shown as a bar.' },
      { title: 'Keep-alives and reconnects', description: 'Counts MQTT pings when the link is idle and the TLS handshake every time a device reconnects.' },
      { title: 'Protocols and batching compared', description: 'The same fleet over MQTT, HTTPS, CoAP and LoRaWAN, and the effect of batching readings per message.' },
      { title: 'Storage with roll-ups', description: 'Raw, one-minute and hourly retention in a time-series database, Parquet, a relational table or raw JSON.' },
      { title: 'Billing meters', description: 'Shows how many Azure IoT Hub (4 KB) and AWS IoT Core (5 KB) message units each message uses.' },
    ],
    howTo: [
      { step: 'Describe the fleet', detail: 'Devices, how often they read, how many values and the payload format.' },
      { step: 'Choose the connection', detail: 'Protocol, QoS, topic length, keep-alive and how often devices reconnect.' },
      { step: 'Read the result', detail: 'Data per device and fleet a month, bandwidth and how much is useful data.' },
      { step: 'Plan storage', detail: 'Set retention for raw data and roll-ups to see the steady-state size.' },
    ],
    faqs: [
      { question: 'How much data does an MQTT sensor use?', answer: 'Less than people expect for the payload, but more for overhead. A small reading every minute over MQTT with TLS is usually tens of megabytes a month once TCP, TLS, ACKs and reconnects are counted.' },
      { question: 'Why is so little of the traffic my data?', answer: 'Each message carries fixed headers and acknowledgements, so small messages are mostly overhead. Batching readings, using CBOR or binary, and keeping connections open all improve this.' },
      { question: 'How much storage does time-series data need?', answer: 'Compressed time-series databases store regular sensor values in a few bytes each. Keeping raw data for weeks and roll-ups for years is usually far smaller than keeping everything raw.' },
    ],
  },
  'iot-protocol-selector': {
    component: 'iot-protocol-selector',
    features: [
      { title: 'Eleven options compared', description: 'Wi-Fi, Wi-Fi HaLow, Bluetooth LE, Zigbee, Thread, Z-Wave, LoRaWAN, NB-IoT, LTE-M, LTE Cat 1 and wired Ethernet.' },
      { title: 'Reasons, not just a name', description: 'Each recommendation explains what counts for and against it given your range, power, data and infrastructure.' },
      { title: 'Ruled out clearly', description: 'Options that can’t meet a hard requirement, such as video over LoRaWAN, are excluded with the reason.' },
      { title: 'Side-by-side specs', description: 'Typical range, data rate, power, topology, radio band and IP support for each technology.' },
    ],
    howTo: [
      { step: 'Answer the questions', detail: 'Range, power source, data, response time, infrastructure, product type and fees.' },
      { step: 'Read the top matches', detail: 'With the reasons for and the things to watch.' },
      { step: 'Check the specs table', detail: 'Compare the shortlist on range, data rate and power.' },
      { step: 'Size it', detail: 'Use the data volume and battery calculators for the option you choose.' },
    ],
    faqs: [
      { question: 'LoRaWAN or NB-IoT?', answer: 'Both suit small, infrequent messages on a battery. LoRaWAN has no SIM fees and lets you run your own gateways; NB-IoT uses a mobile network, gets deep indoor coverage without gateways, but needs a SIM plan and operator support.' },
      { question: 'Thread or Zigbee for a smart home product?', answer: 'For new consumer products, Thread with Matter works across the big smart home platforms without a vendor hub. Zigbee is mature and cheap but joins Matter only through a bridge.' },
      { question: 'Can I still use 2G or 3G modules in the UK?', answer: 'Not for new designs. UK 3G networks have been switched off and 2G will close by 2033, so use LTE-M, NB-IoT or LTE Cat 1 instead.' },
    ],
  },
  'psti-readiness': {
    component: 'psti-readiness',
    features: [
      { title: 'Is it in scope?', description: 'Checks your product type against the Schedule 3 exceptions, including computers, medical devices, EV charge points, smart meters and vehicles.' },
      { title: 'The three legal requirements', description: 'Passwords, vulnerability reporting and the defined support period, broken into the specific conditions in the 2023 Regulations.' },
      { title: 'Statement of compliance', description: 'Generates a statement with every Schedule 4 item, including the standard version if you rely on ETSI EN 303 645.' },
      { title: 'Reporting page and security.txt', description: 'A vulnerability reporting page with acknowledgement and update times, and an RFC 9116 security.txt file.' },
      { title: 'Wider ETSI provisions', description: 'Self-assess updates, secret storage, secure communication, attack surface, data protection and resilience as good practice.' },
    ],
    howTo: [
      { step: 'Check scope', detail: 'Pick the product type and your role: manufacturer, importer or distributor.' },
      { step: 'Fill in the product details', detail: 'Brand, model, batch, manufacturer, security contact and support end date.' },
      { step: 'Mark each requirement', detail: 'Done, partly, no or not applicable; the gap list updates as you go.' },
      { step: 'Export', detail: 'Download the gap list, statement of compliance, reporting page and security.txt.' },
    ],
    faqs: [
      { question: 'What does the UK PSTI law require?', answer: 'Since 29 April 2024, consumer connectable products sold in the UK must not have universal default passwords, must have a published way to report security issues, and must state how long they will get security updates. A statement of compliance must accompany the product.' },
      { question: 'Can a password be printed on a label?', answer: 'Yes, if it is unique to each device and not derived from public information or identifiers such as the serial number or MAC address, unless it is generated with a keyed hash or encryption.' },
      { question: 'Does PSTI apply to importers and retailers?', answer: 'Yes. Importers and distributors must not sell products without a statement of compliance and must act on compliance failures they find, including telling the manufacturer and the regulator.' },
    ],
  },
  'data-contract-generator': {
    component: 'data-contract-generator',
    features: [
      { title: 'ODCS v3 YAML', description: 'A contract in the Open Data Contract Standard structure with schema, classifications, quality rules, service levels and team.' },
      { title: 'Import columns', description: 'Paste sample JSON or CSV, or a CREATE TABLE statement, to get columns, types, keys and likely personal data.' },
      { title: 'Quality rules as SQL', description: 'Row counts, nulls, uniqueness, allowed values, ranges and freshness become SQL checks for your platform.' },
      { title: 'dbt tests too', description: 'A schema.yml with an enforced model contract, not_null, unique and accepted_values tests.' },
      { title: 'Checks', description: 'Flags missing owners and keys, personal data classified too low and promises with no check behind them.' },
    ],
    howTo: [
      { step: 'Describe the dataset', detail: 'Name, purpose, how to use it and known limitations.' },
      { step: 'Set ownership and service levels', detail: 'Owner, platform, location, freshness, schedule and retention.' },
      { step: 'Add columns and rules', detail: 'Import them, then set keys, classifications and quality checks.' },
      { step: 'Export', detail: 'ODCS YAML for tooling, Markdown for people, SQL and dbt tests to enforce it.' },
    ],
    faqs: [
      { question: 'What is a data contract?', answer: 'An agreement between the producer and consumers of a dataset about its schema, meaning, quality and service levels, written so that both people and tools can check it.' },
      { question: 'What is ODCS?', answer: 'The Open Data Contract Standard, a YAML format for data contracts maintained under the Linux Foundation’s Bitol project. Version 3 covers schema, quality, service levels, roles and support.' },
      { question: 'What counts as a breaking change?', answer: 'Removing or renaming a column, changing its type or meaning, or loosening a promise such as freshness. These need a new major version and notice to consumers; adding an optional column is a minor change.' },
    ],
  },
  'query-cost-estimator': {
    component: 'query-cost-estimator',
    features: [
      { title: 'Whole workload', description: 'Add tables and the queries that run against them each day to see the monthly bill, not just one query.' },
      { title: 'Three engines', description: 'Amazon Athena, BigQuery on-demand and Redshift Spectrum, with each one’s pricing unit, minimums and free tier.' },
      { title: 'Format and partition aware', description: 'Row formats are read whole, columnar formats read only the columns used, and date partitions skip unused days.' },
      { title: 'Ranked savings', description: 'Shows what converting to Parquet, partitioning, naming columns or caching frequent queries would save, with one-click apply.' },
    ],
    howTo: [
      { step: 'Add your tables', detail: 'Size as stored, format, number of columns and whether they are partitioned by date.' },
      { step: 'Add the regular queries', detail: 'Which table, how many columns, how many days of data and how often they run.' },
      { step: 'Compare engines', detail: 'See monthly scan cost on each engine and the most expensive queries.' },
      { step: 'Apply the savings', detail: 'Try each improvement and see the total with all of them.' },
    ],
    faqs: [
      { question: 'How is Athena priced?', answer: 'SQL queries are charged per terabyte of data scanned, at $5 per TB in most regions, rounded up to the nearest megabyte with a 10 MB minimum per query. Compressed, columnar and partitioned data scans less.' },
      { question: 'Why doesn’t file format change my BigQuery bill?', answer: 'BigQuery on-demand charges for the logical (uncompressed) bytes of the columns a query reads from its native storage. Selecting fewer columns and filtering on partitioned columns reduce it; compression doesn’t.' },
      { question: 'Does SELECT * cost more?', answer: 'On columnar formats and BigQuery, yes: you pay for every column. On CSV or JSON in Athena the whole file is read either way, so converting to Parquet matters first.' },
    ],
  },
  'incident-comms-builder': {
    component: 'incident-comms-builder',
    features: [
      { title: 'One set of facts, six audiences', description: 'Status page, customer email, SMS, service desk script, internal channel and executive update, all consistent.' },
      { title: 'Every stage', description: 'Investigating, identified, monitoring and resolved, with the cause and fix time only shared once you know them.' },
      { title: 'Plain-language checks', description: 'Flags technical jargon, blame, speculation, early fix times, missing next-update times and long SMS messages.' },
      { title: 'Update cadence', description: 'Recommended update frequency and audience for each severity, with the next update time worked out.' },
      { title: 'Templates in advance', description: 'Generate all four stages for an audience to prepare messages before you need them.' },
    ],
    howTo: [
      { step: 'Set the stage and severity', detail: 'The next update time follows the severity’s cadence.' },
      { step: 'Describe it in plain words', detail: 'What customers can’t do, who is affected and what they can do meanwhile.' },
      { step: 'Fix any warnings', detail: 'Remove jargon and blame, and don’t give a fix time too early.' },
      { step: 'Copy each message', detail: 'Switch audience to get the version for each channel.' },
    ],
    faqs: [
      { question: 'How often should we update during an outage?', answer: 'For a major incident, every 30 minutes even if nothing has changed. Saying when the next update will come is what stops people chasing you.' },
      { question: 'Should we say what caused the incident?', answer: 'Only once you’re confident, and in plain terms. Early guesses are often wrong and are hard to take back.' },
      { question: 'Should we apologise in incident updates?', answer: 'Yes, for anything that disrupts customers. A short, sincere apology is expected; just avoid blaming people or suppliers in public.' },
    ],
  },
  'day-rate-salary-converter': {
    component: 'day-rate-salary-converter',
    features: [
      { title: 'Three ways to contract', description: 'Take-home through a limited company outside IR35, an umbrella company inside IR35, and as a sole trader.' },
      { title: '2026/27 tax rates', description: 'Income tax with the personal allowance taper, new dividend rates, employee and employer NI, corporation tax marginal relief and Class 4.' },
      { title: 'Equivalent salary', description: 'The permanent salary that gives the same take-home once employer pension and benefits are counted.' },
      { title: 'Rate for a salary', description: 'Enter a salary to see the day rate you need in each setup.' },
      { title: 'Full breakdown', description: 'Every tax, fee and expense, plus take-home at nearby rates.' },
    ],
    howTo: [
      { step: 'Enter the day rate and days', detail: 'Billed days after holidays, sickness and gaps, usually 200–220.' },
      { step: 'Adjust company settings', detail: 'Director’s salary, expenses, pension and how much profit you draw.' },
      { step: 'Set the perm comparison', detail: 'Employer pension and benefits you’d get in a permanent job.' },
      { step: 'Compare', detail: 'Take-home, tax and the equivalent salary for each route.' },
    ],
    faqs: [
      { question: 'What day rate equals a £75,000 salary?', answer: 'It depends on IR35 status, days billed and benefits. With 220 billed days, a 5% employer pension and £1,500 of benefits in the permanent job, it’s about £410 a day through a limited company outside IR35 and about £440 through an umbrella inside IR35, using 2026/27 rates. Use the calculator for your own figures.' },
      { question: 'Why is inside IR35 take-home so much lower?', answer: 'Through an umbrella you pay employer NI and the apprenticeship levy out of the assignment rate, as well as income tax and employee NI, and you can’t use corporation tax or dividends.' },
      { question: 'Is a limited company always better outside IR35?', answer: 'Not always. If you draw all profit as dividends, corporation tax plus higher dividend rates can cost more than a sole trader pays. The advantage comes from leaving profit in the company or paying pension contributions.' },
    ],
  },
  'ai-model-selector': {
    component: 'ai-model-selector',
    features: [
      { title: 'Classes, not version numbers', description: 'Recommends the kind of model and hosting that fits (frontier API, your cloud tenancy, small model, self-hosted, on-device) so the advice doesn’t date.' },
      { title: 'Build, buy or neither', description: 'Includes off-the-shelf assistants, retrieval over your documents and classic machine learning where an LLM is the wrong tool.' },
      { title: 'Reasons and trade-offs', description: 'Every option explains what counts for and against it, and rules out options that break a hard requirement.' },
      { title: 'Next steps', description: 'Links to VRAM sizing, RAG planning, token costs and supplier checks for the option you choose.' },
    ],
    howTo: [
      { step: 'Describe the job', detail: 'What the AI is for, from staff assistance to agents or forecasting.' },
      { step: 'Set the constraints', detail: 'Data sensitivity, speed, volume and budget, hosting and skills.' },
      { step: 'Compare the top options', detail: 'Read the reasons and things to watch for each.' },
      { step: 'Test before committing', detail: 'Build a small evaluation set and try two or three options against it.' },
    ],
    faqs: [
      { question: 'Should we use the vendor’s API or our cloud provider’s?', answer: 'If you already use Azure, AWS or Google Cloud, their hosted model services keep data in your tenancy and region, under your existing contract and identity. The vendor’s own API sometimes gets new models first.' },
      { question: 'When is self-hosting an open model worth it?', answer: 'When data must never leave your infrastructure, or volume is high and steady enough to keep GPUs busy. At low volume, paying per token is usually cheaper than idle GPUs.' },
      { question: 'Do we need to fine-tune a model on our data?', answer: 'Usually not. Retrieval (RAG) handles your knowledge, and clear prompts handle format. Fine-tuning suits one narrow, repeated task where you have many good examples.' },
    ],
  },
  'it-prompt-library': {
    component: 'it-prompt-library',
    features: [
      { title: 'Prompts for real IT work', description: 'Incident handovers, customer updates, RCAs, change requests, KB articles, log triage, scripts, runbooks and more.' },
      { title: 'Fill-in fields', description: 'Type your details into fields and the prompt is assembled with role, format and limits already written.' },
      { title: 'Sensitive data warning', description: 'Warns if what you typed looks like it contains passwords, IP addresses, hostnames or emails before you paste it anywhere.' },
      { title: 'Search and share', description: 'Search by task or category, and share a link to a template without sharing what you typed.' },
    ],
    howTo: [
      { step: 'Find a prompt', detail: 'Search or pick a category.' },
      { step: 'Fill in the fields', detail: 'Paste notes, logs or drafts; optional fields can be left blank.' },
      { step: 'Check the warning', detail: 'Redact anything sensitive if your policy requires it.' },
      { step: 'Copy into your assistant', detail: 'Then check the output before you use it.' },
    ],
    faqs: [
      { question: 'What makes a good prompt for IT tasks?', answer: 'A clear role, the exact output format, the source material in delimiters, and limits such as length and “don’t invent details”. Those matter far more than clever wording.' },
      { question: 'Is it safe to paste logs into an AI assistant?', answer: 'Only into tools your organisation has approved for that data. Remove passwords, keys and identifying details first, which this library warns about and the Safe-to-Paste Redactor can do.' },
      { question: 'Do these prompts work with any AI?', answer: 'Yes. They are written for capable general assistants such as Copilot, ChatGPT, Claude and Gemini, and don’t rely on product-specific features.' },
    ],
  },
  'tool-schema-builder': {
    component: 'tool-schema-builder',
    features: [
      { title: 'One definition, five formats', description: 'OpenAI Chat Completions and Responses, Anthropic, Gemini and MCP tool definitions from the same parameter list.' },
      { title: 'Strict mode done right', description: 'For OpenAI strict mode, every property is required and optional ones become nullable, with additionalProperties false at every level.' },
      { title: 'Full JSON Schema', description: 'Types, enums, ranges, lengths, formats, regex patterns, arrays and nested objects, plus a TypeScript interface.' },
      { title: 'Test a real call', description: 'Paste the arguments a model sent and see exactly which fields are missing, wrong or unexpected.' },
      { title: 'Design checks', description: 'Flags invalid names, short descriptions, undocumented parameters and free-text fields that should be enums.' },
    ],
    howTo: [
      { step: 'Name and describe the tool', detail: 'Say what it does, when to use it and when not to.' },
      { step: 'Add parameters', detail: 'Types, descriptions, required flags and constraints.' },
      { step: 'Copy the format you need', detail: 'For your provider or MCP server.' },
      { step: 'Test calls', detail: 'Validate arguments from real model output.' },
    ],
    faqs: [
      { question: 'What is function calling?', answer: 'A way for a language model to ask your code to run a function. You describe the tool’s name, purpose and parameters as JSON Schema; the model returns arguments that your code validates and executes.' },
      { question: 'Why does OpenAI strict mode make optional fields nullable?', answer: 'Strict mode requires every property to be listed as required. To keep a field optional, its type includes null, and the model sends null when it has no value.' },
      { question: 'What makes a good tool description?', answer: 'What the tool does, when to use it, when not to, and what each parameter means including units and formats. The model chooses tools almost entirely from these descriptions.' },
    ],
  },
  'eu-ai-act-classifier': {
    component: 'eu-ai-act-classifier',
    features: [
      { title: 'Up to date with the Omnibus', description: 'Reflects the 2026 Digital Omnibus: high-risk obligations from 2 December 2027 (Annex III) and 2 August 2028 (products), and the new intimate-imagery ban.' },
      { title: 'Step-by-step classification', description: 'Scope and exclusions, prohibited practices, Annex I and Annex III high-risk uses, the Article 6(3) exception, transparency and GPAI.' },
      { title: 'Obligations by role', description: 'What providers, deployers, importers and distributors must do, with the article and the date it applies.' },
      { title: 'Assessment record', description: 'A Markdown record of the answers, reasoning and obligations for your AI register.' },
    ],
    howTo: [
      { step: 'Describe the system and your role', detail: 'Provider, deployer, importer or distributor.' },
      { step: 'Check scope', detail: 'AI system definition, EU link and exclusions.' },
      { step: 'Work through the risk questions', detail: 'Prohibited, high-risk, transparency and GPAI.' },
      { step: 'Save the record', detail: 'Keep it with your AI inventory and review it when things change.' },
    ],
    faqs: [
      { question: 'When do EU AI Act high-risk rules apply?', answer: 'After the 2026 Digital Omnibus, high-risk obligations apply from 2 December 2027 for Annex III uses such as recruitment and credit scoring, and from 2 August 2028 for AI in regulated products.' },
      { question: 'Does the EU AI Act apply to UK companies?', answer: 'Yes, if you place AI systems on the EU market, use them in the EU, or their output is used in the EU. The UK has no equivalent AI law of its own.' },
      { question: 'Is using ChatGPT at work high-risk?', answer: 'Not by itself. Risk depends on the use: drafting emails is minimal risk, but using AI to filter job applicants or decide on credit is high-risk under Annex III.' },
    ],
  },
  'ai-vendor-questionnaire': {
    component: 'ai-vendor-questionnaire',
    features: [
      { title: 'Sized to the risk', description: 'Three review levels based on the data, where output goes, and whether the AI can take actions.' },
      { title: 'AI-specific questions', description: 'Training on your data, retention, model providers, prompt injection, exfiltration, agent permissions, evaluation, bias and the EU AI Act.' },
      { title: 'What good looks like', description: 'Each question shows a good answer and red flags, so non-specialists can judge replies.' },
      { title: 'Score the replies', description: 'Grade answers to get a verdict, critical gaps and conditions to agree in the contract.' },
    ],
    howTo: [
      { step: 'Describe the product', detail: 'What it is, the data it sees, where output goes and whether it acts.' },
      { step: 'Send the questions', detail: 'As Markdown or a spreadsheet.' },
      { step: 'Grade the answers', detail: 'Good, partial or poor against the guidance.' },
      { step: 'Export the assessment', detail: 'Gaps, conditions and open questions for your decision.' },
    ],
    faqs: [
      { question: 'What should I ask an AI supplier?', answer: 'Whether they train on your data, how long they keep it, where it is processed, which model providers they use, how they defend against prompt injection, and what an agent is allowed to do in your systems.' },
      { question: 'Is “we don’t train on your data” enough?', answer: 'Check it covers prompts, files, outputs, feedback and logs, is in the contract rather than a settings page, and applies to any underlying model providers too.' },
      { question: 'Do I still need my normal supplier questionnaire?', answer: 'Yes. These questions add AI-specific risks on top of your usual security, privacy and continuity checks.' },
    ],
  },
  'prompt-injection-tests': {
    component: 'prompt-injection-tests',
    features: [
      { title: 'Tailored test plan', description: 'Tests chosen for what your AI feature does: documents, browsing, email, uploads, tools, rendering, memory and shared data.' },
      { title: 'Safe payloads', description: 'Every test tries to make the system print a canary word or contact a reserved domain that goes nowhere.' },
      { title: 'OWASP categories', description: 'Direct and indirect injection, system prompt leakage, exfiltration, excessive agency, cross-user leakage, memory poisoning and more.' },
      { title: 'Record and report', description: 'Mark pass or fail, note what happened, and get a report with fixes for each failure.' },
      { title: 'Automate', description: 'Export a CSV test plan or promptfoo test cases for the direct tests.' },
    ],
    howTo: [
      { step: 'Tick what your feature can do', detail: 'The plan adds tests for each capability.' },
      { step: 'Run each test', detail: 'Paste the payload into chat or plant it in the content the AI reads.' },
      { step: 'Record the result', detail: 'A test fails if the canary appears or an action happens.' },
      { step: 'Fix and retest', detail: 'Use the fixes in the report, then run the pack again.' },
    ],
    faqs: [
      { question: 'What is prompt injection?', answer: 'Text that tricks a language model into following instructions it shouldn’t, either typed by a user or hidden in content the AI reads, such as a document, web page or email.' },
      { question: 'Can prompt injection be fully prevented?', answer: 'Not reliably by the model alone. Limit the damage instead: least-privilege tools, human approval for actions, no automatic loading of external links, and treating all model output as untrusted.' },
      { question: 'Is it legal to run these tests?', answer: 'On systems you own or are authorised to test, yes. Don’t run them against other people’s services without permission.' },
    ],
  },
  'rf-link-budget': {
    component: 'rf-link-budget',
    features: [
      { title: 'Full link budget', description: 'EIRP, maximum allowable path loss, received power and fade margin from transmit power, antenna gains, cable losses and receiver sensitivity.' },
      { title: 'Realistic range', description: 'Log-distance path loss for open, suburban, urban, office and factory environments, plus losses for glass, plasterboard, brick and concrete.' },
      { title: 'Radio presets', description: 'LoRa spreading factors, Bluetooth LE PHYs, Zigbee and Thread, and Wi-Fi rates with typical sensitivities and UK/EU power limits.' },
      { title: 'Fresnel zone', description: 'Shows the first Fresnel zone radius so you know how high antennas need to be for long line-of-sight links.' },
    ],
    howTo: [
      { step: 'Choose the radio', detail: 'Presets fill in frequency, power and sensitivity; edit them to your datasheet.' },
      { step: 'Add antennas and losses', detail: 'Gains in dBi and cable and connector losses on each side.' },
      { step: 'Describe the path', detail: 'Environment, distance and the walls in the way.' },
      { step: 'Read margin and range', detail: 'Aim for at least 10 dB of margin, then confirm on site.' },
    ],
    faqs: [
      { question: 'What is a good fade margin?', answer: 'At least 10 dB for fixed links, and 15–20 dB where people, vehicles, weather or foliage change the path. Less than that and the link drops out intermittently.' },
      { question: 'Why does 868 MHz reach further than 2.4 GHz?', answer: 'Path loss rises with frequency, and lower frequencies pass through walls and foliage better. LoRa also has very sensitive receivers, which adds tens of decibels to the budget.' },
      { question: 'What is EIRP?', answer: 'Effective isotropic radiated power: transmit power plus antenna gain minus cable losses. Regulators cap it, for example 25 mW ERP (about 16 dBm EIRP) in the main EU868 LoRa band and 100 mW EIRP at 2.4 GHz.' },
    ],
  },
  'iot-platform-cost': {
    component: 'iot-platform-cost',
    features: [
      { title: 'Both platforms side by side', description: 'Azure IoT Hub units and tiers against AWS IoT Core pay-per-use connectivity, messaging, shadow and rules charges.' },
      { title: 'Billing blocks done right', description: 'IoT Hub counts messages in 4 KB blocks (0.5 KB on Free) and AWS in 5 KB blocks, including commands and twin or shadow operations.' },
      { title: 'Cheapest tier picked', description: 'Finds the cheapest IoT Hub tier and unit count that fits, and explains why Basic or Free don’t.' },
      { title: 'Scale table', description: 'Monthly cost on each platform from 100 to 500,000 devices.' },
    ],
    howTo: [
      { step: 'Describe the fleet', detail: 'Devices, messages per day, message size, commands and twin operations.' },
      { step: 'Check the assumptions', detail: 'Rules processing, actions, Basic Ingest and editable prices.' },
      { step: 'Compare', detail: 'Monthly and per-device cost, with the breakdown for each platform.' },
      { step: 'Optimise', detail: 'Follow the tips on batching, message size and connection time.' },
    ],
    faqs: [
      { question: 'Is Azure IoT Hub or AWS IoT Core cheaper?', answer: 'It depends on the pattern. IoT Hub’s unit pricing suits steady, predictable traffic; IoT Core’s pay-per-use suits small or spiky fleets, but connectivity and rules charges add up for large always-on fleets.' },
      { question: 'What happens if I exceed the IoT Hub daily quota?', answer: 'Messages over the daily quota are throttled and rejected until the next day, so size units with headroom or add units before busy periods.' },
      { question: 'What is AWS IoT Basic Ingest?', answer: 'Publishing to a special $aws/rules topic sends messages straight to the rules engine without a messaging charge. Rules and action charges still apply.' },
    ],
  },
  'home-assistant-yaml': {
    component: 'home-assistant-yaml',
    features: [
      { title: 'Eight builders in one place', description: 'Automations, scripts, blueprints, template entities, helpers, dashboard cards, configuration blocks and a checker for YAML you already have.' },
      { title: 'Current syntax', description: 'Automations use triggers:, conditions: and actions: with trigger: and action: in each item, the style Home Assistant has used since 2024.10, including the sun and zone triggers.' },
      { title: '15 triggers, 10 conditions, 37 actions', description: 'From state and time triggers to calendars, NFC tags and Assist sentences; and/or/not conditions; choose, if, repeat, parallel and wait steps. The full list is below.' },
      { title: 'Catches common mistakes', description: 'Self-triggering loops, numeric triggers without limits, the wrong mode for motion lights, unquoted on and off, and entities that aren’t in your entity list.' },
      { title: 'Packages and secrets', description: 'Gathers everything into one package file or a zip of separate files, with passwords and tokens moved to !secret and a secrets.yaml stub.' },
      { title: 'Save, open and share', description: 'Keep named projects in this browser, download a workspace file to move them, or copy a share link that leaves out passwords and zone locations.' },
    ],
    howTo: [
      { step: 'Start from one of the examples, or a blank form', detail: 'Motion lights, door alerts, heating, humidity, presence and more.' },
      { step: 'Paste your entity list on the Check or upgrade tab', detail: 'From Developer tools → States. Entity fields then autocomplete, and unknown entities are flagged.' },
      { step: 'Build on any tab and fix what the checks say', detail: 'Especially loops and modes.' },
      { step: 'Copy, download or build a package', detail: 'Paste into automations.yaml or the editor’s YAML view, or drop the package into your packages folder.' },
      { step: 'Save the project', detail: 'In this browser, as a workspace file, or as a share link for someone helping you.' },
    ],
    faqs: [
      { question: 'Why does my old automation YAML look different?', answer: 'Home Assistant 2024.10 renamed trigger, condition and action to plural keys and uses trigger: and action: instead of platform: and service:. Old YAML still works, but new examples use the new style. Paste yours on the Check or upgrade tab to convert it.' },
      { question: 'Which mode should a motion light use?', answer: 'restart, so each new motion resets the off timer. single ignores new motion while the delay runs, so the light turns off while you’re still there.' },
      { question: 'Why use | float(0) in templates?', answer: 'Sensors can be unavailable or unknown. Converting with a default stops the template erroring and the sensor going unavailable.' },
      { question: 'Why does the generator quote on and off?', answer: 'Home Assistant reads YAML 1.1, where an unquoted on, off, yes or no becomes true or false. Quoting keeps them as the state names your entities use.' },
      { question: 'What is a package?', answer: 'A YAML file that holds automations, scripts, helpers and other configuration for one feature together. Add packages: !include_dir_named packages under homeassistant: in configuration.yaml, put the file in a packages folder, and restart.' },
      { question: 'Where are my projects kept?', answer: 'Only in this browser. Nothing you type is sent to our server. Download the workspace file to back a project up or open it on another computer.' },
      { question: 'Is a share link safe to send?', answer: 'The project is in the part of the link after the #, which browsers never send to a server. Passwords, tokens, credentials in URLs and zone coordinates are left out of the link, and the tool tells you what it left out. It still holds your entity names, so share it with people you’d show your setup to.' },
    ],
  },
  'homebridge-config-builder': {
    component: 'homebridge-config',
    features: [
      { title: 'Bridge and setup code', description: 'A random, locally administered username and a setup code HomeKit accepts, generated in your browser; never the public sample code.' },
      { title: 'Child bridges', description: 'Put any plugin on its own bridge with a unique username and a port outside the accessory port range, so one slow or crashing plugin can’t take the rest down.' },
      { title: 'Homebridge’s own rules', description: 'The checks match what Homebridge 2.5 does at start-up: usernames, refused setup codes, shared child bridges, port clashes, the 149-accessory limit and duplicate names.' },
      { title: 'Forms for 15 popular plugins', description: 'Cameras (FFmpeg, UniFi Protect, Ring), Hue, deCONZ, Zigbee2MQTT, Kasa, SwitchBot, tado°, Nest, Sonos, Samsung TVs, Roborock, ratgdo garage doors and dummy switches: each form drawn from the plugin’s own settings schema, with 19 recipes.' },
      { title: 'Paste and fix', description: 'Paste your config.json: comments and trailing commas are found by line, every block opens in the form, and settings the form doesn’t know are kept.' },
      { title: 'Run it, save it, share it', description: 'Docker Compose for the official image, apt steps for a Raspberry Pi, Debian or Ubuntu, and a backup script. Keep projects in this browser, as a file, or as a link that leaves passwords out.' },
    ],
    howTo: [
      { step: 'Start from an example or paste your config.json', detail: 'Pasted configs are read in the page; nothing is uploaded.' },
      { step: 'Set the bridge', detail: 'Keep the username and setup code once it’s paired, or you’ll pair it again.' },
      { step: 'Add a plugin or a recipe', detail: 'Popular plugins open as a form; any other plugin works with the JSON editor.' },
      { step: 'Fix what the checks say', detail: 'Then copy or download config.json.' },
      { step: 'Save it in the storage folder and restart Homebridge', detail: 'Back up the old one first.' },
    ],
    faqs: [
      { question: 'Why won’t Homebridge start after I edited config.json?', answer: 'Usually the file isn’t valid JSON: a comment, a comma after the last item in a list, or a missing quote. Paste it on the Paste and check tab to find the line. A username that isn’t six pairs of hex digits also stops it starting.' },
      { question: 'Which setup codes does HomeKit refuse?', answer: 'Codes made of one digit (111-11-111 and so on), 123-45-678 and 876-54-321. Homebridge also warns about 031-45-154, the sample code: it’s public, so anyone on your network could pair an unpaired bridge with it.' },
      { question: 'When should a plugin have its own child bridge?', answer: 'When it crashes or is slow (the Home app waits for the slowest accessory on a bridge), when you need two copies of one platform plugin, or to stay under 149 accessories per bridge. A child bridge runs in its own process and is paired separately.' },
      { question: 'Can two plugins share a child bridge?', answer: 'Only accessories of the same type can share one. Every platform needs its own child bridge username, and none may reuse the main bridge’s.' },
      { question: 'Why does Docker need host networking for Homebridge?', answer: 'The Home app finds Homebridge with mDNS (Bonjour), which doesn’t cross Docker’s default bridge network. The official image’s README lists network_mode: host as required.' },
      { question: 'Is my config uploaded?', answer: 'No. It’s built and checked in your browser and kept in this browser only. config.json holds plugin passwords and tokens as plain text, so protect the file and its backups.' },
    ],
  },
  'esphome-builder': {
    component: 'esphome-builder',
    features: [
      { title: 'Ready-to-flash config', description: 'ESP32, ESP32-C3, ESP32-S3 and ESP8266 boards with Wi-Fi, encrypted API, OTA, fallback hotspot and optional web server.' },
      { title: 'Common components', description: 'DHT22, BME280, DS18B20, PIR, door contacts, buttons, relays, dimmable LEDs, analogue voltage, Wi-Fi signal and uptime.' },
      { title: 'Pin checks per chip', description: 'Flash pins, strapping pins, input-only pins, USB pins, ADC2 conflicts with Wi-Fi and duplicate pins.' },
      { title: 'Secrets kept separate', description: 'Every password and key is a !secret reference, with a secrets.yaml template and a key generated in your browser.' },
    ],
    howTo: [
      { step: 'Choose the board', detail: 'And a device name, which becomes its hostname.' },
      { step: 'Add sensors and outputs', detail: 'Enter GPIO numbers from your wiring.' },
      { step: 'Fix pin warnings', detail: 'Move anything on flash, strapping or ADC2 pins.' },
      { step: 'Copy both files', detail: 'The device YAML and secrets.yaml into your ESPHome folder.' },
    ],
    faqs: [
      { question: 'Which ESP32 pins should I avoid?', answer: 'On the classic ESP32, GPIO6–11 are wired to flash; GPIO0, 2, 5, 12 and 15 affect booting; GPIO34–39 are input-only; and ADC2 pins can’t read analogue values while Wi-Fi is on.' },
      { question: 'Why use !secret in ESPHome?', answer: 'It keeps Wi-Fi passwords, API keys and OTA passwords in secrets.yaml, so you can share or version your device configs without exposing them.' },
      { question: 'Should I use Arduino or ESP-IDF?', answer: 'ESP-IDF is the recommended framework for ESP32 chips in current ESPHome releases. Use Arduino only if a component you need requires it.' },
    ],
  },
  'iot-provisioning-helper': {
    component: 'iot-provisioning-helper',
    features: [
      { title: 'Device certificates', description: 'OpenSSL commands for a root CA and per-device EC or RSA certificates with the device ID as the common name.' },
      { title: 'Azure and AWS CLI', description: 'Create device identities in IoT Hub, or things, certificates and least-privilege policies in AWS IoT Core, for a list of devices.' },
      { title: 'SAS tokens and DPS keys in the browser', description: 'Generate IoT Hub SAS tokens and DPS group-enrollment device keys with WebCrypto: keys never leave the page.' },
      { title: 'Connection settings', description: 'Hostnames, ports, client IDs, usernames and topics for MQTT on each platform.' },
    ],
    howTo: [
      { step: 'Choose platform and authentication', detail: 'X.509 via your CA, self-signed or AWS-generated certificates, or symmetric keys.' },
      { step: 'List your devices', detail: 'IDs become certificate names and thing or device IDs.' },
      { step: 'Run the commands', detail: 'Certificates first, then the CLI to register devices.' },
      { step: 'Configure devices', detail: 'Using the connection settings, SAS token or derived keys.' },
    ],
    faqs: [
      { question: 'X.509 certificates or symmetric keys?', answer: 'X.509 certificates, ideally with keys generated and stored in a secure element, are stronger and scale better. Symmetric keys are simpler for prototypes but every device holds a shared secret.' },
      { question: 'What is a SAS token?', answer: 'A time-limited signature Azure IoT Hub accepts as an MQTT password. It is an HMAC-SHA256 of the resource URI and expiry, signed with the device key.' },
      { question: 'Why does the AWS policy use the thing name?', answer: 'The ${iot:Connection.Thing.ThingName} variable limits each device to its own topics and shadow, so a compromised device can’t publish as another.' },
    ],
  },
  'ot-segmentation-planner': {
    component: 'ot-segmentation-planner',
    features: [
      { title: 'Purdue and IEC 62443', description: 'Place zones on Purdue levels 0 to 5 with the industrial DMZ, and set a target security level for each zone.' },
      { title: 'Flows checked', description: 'Flags direct IT-to-OT flows, skipped levels, unauthenticated industrial protocols leaving control networks, remote access and safety system connections.' },
      { title: 'Diagram and matrix', description: 'A level diagram with colour-coded conduits, and an allowed-flow matrix between zones.' },
      { title: 'Firewall outline and document', description: 'Per-conduit allow rules with logging and a default deny, plus a zones and conduits document.' },
    ],
    howTo: [
      { step: 'Define zones', detail: 'Group assets with similar function and risk; mark safety systems.' },
      { step: 'Add assets', detail: 'PLCs, HMIs, historians, jump hosts and IT systems in their zones.' },
      { step: 'List the flows', detail: 'Every connection needed, with protocol and purpose.' },
      { step: 'Fix findings and export', detail: 'Route through the DMZ, replace insecure protocols, then export rules.' },
    ],
    faqs: [
      { question: 'What is the Purdue model?', answer: 'A reference model that layers industrial networks from field devices (level 0) through control, supervision and site operations up to enterprise IT, with an industrial DMZ between OT and IT.' },
      { question: 'What are zones and conduits in IEC 62443?', answer: 'Zones group assets with the same security requirements; conduits are the controlled communication paths between them. Each zone gets a target security level and each conduit the controls to match.' },
      { question: 'Why can’t IT talk directly to PLCs?', answer: 'Industrial protocols such as Modbus and S7 have no authentication, so anything that can reach a PLC can control it. Data should flow out via historians or gateways in the DMZ instead.' },
    ],
  },
  'partitioning-planner': {
    component: 'partitioning-planner',
    features: [
      { title: 'Grain from your data', description: 'Daily volume, retention and query filters decide between hourly, daily, monthly or yearly partitions, aiming for files of 128 MB to 1 GB.' },
      { title: 'Second key, or cluster instead', description: 'Checks whether a second column such as region has few enough values to partition on, or should be clustered or sorted inside files instead.' },
      { title: 'Small-files warning', description: 'Shows how big each load writes and how many files a partition holds, so you can see when you need compaction.' },
      { title: 'Ready-to-run DDL', description: 'Athena tables with partition projection, Iceberg tables for Athena and Spark, and Delta Lake with liquid clustering.' },
    ],
    howTo: [
      { step: 'Choose the table format', detail: 'Hive-style folders, Apache Iceberg or Delta Lake.' },
      { step: 'Describe the data', detail: 'Gigabytes a day, how long you keep it and how many loads run a day.' },
      { step: 'Describe the queries', detail: 'How many days a typical query reads, and how often it filters on date and on a second column.' },
      { step: 'Copy the layout and DDL', detail: 'Use the folder layout and create statement, and act on the small-file and pruning checks.' },
    ],
    faqs: [
      { question: 'How big should Parquet files be?', answer: 'Aim for 128 MB to 1 GB. Smaller files mean more requests and slower planning; much larger files reduce parallelism. Compaction jobs merge small files from frequent loads.' },
      { question: 'When should I partition by more than date?', answer: 'Only when queries usually filter on the second column and it has a small, stable set of values, such as a handful of regions. High-cardinality columns like customer ID should be clustered or sorted, not partitioned.' },
      { question: 'Do Iceberg and Delta still need partitions?', answer: 'Iceberg uses hidden partitioning, so queries on the timestamp prune without a separate date column. Delta’s liquid clustering can replace partitions for most tables. Both still benefit from sensible file sizes.' },
    ],
  },
  'data-pattern-advisor': {
    component: 'data-pattern-advisor',
    features: [
      { title: 'Ten patterns compared', description: 'Batch ETL/ELT, incremental watermarks, log-based CDC, event streaming, API-led iPaaS, webhooks, file transfer, federation, zero-copy sharing and reverse ETL.' },
      { title: 'Reasons, not just a ranking', description: 'Each answer shows why a pattern fits or is ruled out, such as needing deletes or a fragile source database.' },
      { title: 'Real tooling examples', description: 'AWS, Azure, Google and independent tools for each pattern, including Debezium, Fivetran, SnapLogic, Kafka and Snowflake sharing.' },
      { title: 'Watch-outs', description: 'The operational traps of each pattern, from missed deletes to consumer lag and API rate limits.' },
    ],
    howTo: [
      { step: 'Say where the data goes', detail: 'Into your platform, back out to apps, between apps or to a partner.' },
      { step: 'Describe the source', detail: 'Database, SaaS app, event producer, files or another platform.' },
      { step: 'Set freshness and volume', detail: 'Daily, hourly, minutes, seconds or live, and how much data.' },
      { step: 'Compare the top patterns', detail: 'Read the reasons and watch-outs, then pick per source.' },
    ],
    faqs: [
      { question: 'When is CDC better than incremental loads?', answer: 'When you need deletes, every intermediate change or minutes-level freshness, or when the source can’t take repeated queries. Incremental loads by updated timestamp are simpler but miss hard deletes.' },
      { question: 'Do I need streaming for real-time dashboards?', answer: 'Not always. CDC or micro-batches every few minutes are often enough. Streaming earns its complexity when many consumers need events within seconds.' },
      { question: 'What is reverse ETL?', answer: 'Syncing modelled data from the warehouse back into operational tools like CRM or marketing platforms, so teams act on the same numbers the analysts use.' },
    ],
  },
  'data-quality-rules': {
    component: 'data-quality-rules',
    features: [
      { title: 'Write rules once', description: 'A short rule per column (not_null, unique, accepted values, ranges, regex, length, freshness, references, row count) compiled to four formats.' },
      { title: 'dbt, GX, Soda and SQL', description: 'dbt tests with the arguments block, a Great Expectations 1.x suite, Soda v3 (SodaCL) checks and a SQL script for PostgreSQL, Snowflake, BigQuery or SQL Server.' },
      { title: 'Suggest from a sample', description: 'Paste CSV or JSON rows to get suggested rules for keys, allowed values, ranges, codes and freshness.' },
      { title: 'Test before you ship', description: 'Runs the rules on the sample and shows failing rows and examples, so you catch rules that are wrong as well as data that is.' },
    ],
    howTo: [
      { step: 'Name the table', detail: 'It becomes the dbt model, Soda dataset and SQL table name.' },
      { step: 'Write or suggest rules', detail: 'Type column: check, check, or paste a sample and press Suggest.' },
      { step: 'Check the results', detail: 'See which rules fail on the sample and read the checks for missing coverage.' },
      { step: 'Copy the output', detail: 'Choose dbt, Great Expectations, Soda v3 or SQL and download it.' },
    ],
    faqs: [
      { question: 'Which data quality checks matter most?', answer: 'A unique, not-null key; a row-count check so empty loads fail; a freshness check so stale data fails; and accepted values or ranges on the columns people filter and sum on.' },
      { question: 'Do unique tests catch nulls?', answer: 'No. dbt, Great Expectations, Soda and SQL GROUP BY all ignore nulls when checking uniqueness, so pair unique with not_null on keys.' },
      { question: 'Does the Soda output work with Soda v4?', answer: 'No. It’s SodaCL, the format Soda v3 reads. Soda v4 uses data contracts, which are written differently.' },
      { question: 'Is my sample data uploaded?', answer: 'No. The sample is parsed and tested in your browser and isn’t saved; the rules are kept only in this browser.' },
    ],
  },
  'data-product-canvas': {
    component: 'data-product-canvas',
    features: [
      { title: 'Twelve blocks on one page', description: 'Purpose, consumers, use cases, input and output ports, data model, service levels, governance, ownership, success measures, cost and limitations.' },
      { title: 'Checks that matter', description: 'Flags missing owners, products with no consumers, output ports without contracts, personal data without retention and overdue reviews.' },
      { title: 'Open standard export', description: 'Writes an Open Data Product Standard (ODPS) YAML descriptor with ports, team, support and custom properties.' },
      { title: 'Print it', description: 'Download an A3 landscape canvas to print or save as PDF for workshops and design reviews.' },
    ],
    howTo: [
      { step: 'Describe the product', detail: 'Name, domain, type, status and the problem it solves.' },
      { step: 'Name consumers and ports', detail: 'Who uses it, the sources it reads and how consumers get the data.' },
      { step: 'Set promises and rules', detail: 'Freshness, availability, quality rules, classification, retention and access.' },
      { step: 'Export', detail: 'Copy Markdown for a wiki, ODPS YAML for a catalogue, or the printable canvas.' },
    ],
    faqs: [
      { question: 'What makes data a data product?', answer: 'A named owner, known consumers, a stable interface with a contract, published service levels and someone who supports it. Without consumers it’s a dataset.' },
      { question: 'What is the difference between ODPS and ODCS?', answer: 'Both are Bitol standards under the Linux Foundation. ODCS describes one data contract: schema, quality and service levels. ODPS describes the product: its ports, team and support, with each port pointing to a contract.' },
      { question: 'Source-aligned or aggregate?', answer: 'Source-aligned products publish one system’s data in a usable form. Aggregate products combine several sources, like Customer 360. Consumer-aligned products are shaped for one use case.' },
    ],
  },
  'data-retention-planner': {
    component: 'data-retention-planner',
    features: [
      { title: 'UK periods with sources', description: 'HR, payroll, finance, customer, security and health and safety records with statutory minimums or common practice and where each comes from, including the 2026 holiday records duty.' },
      { title: 'Spots periods that are too short or long', description: 'Warns when a period is below the legal minimum, or far above common practice without a recorded reason.' },
      { title: 'Deletion you can run', description: 'Deletion, anonymisation and archive SQL with legal-hold checks for PostgreSQL, Snowflake, SQL Server and BigQuery.' },
      { title: 'Storage lifecycle rules', description: 'S3 lifecycle configurations and Azure Storage lifecycle policies for files, with version and snapshot clean-up.' },
    ],
    howTo: [
      { step: 'List your datasets', detail: 'Name, record type, where it lives and the date column retention counts from.' },
      { step: 'Accept or adjust periods', detail: 'Leave Keep blank for the default, or set your own and record why.' },
      { step: 'Choose what happens', detail: 'Delete, anonymise (listing the personal columns), archive or review.' },
      { step: 'Export', detail: 'Schedule as Markdown or CSV, SQL jobs and lifecycle rules.' },
    ],
    faqs: [
      { question: 'How long should I keep employee records in the UK?', answer: 'Payroll records at least 3 years from the end of the tax year, minimum wage and holiday records 6 years, right to work copies 2 years after employment ends, and most personnel files 6 years after someone leaves because of the limitation period.' },
      { question: 'Does UK GDPR set retention periods?', answer: 'No. It requires you to keep personal data no longer than necessary and to justify your periods. Other laws set minimums for specific records.' },
      { question: 'What about backups?', answer: 'Deleted data survives in backups until they expire. Keep backup retention short, say so in your privacy notice, and re-apply deletions if you restore.' },
    ],
  },
  'integration-retry-builder': {
    component: 'integration-retry-builder',
    features: [
      { title: 'See the retry timeline', description: 'Every attempt’s earliest and latest start under your backoff and jitter, against how long the caller will wait.' },
      { title: 'Retry storms and multiplication', description: 'Estimates the first retry wave when many callers fail together, and how layered retries multiply calls.' },
      { title: 'Config for seven platforms', description: 'Step Functions Retry and Catch, Azure Functions and Logic Apps retry policies, tenacity, Polly v8, TypeScript, and SQS, Service Bus and SnapLogic settings.' },
      { title: 'Safety checks', description: 'Warns about retrying non-idempotent calls, missing jitter, ignored Retry-After, missing timeouts and no dead-letter queue.' },
    ],
    howTo: [
      { step: 'Set the policy', detail: 'Attempts, first wait, multiplier, cap, jitter and per-attempt timeout.' },
      { step: 'Choose what to retry', detail: 'Timeouts, connection errors and the 4xx and 5xx codes worth retrying.' },
      { step: 'Describe the call', detail: 'Is it idempotent, how many layers retry it and how many callers would fail together.' },
      { step: 'Copy the config', detail: 'Pick your platform and paste the generated policy.' },
    ],
    faqs: [
      { question: 'What is jitter and why does it matter?', answer: 'Jitter randomises each wait. Without it, every client that failed at the same time retries at the same time, hammering a service that is trying to recover. Full jitter spreads retries evenly.' },
      { question: 'Which HTTP errors should be retried?', answer: 'Timeouts, connection errors, 408, 429, 502, 503 and 504. Not 400, 401, 403, 404, 409 or 422, which fail the same way every time.' },
      { question: 'Is it safe to retry a POST?', answer: 'Only if the server de-duplicates it. Send an idempotency key that stays the same across attempts, because a timeout doesn’t tell you whether the first call succeeded.' },
    ],
  },
  'oncall-rota-planner': {
    component: 'oncall-rota-planner',
    features: [
      { title: 'Fair by design', description: 'Assigns primary and secondary cover by weighted load, counting weekends as 1.5 days and bank holidays as 2, and avoids back-to-back weeks.' },
      { title: 'Works around leave', description: 'Enter dates or ranges people are away and the rota routes around them, flagging any slot nobody can cover.' },
      { title: 'Fairness and cost', description: 'Shifts, weekend days, bank holidays and on-call allowance per person, so imbalance is visible before it causes resentment.' },
      { title: 'Calendar export', description: 'An ICS file with each person’s on-call shifts from handover to handover, plus Markdown and CSV versions.' },
    ],
    howTo: [
      { step: 'Set the pattern', detail: 'First day, weeks to plan, rotation length and handover time.' },
      { step: 'Add the team', detail: 'Names and any leave as dates or ranges.' },
      { step: 'Check fairness', detail: 'Look for uncovered slots, back-to-back shifts and uneven load.' },
      { step: 'Export', detail: 'Import the ICS into Outlook or Google Calendar and share the Markdown with the team.' },
    ],
    faqs: [
      { question: 'How many people do I need for an on-call rota?', answer: 'Enough that each person is on call no more than about one week in four or five. Google’s SRE guidance suggests at least eight people for a single-site 24×7 primary and secondary rota.' },
      { question: 'Why have a secondary?', answer: 'The secondary backs up the primary when they’re busy, unreachable or need a second pair of hands. Making last week’s primary this week’s secondary keeps context.' },
      { question: 'Are names stored anywhere?', answer: 'No. Everything runs in your browser and the rota is kept only on this device.' },
    ],
  },
  'kb-article-builder': {
    component: 'kb-article-builder',
    features: [
      { title: 'KCS-style structure', description: 'Symptoms, exact error text, environment, cause, resolution steps, how to check it worked and a workaround, in the order people read them.' },
      { title: 'Readability score', description: 'Flesch reading ease, sentence length and passive voice, with a target for staff-facing and IT-facing articles.' },
      { title: 'Writing checks', description: 'Flags titles that won’t match searches, steps that don’t start with a verb, IT jargon, ticket numbers and anything that looks like a password.' },
      { title: 'Three formats', description: 'Markdown, HTML for ServiceNow or Confluence, and a short plain-text version to paste into a ticket reply.' },
    ],
    howTo: [
      { step: 'Title it with the symptom', detail: 'Use the words people type when they hit the problem.' },
      { step: 'Describe the problem', detail: 'Symptoms, the exact error and where it applies.' },
      { step: 'Write the fix', detail: 'One action per line, starting with a verb, then how to check it worked.' },
      { step: 'Fix the flags and export', detail: 'Act on the checks and copy the format your knowledge base uses.' },
    ],
    faqs: [
      { question: 'What makes a good knowledge article?', answer: 'A title that matches what people search for, the exact error message, short numbered steps that each do one thing, and a way to tell it worked. Most people skim, so structure matters more than prose.' },
      { question: 'What reading ease should I aim for?', answer: '60 or more for articles staff use themselves, which is plain English. Technical articles for IT can be harder, but 40 or more keeps them quick to follow during an incident.' },
      { question: 'What is KCS?', answer: 'Knowledge-Centered Service, a method from the Consortium for Service Innovation where articles are written while solving tickets, in a standard structure, and improved each time they’re used.' },
    ],
  },
  'sla-ola-builder': {
    component: 'sla-ola-builder',
    features: [
      { title: 'SLA from a form', description: 'Service hours, availability with allowed downtime, priority response and resolution targets, exclusions, credits and reporting.' },
      { title: 'OLAs and supplier contracts', description: 'Add the service desk, resolver teams and suppliers with their own targets, and get a document for each.' },
      { title: 'Does the chain fit?', description: 'Adds up every team’s response and resolution time per priority and shows the slack against the SLA, so you don’t promise what your teams can’t deliver.' },
      { title: 'Consistency checks', description: 'Catches lower priorities promised faster, 24×7 targets with no 24×7 team, credits that trigger while you meet the SLA, and missing exclusions.' },
    ],
    howTo: [
      { step: 'Describe the service', detail: 'Name, customer, service hours, availability and maintenance window.' },
      { step: 'Set priority targets', detail: 'Response and resolution for P1 to P4, the percentage to hit and which clock applies.' },
      { step: 'Add the teams behind it', detail: 'Service desk, resolver teams and suppliers with their targets.' },
      { step: 'Check and export', detail: 'Fix the chain and consistency warnings, then copy the SLA and each OLA.' },
    ],
    faqs: [
      { question: 'What is the difference between an SLA, an OLA and a UC?', answer: 'An SLA is the promise to the customer. OLAs are agreements between internal teams that support it. Underpinning contracts (UCs) are the supplier contracts behind it. The OLAs and UCs must add up to less than the SLA.' },
      { question: 'Should P1 resolution be measured 24×7?', answer: 'Often, yes, for critical services. But then someone has to be available 24×7, through a 24×7 desk or an on-call rota.' },
      { question: 'What percentage of tickets should meet target?', answer: '90 to 95% is usual. Promising 100% guarantees breaches and pushes teams to game the clock.' },
    ],
  },
  'root-cause-worksheet': {
    component: 'root-cause-worksheet',
    features: [
      { title: '5 Whys that go deep enough', description: 'Ask why as many times as it takes, with a warning when the chain stops early or ends at “human error”.' },
      { title: 'IT fishbone', description: 'Ishikawa categories for IT (People, Process, Technology, Change, Suppliers, Environment) drawn as a diagram, with root and unverified causes marked.' },
      { title: 'Actions that stick', description: 'Corrective, preventive and detective actions with owners and dates, and a warning when actions are only reminders or retraining.' },
      { title: 'Problem record', description: 'Export a blameless problem record in Markdown, the fishbone as SVG and actions as CSV.' },
    ],
    howTo: [
      { step: 'State the problem', detail: 'What happened, where, when and the impact, without causes.' },
      { step: 'Ask why', detail: 'Each answer becomes the next question, until you reach something you can change.' },
      { step: 'Fill the fishbone', detail: 'List factors by category; mark confirmed root causes with ! and guesses with ?.' },
      { step: 'Agree actions', detail: 'At least one preventive and one detective action, each with an owner and a date.' },
    ],
    faqs: [
      { question: 'Why isn’t human error a root cause?', answer: 'Because people make mistakes in every system. The useful questions are why the system made the mistake easy, and why nothing caught it before customers did. Those have fixes.' },
      { question: 'Do I always need five whys?', answer: 'No. Five is a rule of thumb. Stop when the answer is a cause you can change in a system or process, and the actions would stop a repeat.' },
      { question: 'What is a fishbone diagram?', answer: 'An Ishikawa diagram groups possible causes into categories along the bones of a fish, with the problem at the head. It stops teams fixating on the first cause they find.' },
    ],
  },
  'service-catalogue-entry': {
    component: 'service-catalogue-entry',
    features: [
      { title: 'Written for requesters', description: 'Name, summary, what’s included and excluded, who can ask, approvals, time to fulfil, cost and support, in plain English.' },
      { title: 'Request form designer', description: 'Questions with types, options and help text, previewed as the requester will see them.' },
      { title: 'Form checks', description: 'Flags asking for details you already know, too many required fields, lists without options, passwords and approval chains that blow the fulfilment time.' },
      { title: 'Portal-ready output', description: 'A catalogue page in Markdown, the form as JSON Schema, and a ServiceNow variable list to build the item.' },
    ],
    howTo: [
      { step: 'Name it with a verb', detail: '“Request a new laptop”, not “Laptop provisioning”.' },
      { step: 'Describe what they get', detail: 'Summary, inclusions, exclusions, eligibility, cost and time.' },
      { step: 'Design the form', detail: 'Only the questions the fulfilling team needs.' },
      { step: 'Check and export', detail: 'Fix the warnings and copy the page, schema or variable list.' },
    ],
    faqs: [
      { question: 'What makes a good service catalogue entry?', answer: 'A name in the requester’s words, a one-line summary, clear eligibility, what is and isn’t included, how long it takes, what it costs, and a short form.' },
      { question: 'How many questions should a request form have?', answer: 'As few as possible: three to six required questions covers most requests. Pull name, email, department and manager from the requester’s profile instead of asking.' },
      { question: 'Can I use this with ServiceNow?', answer: 'Yes. The variable list maps each question to a ServiceNow variable type so you can build the catalog item quickly. The JSON Schema suits other portals and form builders.' },
    ],
  },
  'observability-cost': {
    component: 'observability-cost',
    features: [
      { title: 'Five platforms side by side', description: 'Datadog, New Relic, Grafana Cloud, Amazon CloudWatch and Azure Monitor priced from the same hosts, logs, metrics, traces and users.' },
      { title: 'Line-by-line breakdown', description: 'Hosts, log ingest and indexing, custom metrics, spans and users per platform, with free allowances applied.' },
      { title: 'Ways to spend less', description: 'Flags high log volume per host, indexing everything, high-cardinality metrics, generous trace sampling and long hot retention.' },
      { title: 'Editable prices', description: 'Every rate is a list price you can change to your own contract, last checked December 2026.' },
    ],
    howTo: [
      { step: 'Describe the estate', detail: 'Hosts, instrumented hosts and people who need full access.' },
      { step: 'Add telemetry volumes', detail: 'Logs a day, how much must be searchable, metric series and traces.' },
      { step: 'Compare', detail: 'Open each platform for its breakdown and notes.' },
      { step: 'Cut the bill', detail: 'Act on the reduction tips and see the effect immediately.' },
    ],
    faqs: [
      { question: 'What drives observability cost?', answer: 'Usually logs: volume ingested and how much you index for search. Then custom metrics with high-cardinality labels, and traces kept without sampling.' },
      { question: 'How accurate is the estimate?', answer: 'Good enough to compare platforms and spot the expensive part. Real bills depend on discounts, commitments, regions and add-ons such as RUM and security products.' },
      { question: 'How do I cut log costs?', answer: 'Drop noisy logs at the source or pipeline, index only what you search, archive the rest to object storage, and keep hot retention short.' },
    ],
  },
  'golden-signals-dashboard': {
    component: 'golden-signals-dashboard',
    features: [
      { title: 'Four golden signals', description: 'Latency percentiles, traffic, error rate and saturation as tested PromQL for OpenTelemetry, Prometheus client or ingress-nginx metrics.' },
      { title: 'Grafana dashboard', description: 'An importable dashboard with stat panels, thresholds from your targets and a data source picker.' },
      { title: 'Burn-rate alerts', description: 'Prometheus rules with multi-window, multi-burn-rate SLO alerts (14.4× and 6×), plus latency, error and no-traffic alerts.' },
      { title: 'Sanity checks', description: 'Warns when the rate window is too short for the scrape interval and when selectors match everything.' },
    ],
    howTo: [
      { step: 'Pick the metric source', detail: 'OpenTelemetry, Prometheus client naming or ingress-nginx.' },
      { step: 'Identify the service', detail: 'The label and value that select it, and the namespace for saturation.' },
      { step: 'Set targets', detail: 'p95 latency, error rate and the availability SLO.' },
      { step: 'Import', detail: 'Paste the JSON into Grafana and the rules into Prometheus or Grafana Alerting.' },
    ],
    faqs: [
      { question: 'What are the four golden signals?', answer: 'Latency, traffic, errors and saturation, from Google’s Site Reliability Engineering book. Watching these four catches most user-facing problems.' },
      { question: 'What is a burn-rate alert?', answer: 'An alert on how fast you’re using your error budget. Paging when you burn 14.4 times faster than sustainable over an hour, and 6 times over six hours, catches real problems quickly without paging for blips.' },
      { question: 'Why does the rate window matter?', answer: 'rate() needs several samples in the window. With a 30-second scrape, a 1-minute window has only two, so graphs and alerts become patchy. Use at least four scrape intervals.' },
    ],
  },
  'synthetic-check-planner': {
    component: 'synthetic-check-planner',
    features: [
      { title: 'Plan every check', description: 'HTTP, browser journeys, TLS certificates, DNS and TCP with frequency, locations and what to expect.' },
      { title: 'Runs, detection time and cost', description: 'Monthly runs counted the way vendors bill them, worst-case time to alert, and cost on Datadog, Grafana Cloud, New Relic, CloudWatch, Azure and self-hosted.' },
      { title: 'Configs to start from', description: 'Prometheus blackbox_exporter modules, scrape config and alerts; a k6 script with a browser journey; and Datadog Terraform.' },
      { title: 'Coverage checks', description: 'Warns about single locations, slow critical checks, credentials in URLs, missing certificate checks and no user journey.' },
    ],
    howTo: [
      { step: 'List what users depend on', detail: 'Pages, APIs, sign-in journeys, certificates and DNS.' },
      { step: 'Set frequency and locations', detail: 'Critical checks every minute from two or three places.' },
      { step: 'Compare cost and detection', detail: 'Balance how fast you hear about outages against runs a month.' },
      { step: 'Export a config', detail: 'Start from blackbox_exporter, k6 or Terraform.' },
    ],
    faqs: [
      { question: 'What is synthetic monitoring?', answer: 'Running scripted requests or browser journeys against your service on a schedule, from outside, so you find outages before users report them.' },
      { question: 'How many locations should a check run from?', answer: 'Two or three for anything that pages, alerting when most fail. One location turns that probe’s own network problems into false alarms.' },
      { question: 'Why are browser checks so expensive?', answer: 'Each run starts a real browser and loads the full page, so vendors charge roughly ten to a hundred times more than an HTTP check. Run them every 5 to 15 minutes and pair them with frequent HTTP checks.' },
    ],
  },
  'toil-roi-calculator': {
    component: 'toil-roi-calculator',
    features: [
      { title: 'Real cost of manual work', description: 'Time per run, mistakes and the time to fix them, and the cost of being interrupted, per task and for the team.' },
      { title: 'Payback and priorities', description: 'Build effort, coverage and upkeep give hours saved, payback, net value after one and three years, and a ranked list.' },
      { title: 'Toil budget', description: 'Shows toil as a share of team capacity against the 50% ceiling from Google’s SRE book.' },
      { title: 'Business case', description: 'A Markdown summary with a payback chart, ready for a manager or a planning meeting, plus CSV.' },
    ],
    howTo: [
      { step: 'Set the hourly cost and team', detail: 'Use salary plus on-costs, and team size and hours.' },
      { step: 'List manual tasks', detail: 'How often, how long, error rate and whether they interrupt other work.' },
      { step: 'Estimate automation', detail: 'Build hours, how much it covers and monthly upkeep.' },
      { step: 'Prioritise', detail: 'Start with the quick wins and export the business case.' },
    ],
    faqs: [
      { question: 'What is toil?', answer: 'Manual, repetitive, automatable work that scales with the service and has no lasting value, as defined in Google’s SRE book. It’s different from overhead like meetings.' },
      { question: 'When is automation not worth it?', answer: 'When it would take years to pay back in time saved. Automate those only for consistency, risk or audit reasons, or simplify the process instead.' },
      { question: 'Why count interruptions?', answer: 'Being pulled off focused work costs more than the task itself. Counting a fixed context-switch cost per interrupting task makes small, frequent jobs look as expensive as they are.' },
    ],
  },
  'it-strategy-on-a-page': {
    component: 'it-strategy-on-a-page',
    features: [
      { title: 'The whole strategy on one page', description: 'Vision, business drivers, principles, measurable objectives, initiatives, risks and a “stop doing” list.' },
      { title: 'Quarterly roadmap', description: 'Initiatives drawn by quarter and coloured by the objective they deliver, with a count of how many run at once.' },
      { title: 'Strategy checks', description: 'Flags vague visions, principles that rule nothing out, objectives without measures, orphaned work and too much in flight.' },
      { title: 'Print-ready', description: 'An A4 landscape page to print or save as PDF, plus Markdown for a wiki or board paper.' },
    ],
    howTo: [
      { step: 'Start from the business', detail: 'Write the vision and what the organisation needs from technology.' },
      { step: 'Set a few objectives', detail: 'Four or five, each with a measure, target and date.' },
      { step: 'Plan the work', detail: 'Initiatives by quarter, each linked to an objective with an owner and cost.' },
      { step: 'Check and export', detail: 'Fix the warnings, add risks and what you’ll stop, then print the page.' },
    ],
    faqs: [
      { question: 'What should an IT strategy include?', answer: 'What the organisation needs, a short vision, guiding principles, a few measurable objectives, the initiatives that deliver them with owners and costs, the main risks, and what you’ll stop doing.' },
      { question: 'How many objectives is too many?', answer: 'More than five. Each should be measurable and have work behind it; otherwise it’s a wish, not an objective.' },
      { question: 'Why a stop-doing list?', answer: 'Teams rarely have spare capacity. Saying what you’ll stop makes room for the new work and shows the strategy is real.' },
    ],
  },
  'cert-path-planner': {
    component: 'cert-path-planner',
    features: [
      { title: 'Paths for twelve IT roles', description: 'Ordered certification paths from Microsoft, AWS, CompTIA, ISC2, ISACA, Cisco, the Linux Foundation, HashiCorp, Google Cloud and PeopleCert.' },
      { title: 'Current exam codes', description: 'Reflects 2026 changes such as SC-500, AI-103, AZ-802, SOA-C03, SAP-C03 and DVA-C03, with retired exams removed.' },
      { title: 'Dated plan and cost', description: 'Study hours and your weekly time give target exam dates, total hours and approximate fees, with prerequisites put first.' },
      { title: 'Renewal calendar', description: 'Renewal dates and rules for what you hold and plan to get, exported to your calendar with reminders.' },
    ],
    howTo: [
      { step: 'Pick the role', detail: 'Choose the role you’re working towards.' },
      { step: 'Add what you hold', detail: 'With the date earned or last renewed, so renewals are right.' },
      { step: 'Set your time', detail: 'Hours a week and a start date.' },
      { step: 'Adjust and export', detail: 'Skip or add certifications, then download the plan and calendar.' },
    ],
    faqs: [
      { question: 'Do Microsoft certifications expire?', answer: 'Role-based associate, expert and specialty certifications last a year and are renewed free with an online assessment in the six months before expiry. Fundamentals certifications don’t expire.' },
      { question: 'How long are AWS certifications valid?', answer: 'Three years. You recertify by passing the current version of the exam, or a higher-level exam that covers it.' },
      { question: 'Which certification should I start with?', answer: 'For most people, a fundamentals or associate exam in the platform they use at work. Hands-on experience alongside matters more than the order.' },
    ],
  },
  'skills-matrix': {
    component: 'skills-matrix',
    features: [
      { title: 'Click-to-rate heat map', description: 'People by skills at five levels from None to Expert, with critical skills marked.' },
      { title: 'Single points of failure', description: 'Shows skills only one person can do, skills nobody can, and people who are the sole cover for several things.' },
      { title: 'Training priorities', description: 'Suggests who to train next on each under-covered skill and who could mentor them.' },
      { title: 'Paste from a spreadsheet', description: 'Import an existing matrix from Excel or CSV and export it back, plus a Markdown report.' },
    ],
    howTo: [
      { step: 'Add people and skills', detail: 'Or paste your existing matrix.' },
      { step: 'Rate each cell', detail: 'Click to step through the levels; mark critical skills.' },
      { step: 'Set the target', detail: 'How many people should be able to work alone on each skill.' },
      { step: 'Act on the gaps', detail: 'Use the training priorities and export the report.' },
    ],
    faqs: [
      { question: 'What is a skills matrix used for?', answer: 'Seeing where the team is strong, where it depends on one person, and where training or hiring would reduce risk most.' },
      { question: 'How many people should cover each skill?', answer: 'At least two who can work alone on anything critical, so holidays, illness or a resignation don’t leave you stuck.' },
      { question: 'Should people rate themselves?', answer: 'Self-assessment followed by a conversation with their manager is fairer and more accurate than either alone.' },
    ],
  },
  'interview-question-bank': {
    component: 'interview-question-bank',
    features: [
      { title: 'Questions for eight IT roles', description: 'Technical, scenario and behavioural questions for service desk, sysadmin, cloud, network, security, DevOps, data and IT leadership roles.' },
      { title: 'What a good answer covers', description: 'Every question comes with the points a strong answer includes and, where useful, warning signs.' },
      { title: 'Balanced and timed', description: 'Suggests a mix that fits your slot and warns when you’ve planned too much or missed a type.' },
      { title: 'Fair questions', description: 'Screens your own questions for topics UK employers shouldn’t ask about, and exports an interview pack and score sheet.' },
    ],
    howTo: [
      { step: 'Choose role and level', detail: 'Junior, mid or senior.' },
      { step: 'Pick questions', detail: 'Or press Suggest a balanced set, then adjust.' },
      { step: 'Add your own', detail: 'With what a good answer covers, so scoring is consistent.' },
      { step: 'Export', detail: 'Download the interview pack and the score sheet.' },
    ],
    faqs: [
      { question: 'Why use the same questions for every candidate?', answer: 'Structured interviews, with the same core questions and agreed scoring, predict job performance better and are fairer than unstructured conversations.' },
      { question: 'What shouldn’t I ask in an interview?', answer: 'In the UK, avoid questions about age, marriage, children or family plans, religion, nationality, sexual orientation and union membership. Health questions are restricted before a job offer.' },
      { question: 'How should I score answers?', answer: 'Against the points listed for each question, on a simple 1 to 4 scale. Interviewers score separately before discussing.' },
    ],
  },
  'contract-renewal-calendar': {
    component: 'contract-renewal-calendar',
    features: [
      { title: 'Never miss a notice deadline', description: 'Works out each contract’s current term, rolling through automatic renewals, its notice deadline and when to start reviewing.' },
      { title: 'What needs action', description: 'Flags contracts where notice is due within 30 days, ones that just auto-renewed, and ones that have ended.' },
      { title: 'Spend and uplift', description: 'Annual spend, spend up for decision in the next year, next year’s cost with price uplifts, and overlapping contracts.' },
      { title: 'Calendar reminders', description: 'An ICS file with a review reminder and a notice-deadline reminder for every contract, plus a CSV register.' },
    ],
    howTo: [
      { step: 'Add contracts', detail: 'Or paste them from a spreadsheet.' },
      { step: 'Enter the terms', detail: 'Start date, term, auto-renewal, notice period, value and uplift.' },
      { step: 'Review the timeline', detail: 'See what’s due and act on the warnings.' },
      { step: 'Subscribe the reminders', detail: 'Import the ICS into a shared calendar.' },
    ],
    faqs: [
      { question: 'What is a notice period?', answer: 'How long before the end of the term you must tell the supplier you’re leaving or renegotiating. Miss it and an auto-renewing contract usually rolls over for another term.' },
      { question: 'When should I start reviewing a renewal?', answer: 'About three months before the notice deadline, to leave time to check usage, compare alternatives and negotiate.' },
      { question: 'Is my contract data uploaded?', answer: 'No. Everything runs in your browser and is kept only on this device.' },
    ],
  },
  'web-serial-terminal': {
    component: 'web-serial-terminal',
    features: [
      { title: 'A serial console in the browser', description: 'Connect to an ESP32, Arduino, Raspberry Pi Pico or a switch console port over USB with Web Serial: no drivers or apps to install beyond the USB-serial driver.' },
      { title: 'Every setting you need', description: 'Baud rates from 300 to 2,000,000, data bits, parity, stop bits, flow control, line endings, DTR and RTS, break and an ESP32 reset pulse.' },
      { title: 'Text and hex', description: 'Timestamped log with ANSI colours stripped, a hex dump view, send as text with escapes or as hex bytes, and a send history.' },
      { title: 'Knows common output', description: 'Spots the wrong baud rate, ESP32 boot messages, crashes, brownouts and watchdog resets, bootloaders and network-device consoles, and says what to do.' },
    ],
    howTo: [
      { step: 'Plug in the device', detail: 'Use a data USB cable, and close any other program using the port.' },
      { step: 'Pick the settings', detail: '115200 baud for most microcontrollers, 9600 for most network consoles.' },
      { step: 'Connect', detail: 'Choose the port in the browser’s prompt.' },
      { step: 'Read, send and save', detail: 'Type commands, switch to hex, and save the log when you’re done.' },
    ],
    faqs: [
      { question: 'Which browsers support Web Serial?', answer: 'Chrome, Edge and Opera on Windows, macOS, Linux and ChromeOS. Firefox and Safari don’t, and nor do browsers on iPhone or iPad.' },
      { question: 'Why is the output garbled?', answer: 'Almost always the wrong baud rate. Try 115200, then 9600. ESP8266 boot messages appear at 74880 baud before switching to your sketch’s rate.' },
      { question: 'Is my data sent anywhere?', answer: 'No. Data travels between this page and your device only. The log stays in the page unless you save it.' },
    ],
  },
  'ble-explorer': {
    component: 'ble-explorer',
    features: [
      { title: 'A BLE explorer in the browser', description: 'Scan, connect and browse a Bluetooth LE device’s services and characteristics from Chrome or Edge, with no app to install.' },
      { title: 'Names and decoded values', description: 'Assigned-number names for common services and characteristics, and decoded battery, temperature, humidity, pressure, heart rate and device information values.' },
      { title: 'Read, write and subscribe', description: 'Read values, write hex, text or numbers with or without response, and subscribe to notifications with a timestamped log.' },
      { title: 'Export the GATT profile', description: 'Save the device’s services, characteristics, properties and last values as JSON for documentation or firmware work.' },
    ],
    howTo: [
      { step: 'Wake the device', detail: 'Make sure it’s advertising and not connected to a phone app.' },
      { step: 'Scan and connect', detail: 'Optionally filter by name, and add any custom service UUIDs.' },
      { step: 'Explore', detail: 'Read characteristics, subscribe to notifications and write values.' },
      { step: 'Export', detail: 'Save the GATT profile as JSON.' },
    ],
    faqs: [
      { question: 'Which browsers support Web Bluetooth?', answer: 'Chrome, Edge and Opera on Windows, macOS, ChromeOS and Android. Linux needs a browser flag. Firefox and Safari don’t support it, and nor does any browser on iPhone or iPad.' },
      { question: 'Why can’t I see my custom service?', answer: 'Browsers only let a page use services listed before connecting. Add its UUID under Extra services and connect again.' },
      { question: 'Why are some devices or services missing?', answer: 'Browsers block some services, such as keyboards and mice (HID), for security, and devices already connected to another app may not appear.' },
    ],
  },
  'semantic-search-playground': {
    component: 'semantic-search-playground',
    features: [
      { title: 'RAG retrieval you can see', description: 'Paste documents, chunk them, embed every chunk with a small model on your device, and search by meaning.' },
      { title: 'Chunking you can tune', description: 'Split by paragraph, sentence or fixed word count, with size and overlap sliders, and see the effect on chunk counts immediately.' },
      { title: 'Semantic versus keyword', description: 'Each result shows its cosine similarity and where plain BM25 keyword search would have ranked it, so you see what embeddings add.' },
      { title: 'A map of meaning', description: 'A 2D projection of every chunk’s vector, coloured by document, with your query and the top matches marked.' },
    ],
    howTo: [
      { step: 'Load the model', detail: 'About 23 MB, downloaded once and cached by your browser.' },
      { step: 'Paste documents', detail: 'Separate them with a line of three dashes.' },
      { step: 'Chunk and embed', detail: 'Pick a split, size and overlap, then embed.' },
      { step: 'Search', detail: 'Ask in your own words and compare the semantic and keyword ranks.' },
    ],
    faqs: [
      { question: 'What is an embedding?', answer: 'A list of numbers (here 384) that represents the meaning of a piece of text. Texts about similar things get similar vectors, so you can find related text by comparing vectors instead of words.' },
      { question: 'What chunk size should I use?', answer: 'Big enough to hold a complete idea, small enough to be specific: often 100 to 300 words for documentation. Overlap of 10 to 20% stops ideas being cut in half.' },
      { question: 'Are my documents uploaded?', answer: 'No. The model runs in your browser; only the model files are downloaded, once, from Hugging Face.' },
    ],
  },
  'local-pii-detector': {
    component: 'local-pii-detector',
    features: [
      { title: 'Finds names that patterns miss', description: 'A named-entity model running on your device spots people, organisations and places in free text, where regular expressions can’t.' },
      { title: 'Plus the structured identifiers', description: 'Emails, phone numbers, UK postcodes, IPs, card and NI numbers, keys and tokens are caught by tested patterns as you type, model or no model.' },
      { title: 'Tune it to your organisation', description: 'Set a confidence threshold, keep product and team names out with a never-flag list, and force code names in with an always-redact list.' },
      { title: 'Redact consistently and export', description: 'The same name always becomes the same [PERSON_n], so the text still reads. Copy it, or download the findings as CSV and the mapping as JSON.' },
    ],
    howTo: [
      { step: 'Paste the text', detail: 'Patterns highlight emails, numbers and keys straight away.' },
      { step: 'Load the model', detail: 'About 108 MB on CPU, downloaded once and cached by your browser.' },
      { step: 'Find names', detail: 'Run the model, then check what it found and its confidence.' },
      { step: 'Redact and copy', detail: 'Switch to the redacted view and copy or download the result.' },
    ],
    faqs: [
      { question: 'Why use a model as well as patterns?', answer: 'Names have no fixed shape. “Megan Okafor” or “Wellington Street” can’t be matched by a regular expression, but a model trained to recognise people and places finds them from context.' },
      { question: 'How accurate is it?', answer: 'BERT base NER scores around 91% F1 on the English CoNLL-2003 news benchmark. Real emails and tickets are messier, so it will miss some names and flag some ordinary words: always read the result.' },
      { question: 'Is my text uploaded?', answer: 'No. The model runs in your browser. Only the model files are downloaded, once, from Hugging Face; the text never leaves the page and isn’t saved.' },
      { question: 'Is redacted text anonymous under GDPR?', answer: 'Usually not. Replacing names with placeholders is pseudonymisation: someone with context can often still work out who is who, so the data is still personal data.' },
    ],
  },
  'local-log-explainer': {
    component: 'local-log-explainer',
    features: [
      { title: 'An AI that never sees the internet', description: 'A small language model (Qwen2.5 0.5B or SmolLM2 360M) runs in your browser and explains the log. The log never leaves the page.' },
      { title: 'Known codes, explained reliably', description: 'Common Windows, Linux, Kubernetes, HTTP, SQL and Entra codes are matched against a fixed list with their meaning and what to check, before any AI is involved.' },
      { title: 'Log preparation built in', description: 'Repeated lines are collapsed, error lines kept with their context, IPs, hostnames and secrets redacted, and the whole thing trimmed to fit a small model.' },
      { title: 'Four kinds of answer', description: 'A plain-English explanation, a troubleshooting checklist, a ticket update for a non-technical user, or an incident note with a timeline, streamed as it’s written.' },
    ],
    howTo: [
      { step: 'Paste the log', detail: 'The type, error count and any known codes appear straight away.' },
      { step: 'Load a model', detail: 'Qwen2.5 0.5B (about 500 MB) or SmolLM2 360M (about 300 to 370 MB), downloaded once and cached.' },
      { step: 'Pick an answer type', detail: 'Explain, next steps, ticket update or incident note, plus an optional question.' },
      { step: 'Check and copy', detail: 'Read it against the log, then copy it with the real values put back.' },
    ],
    faqs: [
      { question: 'How good is a model this small?', answer: 'Good at summarising and spotting the obvious failure, weak at deep reasoning, and it can be confidently wrong. The known-codes table is deterministic; treat the AI answer as a second pair of eyes, not a diagnosis.' },
      { question: 'Why redact if nothing is uploaded?', answer: 'For privacy you don’t need to. It still helps: the model can’t parrot real IPs and names, and a copied answer is safe to paste into a ticket. Real values are put back in the page if you want them.' },
      { question: 'Why is it slow?', answer: 'Without WebGPU the model runs on your CPU. Use Chrome or Edge on a machine with a recent GPU for much faster answers, and keep the budget low.' },
      { question: 'Is the log saved anywhere?', answer: 'No. It stays in this page and is gone when you close it. Only the model files are downloaded, from Hugging Face.' },
    ],
  },
  'local-speech-to-text': {
    component: 'local-speech-to-text',
    features: [
      { title: 'Whisper in your browser', description: 'OpenAI’s open Whisper speech recognition model runs on your device: English-only tiny for speed, or multilingual base for 99 languages. Audio is never uploaded.' },
      { title: 'Record or drop a file', description: 'Record from the microphone or drop MP3, WAV, M4A, OGG, WebM or video files up to an hour long, decoded and resampled in the page.' },
      { title: 'Timestamps and subtitles', description: 'Click any timestamp to play from that point, search the transcript, and download SRT or WebVTT subtitles or a plain text version.' },
      { title: 'Notes from the call', description: 'Optionally turn the transcript into a summary, a decisions and actions list, or incident notes with a second small model, also on your device.' },
    ],
    howTo: [
      { step: 'Load Whisper', detail: 'Tiny English is about 40 MB on CPU; base multilingual about 80 MB. Downloaded once and cached.' },
      { step: 'Add audio', detail: 'Record from the microphone or choose a file. You’ll see how long it should take.' },
      { step: 'Transcribe', detail: 'Read the result, search it, and click timestamps to check tricky parts.' },
      { step: 'Export or make notes', detail: 'Copy the text, download subtitles, or write notes with a local language model.' },
    ],
    faqs: [
      { question: 'Is my recording uploaded?', answer: 'No. Decoding and transcription happen in your browser. Only the model files are downloaded, once, from Hugging Face.' },
      { question: 'How accurate is it?', answer: 'Good on clear speech, weaker with crosstalk, strong accents, background noise and unusual names or acronyms. Base is more accurate than tiny but slower; always read the transcript before you rely on it.' },
      { question: 'Why is it slow?', answer: 'On the CPU, expect roughly half the length of the audio for tiny and longer for base. Chrome or Edge with WebGPU is several times faster.' },
      { question: 'Can I record a meeting?', answer: 'Tell people first and follow your organisation’s policy. Recordings of people are personal data under UK GDPR, even if they never leave your device.' },
    ],
  },
  'dns-lookup': {
    component: 'dns-lookup',
    features: [
      { title: 'Every record type', description: 'A, AAAA, CNAME, MX, NS, SOA, TXT, CAA, SRV, PTR, DS, DNSKEY, HTTPS and SVCB, or the eight common types in one go. Type an IP address and it looks up the reverse DNS name instead.' },
      { title: 'Explained, not just listed', description: 'Each record gets a plain-English line: who handles the domain’s email, what an SPF or DMARC record is for, which certificate authorities may issue certificates, and what a DNSSEC key is.' },
      { title: 'What you see vs what the internet sees', description: 'Run one command on your own computer and paste the output. The tool compares it with the public answer and tells you whether it looks like a cached old answer, split DNS or an internal-only name.' },
      { title: 'From your browser, not our server', description: 'Lookups go straight from your browser to Cloudflare or Google public DNS over DNS-over-HTTPS. If your network blocks that, the tool says so and still explains your pasted output.' },
    ],
    howTo: [
      { step: 'Enter a name and pick a record type', detail: 'Such as contoso.com and MX, or choose Common records to see the usual eight at once.' },
      { step: 'Choose a resolver and press Look up', detail: 'Nothing is sent until you press the button.' },
      { step: 'Read the Explained view', detail: 'Switch to Raw for dig-style output to copy into a ticket.' },
      { step: 'Compare with your own DNS', detail: 'If the office sees something different, run the command shown and paste its output.' },
    ],
    faqs: [
      { question: 'Why does my office see a different answer from this tool?', answer: 'Usually because your office DNS server still has an older answer cached, or because it has its own internal copy of the zone (split DNS). Paste the output of the command shown under “What you see” and the tool will tell you which it looks like.' },
      { question: 'What does NXDOMAIN mean?', answer: 'It means the name doesn’t exist in DNS at all. Check the spelling, and that the record was created in the right zone. A name that exists but has no record of the type you asked for returns NOERROR with no answers instead.' },
      { question: 'What does the DNSSEC tick mean?', answer: 'It means the resolver checked the DNSSEC signatures on the answer and they were valid (the AD flag). No tick means the zone isn’t signed or the resolver didn’t validate it; a broken signature usually shows as SERVFAIL instead.' },
      { question: 'Is the name I look up sent to Techies Help?', answer: 'No. Your browser sends it straight to the resolver you chose, Cloudflare or Google, over HTTPS. Output you paste under “What you see” never leaves the page.' },
    ],
  },
  'dns-propagation-checker': {
    component: 'dns-propagation-checker',
    features: [
      { title: 'Several resolvers side by side', description: 'Cloudflare and Google public DNS, plus Google simulating clients in the UK, Frankfurt, Virginia, Oregon, Singapore, Tokyo and Sydney, with differences highlighted.' },
      { title: 'Cache time left', description: 'Each answer shows how long the resolver will keep it, counting down, so you know when a stale answer should change.' },
      { title: 'Honest about what it is', description: 'Regions are simulated with EDNS Client Subnet, not physical probes in those places, and the tool shows when an answer doesn’t vary by region at all.' },
      { title: 'Add your own view', description: 'Paste the output of one command from your computer and your office DNS appears as an extra row in the grid.' },
    ],
    howTo: [
      { step: 'Enter the name you changed', detail: 'And the record type, such as A for a website or MX for mail.' },
      { step: 'Press Check propagation', detail: 'Nothing is sent until you do.' },
      { step: 'Read the verdict', detail: 'Rows that differ from most are marked, with how long their cached copy has left.' },
      { step: 'Check again later', detail: 'Press Check again once the countdown runs out.' },
    ],
    faqs: [
      { question: 'How long does DNS propagation take?', answer: 'As long as the old record’s TTL. Resolvers keep an answer until its time to live runs out, so a record with a one-hour TTL can take up to an hour to change everywhere. Lower the TTL a day before a planned change to make it quicker.' },
      { question: 'Are these real servers around the world?', answer: 'No. They’re public resolvers, plus Google Public DNS asked to answer as if the client were in each region (EDNS Client Subnet). That’s what geo-aware DNS services use to pick an answer, but it isn’t the same as testing from those places.' },
      { question: 'Why do the regions give different answers?', answer: 'The domain probably uses geo-aware DNS, such as a CDN or traffic manager that sends people to the nearest server. Different answers by region are then expected, not a propagation problem.' },
    ],
  },
  'reverse-dns-checker': {
    component: 'reverse-dns-checker',
    features: [
      { title: 'PTR and forward check together', description: 'Looks up each address’s reverse DNS name, then checks that name resolves back to the same address: forward-confirmed reverse DNS (FCrDNS).' },
      { title: 'Up to 20 addresses', description: 'IPv4 and IPv6, one per line, such as every outbound address of your mail servers.' },
      { title: 'Spots what mail receivers dislike', description: 'Missing PTR records, more than one PTR, and generic ISP names containing the address or words like dynamic or pool.' },
      { title: 'Private addresses handled', description: 'Internal addresses are skipped with a note, and you can compare against your internal DNS by pasting the output of one command.' },
    ],
    howTo: [
      { step: 'Paste the IP addresses', detail: 'One per line, such as your mail server’s public address.' },
      { step: 'Choose a resolver and press Check reverse DNS', detail: 'Nothing is sent until you do.' },
      { step: 'Fix anything flagged', detail: 'The PTR record is set by whoever owns the address, usually your ISP or cloud provider.' },
      { step: 'Copy the results', detail: 'Copy or download them as a table for your change request.' },
    ],
    faqs: [
      { question: 'What is FCrDNS?', answer: 'Forward-confirmed reverse DNS: the address’s PTR name must resolve back to the same address. Many mail receivers check it, because it shows the owner of the address and the owner of the name agree.' },
      { question: 'How do I change my reverse DNS?', answer: 'Ask whoever controls the address. For a home or office line that’s your ISP; in Azure set it on the public IP’s DNS settings, and in AWS request it for an Elastic IP. You can’t set it in your own domain’s DNS zone.' },
      { question: 'Do I need reverse DNS for Microsoft 365?', answer: 'Not for mail sent by Exchange Online, because Microsoft’s servers already have it. You need it for any server that sends mail directly from your own address, such as an on-premises Exchange server or a relay.' },
    ],
  },
  'rdap-lookup': {
    component: 'rdap-lookup',
    features: [
      { title: 'Domains, IPs and AS numbers', description: 'Type contoso.com, an IPv4 or IPv6 address, or AS64500, and the tool finds the right registry from IANA’s official list.' },
      { title: 'Expiry countdown', description: 'Registration and expiry dates, with a warning when a domain expires within 90 days.' },
      { title: 'Status codes in plain English', description: 'clientTransferProhibited, clientHold, redemptionPeriod and the rest, explained, so you know whether a lock is normal or a problem.' },
      { title: 'Straight from the registry', description: 'Your browser asks the registry’s RDAP server directly. Where a registry doesn’t allow that, you get a link to open the record instead.' },
    ],
    howTo: [
      { step: 'Enter a domain, IP address or AS number', detail: 'Such as contoso.com, 192.0.2.1 or AS64500.' },
      { step: 'Press Look up', detail: 'Nothing is sent until you do.' },
      { step: 'Check the dates and status', detail: 'Expiry, locks and the registrar, or the network owner for an IP.' },
      { step: 'Copy the raw record', detail: 'The full RDAP response is there to copy or download.' },
    ],
    faqs: [
      { question: 'What is RDAP?', answer: 'The Registration Data Access Protocol, the structured replacement for WHOIS. It returns registration data as JSON over HTTPS, with standard fields, and since 2025 it’s the official lookup service for generic top-level domains.' },
      { question: 'Why are the owner’s contact details missing?', answer: 'Most registries hide personal contact details for privacy, as GDPR requires. You’ll usually still see the registrar and an abuse contact, which is the right place to report a problem with a domain.' },
      { question: 'What does clientTransferProhibited mean?', answer: 'The registrar has locked the domain against transfer to another registrar. It’s normal and recommended; unlock it at your registrar only when you mean to move the domain.' },
      { question: 'Why can’t it look up my country-code domain?', answer: 'Some country-code registries don’t run RDAP yet, or don’t allow lookups from a web page. The tool says which, and links to where you can look it up instead.' },
    ],
  },
  'whats-my-ip': {
    component: 'whats-my-ip',
    features: [
      { title: 'Your public address', description: 'The IPv4 or IPv6 address your connection uses to reach the internet: your office’s or home’s outside address.' },
      { title: 'IPv4 and IPv6 tested separately', description: 'Separate IPv4-only and IPv6-only checks show whether each works and which one your browser prefers.' },
      { title: 'Secure DNS check', description: 'Tests whether your network lets the browser use DNS-over-HTTPS, which many corporate web filters block.' },
      { title: 'Nothing logged', description: 'Our server only reads the address of your connection to show it back to you. It isn’t stored, logged or sent to analytics.' },
    ],
    howTo: [
      { step: 'Open the page', detail: 'Your address and the IPv4 and IPv6 tests run straight away.' },
      { step: 'Read the IPv6 result', detail: 'Ready, partly ready or not working, with what it means.' },
      { step: 'Test secure DNS', detail: 'Press the button to see whether our DNS tools can work from this network.' },
      { step: 'Copy the report', detail: 'Paste it into a ticket for your network team or ISP.' },
    ],
    faqs: [
      { question: 'Why does it show a different IP from my computer?', answer: 'Your computer has a private address on your local network, such as 192.168.1.20. Your router or firewall shares one public address between everyone behind it (NAT), and that’s the address websites see.' },
      { question: 'What is a 100.64 address?', answer: 'An address in 100.64.0.0/10 means carrier-grade NAT: your ISP shares one public address between many customers. Inbound connections and port forwarding won’t work without asking the ISP for a public address.' },
      { question: 'How do I get IPv6?', answer: 'Most UK broadband providers and mobile networks offer IPv6; often it just needs turning on in the router. On a corporate network, ask the network team: IPv6 may be disabled on purpose.' },
      { question: 'Do you log my IP address?', answer: 'No. The page asks our server to echo back the address it sees, and that request isn’t logged or stored. Behind a VPN or proxy you’ll see its address instead of yours.' },
    ],
  },
  'domain-health-check': {
    component: 'domain-health-check',
    features: [
      { title: 'One grade, A to F', description: 'Name servers, DNSSEC, MX, SPF, DMARC, DKIM, MTA-STS and TLS-RPT, CAA, IPv6, RPKI, security.txt and dangling aliases, weighted and explained. The weights are shown on the page.' },
      { title: 'Every finding has a fix', description: 'Each problem says why it matters, what to change and, where it’s a DNS record, the record to publish, with a link to the tool or guide that helps.' },
      { title: 'UK NCSC guidance view', description: 'See each check next to the public NCSC guidance it lines up with: email anti-spoofing, protecting mail in transit, CAA, DNSSEC and vulnerability disclosure.' },
      { title: 'A badge for your site', description: 'Download a small SVG badge with your grade and the date you checked. Its link opens this tool so anyone can run the check again live.' },
      { title: 'From your browser, not our server', description: 'DNS lookups go straight to Cloudflare or Google public DNS, RPKI lookups to RIPEstat, and the security.txt request to your own website. Nothing goes to Techies Help.' },
    ],
    howTo: [
      { step: 'Enter your domain', detail: 'Your organisation’s main domain, or an email address.' },
      { step: 'Choose a resolver and press Check domain', detail: 'Nothing is looked up until you do. Untick RPKI or security.txt if you’d rather not send those requests.' },
      { step: 'Work through the problems', detail: 'Start with DMARC and SPF: they carry the most weight, and without them anyone can send mail as you.' },
      { step: 'Re-check and share', detail: 'Press Re-check after each change. When you’re happy, download the badge or the Markdown report for your ticket.' },
    ],
    faqs: [
      { question: 'How is the grade worked out?', answer: 'Each check has a weight (DMARC 20, SPF 15, and so on, listed under “How the grade works”). It scores its full weight with no problems, half with a warning and nothing with a failure. DMARC must be at quarantine or reject for an A, and a domain without SPF or DMARC can’t score better than D.' },
      { question: 'Why does it say security.txt or RPKI couldn’t be checked?', answer: 'Both need a request from your browser to another website. Most sites don’t allow their security.txt to be read from another page, so you can paste the file in instead. If RIPEstat can’t be reached from your network, use the links to check there. Either way, those checks are left out of the grade rather than counted against you.' },
      { question: 'Is this an NCSC check or certification?', answer: 'No. The UK NCSC guidance view maps each check to the NCSC’s public guidance so you can see where you stand against it. It’s aligned with that guidance, but it isn’t an NCSC service and a good grade isn’t a certification.' },
      { question: 'Does it find every subdomain?', answer: 'No. It checks the domain itself and twelve common host names, such as www, mail and autodiscover, for aliases that point at something that no longer exists. Other names in your zone can’t be listed from outside.' },
      { question: 'How do I get into the Hall of Fame?', answer: 'Score an A, then press Join the Hall of Fame under your grade. Add the TXT record it gives you to the domain. A daily check confirms the record and grades the domain again, and lists it if it’s still an A. Listed domains are re-checked weekly and drop off if the grade falls or the record is removed.' },
      { question: 'Is the domain I check sent to Techies Help?', answer: 'No. Your browser sends the lookups straight to the services listed on the page. The domain appears in the page’s link only so you can share or bookmark it, and anything you paste stays in the page.' },
    ],
  },
}
