# Techies Help MCP server

Free IT tools for AI assistants, from [techieshelp.com](https://techieshelp.com/mcp). 97 tools: subnets, DNS and email records, CVSS, cron, regex, JWTs, timestamps, IT end-of-support dates, config generators for Docker, Kubernetes, systemd, reverse proxies, CI/CD, Ansible, Terraform and Home Assistant, cost and sizing calculators (hosts, VMware exit, reservations, TCO, egress, LLM cost and VRAM, backup, UPS), document builders (ADRs, RACI, RAID logs, postmortems, incident updates, business cases), and admin helpers: email headers, certificates, security headers, firewall rules, Entra roles, Graph permissions and Microsoft 365 PowerShell.

- **Runs locally** over stdio. **No network calls, no telemetry, nothing stored.**
- **Same answers as the website:** it uses the same code, checked by the same tests.
- Each result ends with a link to the full tool on techieshelp.com.

## Set up

Needs Node.js 20 or later. The server runs with `npx -y @techieshelp.com/mcp`.

### Claude Desktop

Settings → Developer → Edit config (claude_desktop_config.json), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "techieshelp": {
      "command": "npx",
      "args": [
        "-y",
        "@techieshelp.com/mcp"
      ]
    }
  }
}
```

### Claude Code

In a terminal:

```bash
claude mcp add techieshelp -- npx -y @techieshelp.com/mcp
```

### VS Code (GitHub Copilot agent mode)

.mcp.json at the root of your workspace, or $COPILOT_HOME/mcp-config.json (~/.copilot/mcp-config.json) for every workspace. The older .vscode/mcp.json "servers" format is deprecated for new set-ups:

```json
{
  "mcpServers": {
    "techieshelp": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@techieshelp.com/mcp"
      ]
    }
  }
}
```

### Grok Build desktop (formerly Cursor)

~/.cursor/mcp.json (or .cursor/mcp.json in a project). The app was renamed in November 2026; it still reads these files. In the Grok Build terminal, run: grok mcp add:

```json
{
  "mcpServers": {
    "techieshelp": {
      "command": "npx",
      "args": [
        "-y",
        "@techieshelp.com/mcp"
      ]
    }
  }
}
```

## Tools

| Tool | What it does |
|---|---|
| `subnet_info` | Details of an IPv4 CIDR block: network and broadcast addresses, mask, wildcard, usable range, host count and address type (private, CGNAT, public…). [Web version](https://techieshelp.com/apps/cidr-subnet-planner) |
| `plan_subnets` | Packs named subnets, each needing a number of hosts, into an address space with no overlaps, allowing for the addresses Azure (5) and AWS (5) reserve per subnet. Returns a table and Terraform. [Web version](https://techieshelp.com/apps/cidr-subnet-planner) |
| `check_address_overlaps` | Finds overlapping IPv4 ranges (VNets, VPCs, on-premises sites, VPN peers) and suggests a free block. One range per line, optionally "name cidr". [Web version](https://techieshelp.com/apps/address-overlap-checker) |
| `summarise_routes` | Summarises a list of IPv4 networks into the fewest exact CIDRs, the single covering supernet (with how many extra addresses it includes), and which inputs are redundant. [Web version](https://techieshelp.com/apps/route-summarisation-calculator) |
| `ipv6_address_info` | Compresses, expands and classifies an IPv6 address, or for a prefix (e.g. 2001:db8::/48) works out nibble-aligned site and /64 sizes for a number of sites and VLANs. [Web version](https://techieshelp.com/apps/ipv6-planner) |
| `mtu_mss` | Works out the effective MTU, the TCP MSS to clamp to (IPv4 and IPv6) and the largest unfragmented ping, given a base MTU and the encapsulations on the path. Layer ids: pppoe, mpls, gre, gre-key, ipip, 6in4, vxlan, vxlan6, geneve, ipsec-gcm, ipsec-cbc, ipsec-cbc-sha1, nat-t, wireguard, wireguard6, openvpn-udp. [Web version](https://techieshelp.com/apps/mtu-mss-calculator) |
| `transfer_time` | Give any two of data size, link speed and time; get the third, allowing for protocol overhead and link sharing. Size units: MB, GB, TB, PB, MiB, GiB, TiB, PiB. Speed units: Mbit/s, Gbit/s, MB/s, GB/s. [Web version](https://techieshelp.com/apps/bandwidth-calculator) |
| `tcp_throughput` | Estimates single-stream TCP throughput from distance or measured RTT, link speed, receive window and packet loss (Mathis), with the bandwidth-delay product and the bottleneck. [Web version](https://techieshelp.com/apps/latency-throughput-calculator) |
| `dscp_lookup` | Converts between DSCP values, PHB names (EF, AF41, CS3…), ToS bytes and IP precedence, with what each class is used for. [Web version](https://techieshelp.com/apps/dscp-qos-reference) |
| `port_lookup` | Looks up a port number, range or keyword (e.g. 3389, "kerberos", "sql") and returns the services that use it, the protocol and whether it is encrypted. [Web version](https://techieshelp.com/apps/port-lookup) |
| `build_dns_zone` | Checks a set of DNS records for mistakes (CNAME at the apex, CNAME clashes, bad values) and writes a BIND zone file, Azure CLI and Windows DNS PowerShell for them. [Web version](https://techieshelp.com/apps/dns-record-generator) |
| `check_spf` | Checks an SPF record you provide (text only, nothing is looked up): explains each mechanism, counts DNS lookups against the limit of 10, and lists problems such as +all. [Web version](https://techieshelp.com/apps/email-auth-record-generator) |
| `build_dmarc` | Builds a DMARC TXT record for a domain from the policy, reporting addresses and alignment settings, with warnings. [Web version](https://techieshelp.com/apps/email-auth-record-generator) |
| `sla_downtime` | Allowed downtime per day, week, month and year for an availability percentage, and the composite availability of components in series (with redundant copies). [Web version](https://techieshelp.com/apps/sla-downtime-calculator) |
| `slo_error_budget` | Error budget for an SLO over a window, how much has been used, the projected burn and a verdict, plus the burn rate for a current error rate. [Web version](https://techieshelp.com/apps/slo-error-budget) |
| `raid_capacity` | Usable capacity, efficiency, fault tolerance and relative read/write performance for a RAID or ZFS layout. Levels: raid0, raid1, raid5, raid6, raid10, raid50, raid60, raidz1, raidz2, raidz3, mirror3. [Web version](https://techieshelp.com/apps/raid-calculator) |
| `it_upcoming_deadlines` | Upcoming end-of-support, end-of-life, extended-support, release and change dates for IT products (Windows, Windows Server, SQL Server, Exchange, VMware, Linux distributions, databases, runtimes, network gear and more), plus recurring dates such as Patch Tuesday. Filter by product (name, optionally with a version, e.g. "Windows Server 2016"), category (microsoft-365, windows, windows-server, azure, aws, google-cloud, linux, networking, security, databases, runtimes, dev-tools, containers, virtualisation, backup, enterprise-apps, monitoring, identity, email, certificates, regulation, ai, devices) and a window in days. Each date has its certainty and source. Uses the dates bundled with this package; the answer says how current they are. [Web version](https://techieshelp.com/apps/it-deadline-calendar) |
| `it_product_lifecycle` | Every version of one IT product with its support dates (release, end of mainstream or active support, end of security support or life, extended support), newest first. Name a version too ("PostgreSQL 13") to get just that one. Uses the dates bundled with this package. [Web version](https://techieshelp.com/apps/it-deadline-calendar) |
| `explain_cron` | Explains a cron expression in plain English, lists the next run times (UTC), and converts it to a systemd OnCalendar value. Also accepts simple English such as "every weekday at 9am". [Web version](https://techieshelp.com/apps/cron-task-generator) |
| `chmod` | Converts Unix permissions between octal (755), symbolic (rwxr-xr-x) and chmod syntax, with warnings for risky modes; or shows the file and directory defaults for a umask. [Web version](https://techieshelp.com/apps/chmod-calculator) |
| `test_regex` | Runs a JavaScript regular expression against text and returns the matches and capture groups, plus a token-by-token explanation of the pattern. [Web version](https://techieshelp.com/apps/regex-tester) |
| `decode_jwt` | Decodes a JSON Web Token’s header and payload locally (the signature is not verified), shows whether it is expired, and warns about risky settings such as alg "none". [Web version](https://techieshelp.com/apps/jwt-decoder) |
| `hash_or_encode` | Hashes text with SHA-256, SHA-384, SHA-512, SHA-1 or MD5, or encodes and decodes Base64, Base64url, URL, hex and HTML entities. [Web version](https://techieshelp.com/apps/hash-encoding-suite) |
| `convert_timestamp` | Reads a Unix timestamp (seconds, milliseconds, microseconds), ISO 8601, Windows FILETIME, LDAP or .NET ticks, or a date string, and shows it in every common format and an optional time zone. [Web version](https://techieshelp.com/apps/timestamp-converter) |
| `uuid_ulid` | Generates UUID v4, UUID v7 or ULID values, or decodes an existing UUID or ULID (version, variant and embedded time). [Web version](https://techieshelp.com/apps/uuid-ulid-tool) |
| `semver_range` | Explains an npm-style semver range (^, ~, x, hyphen ranges, \|\|) and tests which versions satisfy it, including the highest match. [Web version](https://techieshelp.com/apps/semver-range-tester) |
| `convert_data_size` | Converts a data size between decimal (GB) and binary (GiB) units, or a number between decimal, hex, binary, octal and dotted IPv4. [Web version](https://techieshelp.com/apps/data-size-converter) |
| `http_reference` | Looks up HTTP status codes and headers by number or keyword, with what they mean, common causes and where to look (client, server or proxy). [Web version](https://techieshelp.com/apps/http-reference) |
| `windows_error` | Decodes a Windows, HRESULT or NTSTATUS error code (decimal, hex or negative), or searches by name, and returns the meaning, likely causes and checks. [Web version](https://techieshelp.com/apps/windows-error-translator) |
| `windows_event_id` | Looks up Windows event IDs (Security, System and other logs) by number or keyword, with what they mean and what to watch for, and builds a PowerShell or KQL query for them. [Web version](https://techieshelp.com/apps/windows-event-id-lookup) |
| `cvss31_score` | Scores a CVSS v3.1 vector string (base and temporal) to the FIRST specification and gives the severity. [Web version](https://techieshelp.com/apps/cvss-calculator) |
| `storage_iops` | How many drives a workload needs for its IOPS and capacity, with the RAID write penalty applied. RAID: raid0, raid1, raid5, raid6 (raid1 covers RAID 10). Drives: hdd72 (7,200 rpm HDD), hdd10 (10,000 rpm HDD), hdd15 (15,000 rpm HDD), sata (SATA SSD), nvme (NVMe SSD (data-centre)). Per-drive IOPS are typical figures; check your drive's datasheet. [Web version](https://techieshelp.com/apps/storage-iops-calculator) |
| `rack_power_cooling` | Power draw, current, heat (BTU/h and tons) and PDU count for a rack. Supplies: uk1 (230 V single-phase (UK / EU)), eu1 (220 V single-phase), uk3 (400 V three-phase (UK / EU)), us120 (120 V single-phase (US)), us208 (208 V single-phase (US, two legs)), us208-3 (208 V three-phase (US)). PDUs are planned at 80% of their rating. [Web version](https://techieshelp.com/apps/power-cooling-calculator) |
| `check_password_policy` | Checks a password policy against NIST SP 800-63B and NCSC guidance, area by area, with a score and the settings to change. [Web version](https://techieshelp.com/apps/password-policy-checker) |
| `extract_iocs` | Pulls indicators of compromise (URLs, domains, IPs, email addresses, hashes, CVE IDs, MITRE ATT&CK IDs) out of text such as a threat report, refanging hxxp and [.] first. Runs locally. [Web version](https://techieshelp.com/apps/ioc-extractor) |
| `scan_for_secrets` | Finds passwords, API keys, tokens, private keys and connection strings in code, config or logs. Returns masked findings with line numbers and how to fix each; the secrets themselves are never repeated. [Web version](https://techieshelp.com/apps/secrets-scanner) |
| `sanitize_log` | Replaces secrets, email addresses, IPs, MAC addresses, host names, usernames and GUIDs in a log with consistent tokens (or [REDACTED]) so it can be shared. Kinds: secret, email, ipv4, ipv6, mac, host, user, guid, term. Runs locally. [Web version](https://techieshelp.com/apps/log-sanitizer) |
| `redact_text` | Redacts personal data and secrets in plain text with Document Studio's rules: emails, UK and international phone numbers, postcodes, NI, NHS (check digit), driving licence, VAT and passport numbers, card numbers (Luhn), IBANs, sort codes, dates of birth, IP and MAC addresses and secrets. Add names to always redact and values to keep. Returns the redacted text, counts by type, and whether a check of the output found any redacted value. Rules: email, uk-phone, intl-phone, uk-postcode, ni-number, nhs-number, uk-driving-licence, uk-vat, uk-passport, card-number, iban, swift-bic, uk-bank-account, date-of-birth, ipv4, ipv6, mac, credential-url, url, hostname, windows-account, windows-sid, guid, money, us-ssn, secret-*. [Web version](https://techieshelp.com/apps/redact-documents) |
| `build_ldap_filter` | Builds an Active Directory LDAP filter and a matching PowerShell report command. Conditions: disabled, enabled, locked, pwdNeverExpires, pwdNotRequired, inactive (needs days), neverLoggedOn, pwdOld (needs days), mustChange, memberOf (needs dn), memberOfNested (needs dn), adminCount, hasSpn, noDescription, nameLike (needs text), mailLike (needs text), os (needs text), expired, emptyGroup, custom (needs text). [Web version](https://techieshelp.com/apps/ldap-filter-builder) |
| `build_docker_compose` | Writes a compose.yaml from a list of services (image or build context, ports, environment, volumes, depends_on, restart, healthcheck, command, networks, memory limit), with checks for port clashes, missing images, unknown dependencies and secrets in plain environment variables. [Web version](https://techieshelp.com/apps/docker-compose-builder) |
| `generate_dockerfile` | Writes a multi-stage, non-root Dockerfile with a healthcheck for node, python, dotnet, go, java, static (and a .dockerignore), or lints an existing Dockerfile (latest tags, root user, secrets in ENV, ADD vs COPY, apt caches and more). [Web version](https://techieshelp.com/apps/dockerfile-generator) |
| `generate_kubernetes_yaml` | Writes Kubernetes YAML for one app: Deployment (probes, requests and limits, hardened security context), Service, Ingress with TLS and cert-manager, HorizontalPodAutoscaler, PodDisruptionBudget, ConfigMap and Namespace, with checks and kubectl commands. Unset fields use the web tool’s example values. [Web version](https://techieshelp.com/apps/kubernetes-yaml-generator) |
| `generate_systemd_unit` | Writes a systemd .service (and optional .timer) with restart policy, environment, user and basic or strict hardening, plus the commands to install and enable it. [Web version](https://techieshelp.com/apps/systemd-unit-generator) |
| `build_ssh_config` | Writes ~/.ssh/config host entries (jump hosts, identities, local forwards, keep-alive), the ssh-keygen command and a restricted authorized_keys line, with checks. [Web version](https://techieshelp.com/apps/ssh-config-builder) |
| `build_sudoers` | Writes a sudoers.d drop-in from rules (who, hosts, run-as, commands, NOPASSWD) with I/O logging and timeout options, and warns about rules that give a shell away (editors, pagers, interpreters, wildcards, ALL). [Web version](https://techieshelp.com/apps/sudoers-builder) |
| `build_fstab_mount` | Writes an /etc/fstab line and the setup commands for a local disk (by UUID), an NFS export, an SMB/CIFS share or an Azure Files share, with safe options (nofail, automount, credentials file) and an explanation of each option. [Web version](https://techieshelp.com/apps/fstab-mount-builder) |
| `generate_logrotate` | Writes an /etc/logrotate.d file (frequency or size, rotations, compression, create or copytruncate, dateext, maxage, su, postrotate), with checks and the commands to test it. [Web version](https://techieshelp.com/apps/logrotate-generator) |
| `generate_reverse_proxy` | Writes a reverse proxy config for nginx, Apache, Caddy, Traefik, HAProxy or IIS: TLS, WebSockets, upload size, timeouts, security headers, HSTS and compression, with checks and the commands to test and reload. [Web version](https://techieshelp.com/apps/reverse-proxy-generator) |
| `generate_tls_config` | Writes the TLS protocol and cipher settings for nginx, Apache, HAProxy, Caddy, IIS or Traefik at the modern, intermediate or old compatibility level, with HSTS and OCSP stapling options and commands to test the result. [Web version](https://techieshelp.com/apps/tls-config-generator) |
| `generate_cicd_pipeline` | Writes a GitHub Actions workflow or an Azure Pipelines YAML for Node.js, .NET, Python, Go, Docker or Terraform (lint, test, cache, build, deploy with approvals), plus a Dependabot config for GitHub. [Web version](https://techieshelp.com/apps/cicd-pipeline-generator) |
| `generate_ansible_playbook` | Writes an Ansible playbook for a Debian or Red Hat server baseline (updates, packages, users and SSH keys, services, firewall ports, time zone, sysctl, cron, a templated file, reboot if needed), with an inventory and the commands to run it. [Web version](https://techieshelp.com/apps/ansible-snippet-generator) |
| `generate_iac_snippet` | Writes a Terraform (azurerm or AWS) or Bicep starter for a workload: network with subnets, storage, keys, logs and a VM, with consistent names and tags (owner, cost centre, environment). [Web version](https://techieshelp.com/apps/iac-snippet-generator) |
| `check_home_assistant_yaml` | Checks pasted Home Assistant YAML (automations, scripts, templates): parse errors with line numbers, unknown trigger and condition types, actions without an action, template mistakes and unknown entities (if you pass the entity list), and upgrades the pre-2024.10 syntax (trigger/condition/action lists, platform:, service:, data_template:) to the current one. [Web version](https://techieshelp.com/apps/home-assistant-yaml) |
| `build_esphome_config` | Writes ESPHome YAML for an ESP32 or ESP8266 board (Wi-Fi, encrypted API, OTA, fallback hotspot) with sensors, relays and LEDs, secrets as !secret references and a secrets.yaml template, and checks every pin against the chip's flash, strapping, input-only and ADC2 pins. Boards: esp32dev, c3, s3, d1mini, nodemcu. [Web version](https://techieshelp.com/apps/esphome-builder) |
| `translate_powershell_bash` | Finds the PowerShell and Bash commands for a common admin task (files, processes, services, networking, users, text and more), side by side, with notes. Categories: Files, Text, Processes, Services, Network, System, Scripting. [Web version](https://techieshelp.com/apps/powershell-bash-translator) |
| `run_jq` | Runs a jq filter (or a JSONPath expression) against JSON and returns the results, using the site’s own jq implementation (common filters, pipes, select, map, keys, length, object construction and more). [Web version](https://techieshelp.com/apps/jq-playground) |
| `check_homebridge_config` | Checks a Homebridge config.json with the rules Homebridge 2.5 applies at start-up: valid JSON (finds comments and trailing commas by line), bridge and child bridge usernames, setup codes HomeKit refuses, child bridges shared by platforms, port clashes with each other, the Homebridge UI and the accessory port range, duplicate names and the 149-accessory bridge limit; and, for 15 popular Verified plugins, the settings against each plugin’s own config.schema.json. Can also return a fresh username and setup code. [Web version](https://techieshelp.com/apps/homebridge-config-builder) |
| `analyze_email_headers` | Reads pasted email headers: every Received hop with the delay between them, SPF, DKIM and DMARC results from Authentication-Results, the sender, reply-to and return-path, spam verdicts, and findings that point at spoofing or delivery problems. [Web version](https://techieshelp.com/apps/email-header-analyzer) |
| `decode_certificate` | Decodes PEM certificates and certificate signing requests (one or a chain): subject, issuer, validity and days left, key type and size, signature algorithm, SANs, key usage, basic constraints, SHA-256 fingerprint, and warnings (expired, weak key, SHA-1, missing SANs). Private keys are refused, never read. [Web version](https://techieshelp.com/apps/ssl-certificate-csr-toolkit) |
| `build_csr` | Writes the OpenSSL config and command, and a Windows certreq INF, to create a private key and certificate signing request with SANs (key made on your machine; nothing secret passes through here), with warnings for common mistakes. [Web version](https://techieshelp.com/apps/ssl-certificate-csr-toolkit) |
| `build_security_headers` | Writes HTTP security headers (HSTS, Content-Security-Policy or report-only, frame-ancestors / X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP, CORP, COEP) as config for Nginx, Apache, Caddy, IIS, Cloudflare Pages / Netlify, Next.js, with warnings. Unset fields keep the web tool's example values. [Web version](https://techieshelp.com/apps/security-header-builder) |
| `translate_firewall_rule` | Writes one firewall rule (allow or deny, direction, protocol, sources, destinations, ports, logging, optional port-forward NAT) for iptables, nftables, ufw, Windows Firewall, Cisco ASA, pfSense / pf, Azure NSG, AWS security group. Unset fields keep the web tool's example rule. [Web version](https://techieshelp.com/apps/firewall-rule-translator) |
| `find_entra_role` | Finds the least-privileged Microsoft Entra ID admin role for a task (reset passwords, manage Conditional Access, read sign-in logs, manage apps and more), with alternatives, whether the role is privileged, and optionally the PowerShell to make a user eligible for it in PIM. Areas: Users, Groups, Licences, Authentication, Conditional Access, Logs and reports, Applications, Roles, Devices, Exchange, SharePoint, Teams, Security, Compliance, Tenant, Governance, Azure. [Web version](https://techieshelp.com/apps/entra-role-finder) |
| `find_graph_permission` | Finds the least-privileged Microsoft Graph permission for an API call (delegated and application), whether it needs admin consent, the Graph PowerShell cmdlet, and the Connect-MgGraph line for the calls found. Areas: Users, Groups, Licences, Mail, Calendar, Files, Teams, Identity, Apps, Devices, Security, Reports, Service, Planner. [Web version](https://techieshelp.com/apps/graph-permission-finder) |
| `build_linux_acl` | Writes setfacl and getfacl commands for POSIX ACLs on a file or folder (add, remove or replace entries, recursive, default ACLs for new files, capital X), shows the resulting getfacl view, and explains a pasted getfacl output. [Web version](https://techieshelp.com/apps/linux-acl-builder) |
| `build_m365_powershell` | Writes a ready-to-run PowerShell script for a Microsoft 365 admin task (Exchange Online, Microsoft Graph, Teams, SharePoint Online, Security & Compliance): connect with the right module and scopes, the cmdlets with your values, -WhatIf where it applies. Call with only "task" set to an unknown value to list tasks. Tasks: full-access, send-as, send-on-behalf, convert-shared, forwarding, ooo, create-shared, add-alias, primary-smtp, hide-gal, archive, litigation-hold, retention-policy, quota, regional, recover-items, inbox-rules, remove-inbox-rule, focused-inbox, mobile-devices, calendar, room-mailbox, room-policy, room-list, calendar-report, calendar-default, create-dl, dl-member, dl-export, dl-external, dynamic-dl, m365-group-member, m365-group-hide, mail-contact, message-trace, external-tag, block-sender, disclaimer, dkim, allow-forwarding, quarantine, mailflow-overview, mailbox-sizes, permission-report, forwarding-report, inactive-mailboxes, shared-licence-check, revoke, leaver, new-user, reset-password, update-user, enable-user, rename-upn, restore-user, tap, mfa-methods, invite-guest, guest-report, remove-stale-guests, group-member, create-group, user-groups, copy-groups, group-export, bulk-group-add, group-owner, empty-groups, licences, assign-licence, licence-report, disabled-licensed, bulk-licence, group-licence, disable-plans, admin-roles, assign-role, app-secrets, app-consents, stale-users, mfa-registration, new-users-report, intune-devices, user-devices, device-action, bulk-sync, bitlocker-key, stale-devices, autopilot, compliance-policies, sign-ins, audit-search, ca-report, security-check, compromised, mailbox-audit, content-search, retention, purview-overview, ediscovery-hold, new-team, team-member, teams-report, archive-team, teams-policy, teams-federation, phone-number, phone-report, call-forward, site-storage, site-admin, onedrive-access, site-sharing, site-quota, site-lock, new-site, restore-site, site-guests, tenant-sharing, preprovision-onedrive, version-trim, usage-report. [Web version](https://techieshelp.com/apps/powershell-admin-builder) |
| `build_copy_command` | Writes a robocopy (Windows) or rsync (Linux, macOS) command for copying, mirroring or moving folders, with retries, threads, exclusions, logging, SSH options and a dry run, explains every flag, and warns about mirrors that delete. Unset fields keep the web tool’s example values. [Web version](https://techieshelp.com/apps/robocopy-rsync-builder) |
| `size_virtualisation_hosts` | Works out how many hypervisor hosts a set of VMs needs (by CPU, RAM and storage, with right-sizing from real utilisation, overcommit ratios, headroom and N+x spares), and the physical cores to license for Windows Server and VMware. Unset fields keep the web tool’s example estate. [Web version](https://techieshelp.com/apps/vm-rightsizing-calculator) |
| `compare_reservations` | Compares on-demand, 1-year and 3-year commitments (reserved instances or savings plans) for an hourly price: cost over the term, effective hourly rate, saving, and the minimum usage at which each commitment pays off. Discounts are what you enter; check your provider’s price for the instance. [Web version](https://techieshelp.com/apps/reservation-breakeven) |
| `compare_vmware_exit` | Compares the cost of staying on VMware (VCF or VVF per-core subscriptions, 72-core minimum) with moving to Hyper-V, Proxmox VE or the cloud over a number of years: licences, hardware refresh, migration effort and training. List prices last checked December 2026; enter your own quotes where you have them. [Web version](https://techieshelp.com/apps/vmware-exit-calculator) |
| `compare_cloud_onprem_tco` | Projects the year-by-year and cumulative total cost of running workloads on-premises (servers and refresh, power with PUE, space, support, licences, network, staff) against the cloud (compute with commitment discounts, storage, egress, support, licences, migration, staff), and the year one becomes cheaper. Unset fields keep the web tool’s example. [Web version](https://techieshelp.com/apps/cloud-vs-onprem-tco) |
| `estimate_shutdown_savings` | Works out what switching dev and test VMs off outside working hours saves, and writes the Azure auto-shutdown/automation and AWS Instance Scheduler set-up for the schedule. [Web version](https://techieshelp.com/apps/dev-test-shutdown-savings) |
| `plan_storage_tiering` | Estimates what moving ageing object storage to cool, cold and archive tiers saves on Azure Blob or Amazon S3 (with retrieval costs), and writes the lifecycle policy JSON and the command to apply it. [Web version](https://techieshelp.com/apps/storage-lifecycle-savings) |
| `estimate_backup_storage` | Estimates backup repository size for a retention scheme (simple days or GFS daily/weekly/monthly/yearly, full copies or block clone), with data reduction, growth, an offsite copy, and how long full and incremental backups take over a link. [Web version](https://techieshelp.com/apps/backup-retention-calculator) |
| `estimate_egress_cost` | Estimates monthly data transfer charges on AWS and Azure: internet egress (tiered), cross-zone, inter-region and NAT gateway processing. Prices last checked December 2026. [Web version](https://techieshelp.com/apps/egress-cost-estimator) |
| `estimate_llm_cost` | Estimates monthly LLM API cost per model (Anthropic, OpenAI, Google) from tokens per request, cached share, requests per day and batch use, cheapest first. List prices last checked December 2026. [Web version](https://techieshelp.com/apps/llm-cost-estimator) |
| `estimate_llm_vram` | Works out the GPU memory a local LLM needs (weights at a quantisation, KV cache for the context and batch, overhead), whether it fits a GPU and roughly how fast it runs. Models: llama-3.2-1b, llama-3.2-3b, phi-3-mini, mistral-7b, qwen2.5-7b, llama-3.1-8b, gemma-2-9b, qwen2.5-14b, gemma-2-27b, qwen2.5-32b, qwen3-8b, qwen3-32b, qwen3-30b-a3b, gpt-oss-20b, gpt-oss-120b, mixtral-8x7b, llama-3.1-70b, qwen2.5-72b, llama-3.1-405b. GPUs: rtx3060, rtx4060ti16, rtx4070tis, rtx3090, rtx4090, rtx5090, rx7900xtx, l4, a6000, l40s, a100-40, a100-80, h100, h200, m4pro48, m3max128, m2ultra192. [Web version](https://techieshelp.com/apps/llm-vram-calculator) |
| `count_tokens` | Estimates how many tokens a text is for a model family (an estimate within about ±15%; the answer says how to count exactly), whether it fits a context window with an output reserve, and the cost per call and per batch. Families: openai, claude, gemini, llama, mistral, older. [Web version](https://techieshelp.com/apps/token-counter) |
| `convert_vm_size` | Finds the closest equivalent VM sizes across AWS, Azure and Google Cloud from a size name (e.g. m6i.xlarge, Standard_D4s_v5, n2-standard-4) or from vCPU and memory. Sizes from each provider’s docs, last checked December 2026; the newest generations aren’t listed yet. [Web version](https://techieshelp.com/apps/vm-size-converter) |
| `size_ups` | Sizes a UPS (watts with headroom, VA at the power factor, the next standard size) for a list of devices, and estimates battery runtime with inverter losses, usable depth, battery age and high-load (Peukert) effects. [Web version](https://techieshelp.com/apps/ups-runtime-estimator) |
| `format_sql` | Formats or minifies SQL for SQL Server (T-SQL), PostgreSQL, MySQL / MariaDB. Comments and strings are kept exactly. [Web version](https://techieshelp.com/apps/sql-formatter) |
| `diff_text` | Compares two texts as a unified diff, or two JSON/YAML documents key by key (structural: ignores key order and formatting). [Web version](https://techieshelp.com/apps/config-diff) |
| `generate_gitignore` | Builds a .gitignore from templates, with duplicates removed. Templates: node (Node.js), nextjs (Next.js), vite (React / Vite / Vue), python (Python), dotnet (.NET / C#), java (Java (Maven / Gradle)), go (Go), rust (Rust), php (PHP / Laravel), ruby (Ruby / Rails), swift (Swift / Xcode), android (Android / Kotlin), unity (Unity), powershell (PowerShell), terraform (Terraform), bicep (Bicep / ARM), ansible (Ansible), docker (Docker), k8s (Kubernetes / Helm), vscode (VS Code), jetbrains (JetBrains (IntelliJ, Rider, PyCharm)), visualstudio (Visual Studio), vim (Vim / Emacs), macos (macOS), windows (Windows), linux (Linux), secrets (Secrets and local config), logs (Logs and temp files). [Web version](https://techieshelp.com/apps/gitignore-generator) |
| `write_adr` | Writes an architecture decision record (ADR) in Markdown, in MADR or Nygard format, with a file name and a list of what is still missing. [Web version](https://techieshelp.com/apps/adr-generator) |
| `check_raci` | Builds a RACI matrix as Markdown or CSV and checks it: exactly one accountable role per task, someone responsible, and no overloaded roles. [Web version](https://techieshelp.com/apps/raci-matrix-builder) |
| `score_decision` | Scores options against weighted criteria, ranks them, and says how close the result is and which criteria would change the winner. [Web version](https://techieshelp.com/apps/decision-matrix) |
| `build_raid_log` | Builds a RAID log (risks, assumptions, issues, dependencies) with IDs, scores and ratings, sorted worst first, and flags missing owners, actions and overdue dates. [Web version](https://techieshelp.com/apps/raid-log-generator) |
| `write_incident_update` | Writes incident updates for each audience (status page, customer email, sms / push, service desk script, internal (teams / slack), executive update) at one stage of an incident, and checks them for gaps and over-promising. [Web version](https://techieshelp.com/apps/incident-comms-builder) |
| `write_postmortem` | Writes a blameless postmortem in Markdown from the timeline, contributing factors and actions; works out time to detect, mitigate and resolve, and flags blaming wording and weak actions. [Web version](https://techieshelp.com/apps/postmortem-generator) |
| `assess_change_risk` | Scores an IT change for impact and likelihood, gives its risk level, change type (standard, normal, emergency), approvals and mitigations, and writes the change summary. [Web version](https://techieshelp.com/apps/change-risk-assessment) |
| `incident_priority` | Works out an incident’s priority from its impact and urgency, with the reasons and example response, resolution and update targets. [Web version](https://techieshelp.com/apps/incident-priority-matrix) |
| `plan_migration_waves` | Groups applications that depend on each other, orders them into migration waves (a low-risk pilot first), and flags unknown or awkward dependencies. [Web version](https://techieshelp.com/apps/migration-wave-planner) |
| `build_capture_filter` | Builds matching packet capture filters: the BPF capture filter, the Wireshark display filter, and tcpdump, tshark and Windows pktmon commands. [Web version](https://techieshelp.com/apps/packet-capture-filter-builder) |
| `infer_schema` | Infers a schema from sample JSON, NDJSON or CSV and writes it as CREATE TABLE (PostgreSQL, SQL Server, Snowflake, BigQuery), JSON Schema, Avro, AWS Glue, Pydantic or TypeScript. [Web version](https://techieshelp.com/apps/schema-converter) |
| `plan_oncall_rota` | Builds a fair on-call rota around people’s leave, with primary and secondary cover, weekends and England and Wales bank holidays (known to the end of 2027) shared out; checks load and gaps. Output as Markdown, CSV or an iCalendar file. [Web version](https://techieshelp.com/apps/oncall-rota-planner) |
| `build_business_case` | Compares options over several years (cost, benefit, NPV, ROI, payback, IRR, optimism bias) and writes the business case in Markdown, with checks for weak spots. [Web version](https://techieshelp.com/apps/business-case-builder) |
| `write_log_query` | Writes one log search for several platforms: KQL (Log Analytics, Sentinel, ADX), SPL (Splunk), LogQL (Grafana Loki), Logs Insights (Amazon CloudWatch), ES\|QL (Elasticsearch, Kibana). Describe it as filters and an optional calculation. [Web version](https://techieshelp.com/apps/log-query-translator) |

## Licence

MIT. @techieshelp.com/mcp is maintained by Techies Help.
