import type { Metadata } from 'next'
import Link from '../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import CopyButton from '@/components/CopyButton'
import CategoryLinks from '@/components/CategoryLinks'
import JsonLd from '@/components/JsonLd'
import { Faq, InShort } from '@/components/Blocks'
import { faqLd, pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'
import { MCP_CLIENTS, MCP_COMMAND, MCP_PACKAGE, MCP_RELEASED } from '@/mcp/meta'
import { MCP_TOOLS } from '@/mcp/tools'

const TITLE = 'Use Techies Help from your AI assistant (MCP)'
const DESCRIPTION = 'A free MCP server that gives Claude, Copilot, Grok Build and other AI assistants Techies Help’s IT tools. It runs on your computer and sends nothing.'
const IN_SHORT = `The Techies Help MCP server lets AI assistants such as Claude, GitHub Copilot and Grok Build (formerly Cursor) use ${MCP_TOOLS.length} of our tools directly: subnet planning, DNS and email records, CVSS, cron, regex, JWTs, timestamps, IT end-of-support dates, config generators for Docker, Kubernetes, systemd, reverse proxies, CI/CD, Ansible, Terraform and Home Assistant, cost and sizing calculators (hosts, VMware exit, reservations, TCO, egress, LLM cost and VRAM, backup, UPS), document builders (ADRs, RACI, RAID logs, postmortems, incident updates, business cases, SLAs, data contracts), IoT and radio engineering (battery life, LoRaWAN airtime, link budgets, Modbus), cloud and operations planning (Azure names, tags, budgets, alert rules, VPN tunnels, health checks, retries, Kubernetes cost), data and AI planning (retention, data quality, RAG, AI return on investment, the EU AI Act), and admin helpers: email headers, bounce messages, Windows 11 readiness, certificates, security headers, firewall rules, Entra roles, Graph permissions and Microsoft 365 PowerShell. It runs on your own computer, makes no network calls and stores nothing, and it gives the same answers as the tools on this site.`

const FAQS = [
  { question: 'What is MCP?', answer: 'The Model Context Protocol is an open standard that lets AI assistants call tools. An MCP server describes its tools; the assistant decides when to use them and shows you the results.' },
  { question: 'Does it send my data anywhere?', answer: 'No. The server runs on your computer over standard input and output. It makes no network calls, has no telemetry and stores nothing. Your AI assistant sees the inputs and results, as with anything you ask it.' },
  { question: 'Is it free?', answer: 'Yes. The package is free and open source under the MIT licence. The tool logic is the same code that runs the tools on this site.' },
  { question: 'Why aren’t all the tools included?', answer: 'Tools are added in batches, each with tests that check it gives the same answers as the site. A few can’t work this way: the ones that need a browser feature such as Web Bluetooth, run an AI model in your browser, or look things up on the internet.' },
  { question: 'What do I need?', answer: 'Node.js 20 or later, and an AI app that supports MCP servers, such as Claude Desktop, Claude Code, VS Code with GitHub Copilot, or Grok Build (formerly Cursor).' },
]

export const metadata: Metadata = pageMeta({ title: TITLE, description: DESCRIPTION, path: '/mcp', kicker: 'For AI assistants', noindex: !MCP_RELEASED })

export default function McpPage() {
  const groups = new Map<string, typeof MCP_TOOLS>()
  for (const t of MCP_TOOLS) groups.set(t.slug, [...(groups.get(t.slug) ?? []), t])
  return (
    <div className="wrap mcp-page">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'SoftwareApplication',
              name: 'Techies Help MCP server',
              applicationCategory: 'DeveloperApplication',
              operatingSystem: 'Windows, macOS, Linux (Node.js 20+)',
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
              url: absoluteUrl('/mcp'),
              description: DESCRIPTION,
              license: 'https://opensource.org/licenses/MIT',
              ...(MCP_RELEASED ? { downloadUrl: `https://www.npmjs.com/package/${MCP_PACKAGE}` } : {}),
            },
            faqLd(FAQS, absoluteUrl('/mcp')),
          ].filter(Boolean),
        }}
      />
      <div className="head-split">
        <header className="page-head">
          <Breadcrumbs items={[{ name: 'Tools', href: '/apps' }, { name: 'AI assistants (MCP)', href: '/mcp' }]} />
          <span className="eyebrow">For AI assistants</span>
          <h1>Use Techies Help from your AI assistant</h1>
          <p className="lede">Ask Claude, Copilot or Grok Build to plan your subnets, check an SPF record or score a CVSS vector, and it uses the same tools as this site, running on your own computer.</p>
          {!MCP_RELEASED && <p className="callout info" role="status"><strong>Coming soon.</strong> The package is being published to npm. The set-up below will work once it is live.</p>}
          {MCP_RELEASED && (
            <p className="muted">
              Published on npm as <a href={`https://www.npmjs.com/package/${MCP_PACKAGE}`} rel="noopener" target="_blank">{MCP_PACKAGE}</a> and listed in the official{' '}
              <a href="https://registry.modelcontextprotocol.io/v0/servers?search=com.techieshelp" rel="noopener" target="_blank">MCP Registry</a> as <code>com.techieshelp/tools</code>.
            </p>
          )}
          <p className="muted">New to MCP? <Link href="/walkthroughs/model-context-protocol">Watch how an AI assistant calls a tool over MCP, step by step →</Link> Then see <Link href="/walkthroughs/mcp-stdio-tool-call">every message in a local tool call</Link>, <Link href="/walkthroughs/mcp-remote-oauth">how remote servers sign you in</Link> and <Link href="/walkthroughs/where-mcp-fits">where MCP fits next to function calling</Link>.</p>
          <CategoryLinks category="mcp" />
        </header>
        <InShort text={IN_SHORT} />
      </div>

      <section aria-labelledby="install">
        <h2 className="sub" id="install">Set it up</h2>
        <p>
          You need <a href="https://nodejs.org/" rel="noopener" target="_blank">Node.js 20 or later</a>. The server runs with <code>{MCP_COMMAND}</code>; add it to your AI app:
        </p>
        <div className="mcp-clients">
          {MCP_CLIENTS.map((c) => (
            <figure key={c.name} className="codeblock">
              <div className="codeblock-bar">
                <span>{c.name}: {c.where}</span>
                <CopyButton text={c.code} />
              </div>
              <pre tabIndex={0}><code data-lang={c.lang}>{c.code}</code></pre>
            </figure>
          ))}
        </div>
        <p className="muted">Then ask in plain words, for example: “Plan subnets in 10.20.0.0/16 for an app tier of 200 hosts and a data tier of 50, on Azure”, or “Is this SPF record valid? v=spf1 include:spf.protection.outlook.com -all”.</p>
      </section>

      <section aria-labelledby="tools">
        <h2 className="sub" id="tools">The tools ({MCP_TOOLS.length})</h2>
        <p>Each answer ends with a link to the full tool on this site, where you can see the working and export the result.</p>
        <ul className="mcp-tools">
          {[...groups.entries()].map(([slug, ts]) => (
            <li key={slug}>
              <Link href={`/apps/${slug}`}><b>{ts[0]!.title}</b></Link>
              <span className="mono muted">{ts.map((t) => t.name).join(', ')}</span>
              <span>{ts[0]!.description}</span>
            </li>
          ))}
        </ul>
        <p className="muted">More tools are added in batches. Every new tool on the site is either added here or listed with the reason it can’t be.</p>
      </section>

      <section aria-labelledby="privacy">
        <h2 className="sub" id="privacy">Privacy and licence</h2>
        <ul>
          <li><b>Runs locally.</b> The server is a small Node.js program on your computer that talks to your AI app over standard input and output.</li>
          <li><b>Sends nothing.</b> No network calls, no telemetry, no accounts and nothing stored.</li>
          <li><b>Same answers as the site.</b> It uses the same code as the tools here, and the same tests check both.</li>
          <li><b>Open source.</b> MIT licence. The <Link href="/privacy">privacy notice</Link> covers this site.</li>
        </ul>
      </section>

      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions people ask</h2>
        <Faq items={FAQS} />
      </section>
    </div>
  )
}
