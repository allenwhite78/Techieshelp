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
      { title: 'Broadcom’s core rules built in', description: 'Applies the 16-core-per-CPU minimum and, optionally, the 72-core minimum order, and shows how many cores you pay for that you don’t have.' },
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
      { question: 'How is VMware licensed now?', answer: 'Since Broadcom’s acquisition, VMware is sold as per-core subscriptions in two main bundles: VMware Cloud Foundation (VCF) and vSphere Foundation (VVF). Every physical core is counted, with a minimum of 16 cores per CPU, and Broadcom introduced a 72-core minimum order in April 2025.' },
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
}
