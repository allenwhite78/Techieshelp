import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * MTA-STS (RFC 8461): a TXT record at _mta-sts.<domain> (v=STSv1; id=…) announces a policy served over HTTPS at
 * https://mta-sts.<domain>/.well-known/mta-sts.txt with version, mode (enforce, testing or none), mx patterns and
 * max_age. Senders cache the policy, check the MX matches, and require STARTTLS with a valid certificate; in enforce
 * mode they don't deliver if that fails. TLS-RPT (RFC 8460): a TXT record at _smtp._tls.<domain> (v=TLSRPTv1;
 * rua=…) where senders send daily JSON reports of TLS successes and failures. DANE (RFC 7672) is the DNSSEC-based
 * alternative. Domains are fictional.
 */
export const mtaStsTlsRpt: Scene = {
  slug: 'mta-sts-tls-rpt',
  title: 'MTA-STS and TLS-RPT: enforcing TLS between mail servers',
  summary: 'How MTA-STS makes sending servers insist on encrypted, verified delivery to your domain, how the policy is published and cached, and how TLS-RPT reports tell you when delivery fails.',
  category: 'email',
  notation: 'sequence',
  canvas: { w: 1200, h: 640 },
  nodes: lifelines([{ id: 'sender', label: 'Fabrikam mail server' }, { id: 'dns', label: 'DNS' }, { id: 'web', label: 'mta-sts.contoso.com' }, { id: 'mx', label: 'mx1.contoso.com' }, { id: 'rpt', label: 'TLS report mailbox' }], 1200, { w: 200 }),
  edges: messages([
    ['txt', 'sender', 'dns', 'TXT _mta-sts.contoso.com?'],
    ['txtr', 'dns', 'sender', 'v=STSv1; id=20261218', true],
    ['pol', 'sender', 'web', 'GET /.well-known/mta-sts.txt (HTTPS)'],
    ['polr', 'web', 'sender', 'mode: enforce, mx: mx1.contoso.com', true],
    ['mxq', 'sender', 'dns', 'MX contoso.com?'],
    ['mxr', 'dns', 'sender', 'mx1.contoso.com', true],
    ['tls', 'sender', 'mx', 'STARTTLS: certificate must match mx1'],
    ['tlsok', 'mx', 'sender', 'TLS 1.3 up, then the message', true],
    ['report', 'sender', 'rpt', 'Daily TLS report (JSON)'],
  ], { y0: 120, step: 54 }),
  steps: [
    {
      id: 'problem', title: 'Server-to-server TLS is optional',
      caption: 'Mail servers encrypt with STARTTLS only if both sides offer it, and they don’t usually check certificates. An attacker on the path can strip the STARTTLS offer or answer with a fake MX, and the sender quietly falls back to plain text.',
      actions: [{ do: 'highlight', target: 'mx', colour: 'amber' }, { do: 'badge', target: 'sender', text: 'TLS if offered, unverified', tone: 'warn' }],
    },
    {
      id: 'txt', title: 'The sender looks for a policy',
      caption: 'Before delivering to contoso.com, a sender that supports MTA-STS looks up a TXT record at _mta-sts.contoso.com. It holds a version and an id; the id changes whenever the policy changes, so senders know to fetch it again.',
      actions: [{ do: 'draw', edge: 'txt' }, { do: 'packet', edge: 'txt', label: 'TXT?' }, { do: 'draw', edge: 'txtr', at: 900 }, { do: 'packet', edge: 'txtr', label: 'id', colour: 'lime', at: 900 }],
    },
    {
      id: 'policy', title: 'Fetch the policy over HTTPS',
      caption: 'The policy file is served from https://mta-sts.contoso.com/.well-known/mta-sts.txt with a valid web certificate, which an attacker can’t fake. It lists the mode, the allowed MX host names and how long to cache it (max_age).',
      actions: [{ do: 'draw', edge: 'pol' }, { do: 'packet', edge: 'pol', label: 'GET', locked: true }, { do: 'draw', edge: 'polr', at: 900 }, { do: 'packet', edge: 'polr', label: 'policy', colour: 'lime', at: 900, locked: true }],
    },
    {
      id: 'mx', title: 'Check the MX is allowed',
      caption: 'The sender looks up the MX record as usual, then checks the answer against the policy’s mx list. A forged MX pointing somewhere else doesn’t match, so the sender won’t use it.',
      actions: [{ do: 'draw', edge: 'mxq' }, { do: 'packet', edge: 'mxq', label: 'MX?' }, { do: 'draw', edge: 'mxr', at: 900 }, { do: 'packet', edge: 'mxr', label: 'mx1', colour: 'lime', at: 900 }, { do: 'badge', target: 'sender', text: 'MX matches policy ✓', tone: 'ok', at: 1500 }],
    },
    {
      id: 'tls', title: 'TLS with a valid certificate, or no delivery',
      caption: 'The sender requires STARTTLS and a certificate that is valid and matches mx1.contoso.com. In enforce mode, if that fails it doesn’t deliver: it keeps the message queued and eventually bounces it. In testing mode it delivers anyway and reports.',
      actions: [{ do: 'draw', edge: 'tls' }, { do: 'packet', edge: 'tls', label: 'STARTTLS' }, { do: 'draw', edge: 'tlsok', at: 900 }, { do: 'packet', edge: 'tlsok', label: 'message', colour: 'lime', at: 900, locked: true }],
    },
    {
      id: 'tlsrpt', title: 'TLS-RPT: reports on what happened',
      caption: 'A second TXT record, _smtp._tls.contoso.com, gives an address for reports. Senders such as Google and Microsoft send a daily JSON summary of successful and failed TLS sessions, including failures your own logs never see.',
      actions: [{ do: 'draw', edge: 'report' }, { do: 'packet', edge: 'report', label: 'report.json', colour: 'cyan' }, { do: 'badge', target: 'rpt', text: '2 failures: cert expired', tone: 'warn', at: 900 }],
    },
    {
      id: 'rollout', title: 'Rolling it out safely',
      caption: 'Publish TLS-RPT first, then MTA-STS in testing mode, and read the reports for a few weeks. Move to enforce once there are no failures. Every time you change MX hosts or the policy, update the file and change the id.',
      actions: [{ do: 'highlight', target: ['web', 'rpt'], colour: 'lime' }, { do: 'badge', target: 'web', text: 'testing → enforce', tone: 'ok' }],
    },
    {
      id: 'dane', title: 'MTA-STS or DANE',
      caption: 'DANE does the same job using TLSA records in a DNSSEC-signed zone, with no web server. MTA-STS needs no DNSSEC but trusts public web certificates. Many domains publish both; check which ones your mail provider supports.',
      actions: [{ do: 'highlight', target: ['dns', 'web'], colour: 'violet' }],
    },
  ],
  related: { tools: ['domain-health-check', 'dns-record-generator', 'email-auth-record-generator'], walkthroughs: ['dnssec-validation', 'tls-13-handshake', 'mail-flow-spf-dkim-dmarc'] },
}
