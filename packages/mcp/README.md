# Techies Help MCP server

Free IT tools for AI assistants, from [techieshelp.com](https://techieshelp.com/mcp). 29 tools: subnets, DNS and email records, CVSS, cron, regex, JWTs, timestamps and more.

- **Runs locally** over stdio. **No network calls, no telemetry, nothing stored.**
- **Same answers as the website:** it uses the same code, checked by the same tests.
- Each result ends with a link to the full tool on techieshelp.com.

## Set up

Needs Node.js 20 or later. The server runs with `npx -y @techieshelp/mcp`.

### Claude Desktop

Settings → Developer → Edit config (claude_desktop_config.json), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "techieshelp": {
      "command": "npx",
      "args": [
        "-y",
        "@techieshelp/mcp"
      ]
    }
  }
}
```

### Claude Code

In a terminal:

```bash
claude mcp add techieshelp -- npx -y @techieshelp/mcp
```

### VS Code (GitHub Copilot agent mode)

.vscode/mcp.json in your workspace:

```json
{
  "servers": {
    "techieshelp": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@techieshelp/mcp"
      ]
    }
  }
}
```

### Cursor

~/.cursor/mcp.json (or .cursor/mcp.json in a project):

```json
{
  "mcpServers": {
    "techieshelp": {
      "command": "npx",
      "args": [
        "-y",
        "@techieshelp/mcp"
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

## Licence

MIT. @techieshelp/mcp is maintained by Techies Help.
