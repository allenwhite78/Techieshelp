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
}
