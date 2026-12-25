/** Writes packages/mcp/README.md from the tool registry and client snippets: `npm run mcp:readme`. */
import { writeFileSync } from 'node:fs'
import { MCP_TOOLS, pageUrl } from '../../src/mcp/tools'
import { MCP_CLIENTS, MCP_COMMAND, MCP_PACKAGE } from '../../src/mcp/meta'

export function readme(): string {
  return [
    '# Techies Help MCP server',
    '',
    `Free IT tools for AI assistants, from [techieshelp.com](https://techieshelp.com/mcp). ${MCP_TOOLS.length} tools: subnets, DNS and email records, CVSS, cron, regex, JWTs, timestamps, IT end-of-support dates, config generators for Docker, Kubernetes, systemd, reverse proxies, CI/CD, Ansible, Terraform and Home Assistant, cost and sizing calculators (hosts, VMware exit, reservations, TCO, egress, LLM cost and VRAM, backup, UPS), document builders (ADRs, RACI, RAID logs, postmortems, incident updates, business cases, SLAs, data contracts), IoT and radio engineering (battery life, LoRaWAN airtime, link budgets, Modbus), cloud and operations planning (Azure names, tags, budgets, alert rules, VPN tunnels, health checks, retries, Kubernetes cost), data and AI planning (retention, data quality, RAG, AI return on investment, the EU AI Act), and admin helpers: email headers, bounce messages, Windows 11 readiness, certificates, security headers, firewall rules, Entra roles, Graph permissions and Microsoft 365 PowerShell.`,
    '',
    '- **Runs locally** over stdio. **No network calls, no telemetry, nothing stored.**',
    '- **Same answers as the website:** it uses the same code, checked by the same tests.',
    '- Each result ends with a link to the full tool on techieshelp.com.',
    '',
    '## Set up',
    '',
    `Needs Node.js 20 or later. The server runs with \`${MCP_COMMAND}\`.`,
    '',
    ...MCP_CLIENTS.flatMap((c) => [`### ${c.name}`, '', `${c.where}:`, '', '```' + c.lang, c.code, '```', '']),
    '## Tools',
    '',
    '| Tool | What it does |',
    '|---|---|',
    ...MCP_TOOLS.map((t) => `| \`${t.name}\` | ${t.description.replace(/\|/g, '\\|')} [Web version](${pageUrl(t.slug)}) |`),
    '',
    '## Licence',
    '',
    `MIT. ${MCP_PACKAGE} is maintained by Techies Help.`,
    '',
  ].join('\n')
}

if (process.argv[1]?.endsWith('make-readme.ts')) {
  writeFileSync(new URL('./README.md', import.meta.url), readme())
  console.log('wrote packages/mcp/README.md')
}
