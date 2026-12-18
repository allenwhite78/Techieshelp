import type { Scene } from '../types'

/**
 * Forwarding and authentication: SPF (RFC 7208) checks the connecting IP against the envelope sender's domain, so a
 * forwarder's IP fails the original sender's SPF. DKIM (RFC 6376) survives unchanged forwarding but breaks when the
 * forwarder edits the body or signed headers (footers, subject tags). DMARC (RFC 7489) needs an aligned pass. SRS
 * rewrites the envelope sender so SPF passes for the forwarder, but that domain doesn't align with From. ARC
 * (RFC 8617) adds ARC-Authentication-Results, ARC-Message-Signature and ARC-Seal so a receiver that trusts the sealer
 * can honour the original results. Microsoft 365 lets admins list trusted ARC sealers. Domains are fictional.
 */
export const forwardingSpfArc: Scene = {
  slug: 'forwarding-spf-arc',
  title: 'Why forwarding breaks SPF, and how ARC helps',
  summary: 'What happens to SPF, DKIM and DMARC when a message is forwarded or passes through a mailing list, why SRS doesn’t fix DMARC, and how ARC lets a trusted forwarder vouch for the original checks.',
  category: 'email',
  notation: 'network',
  canvas: { w: 1200, h: 360 },
  nodes: [
    { id: 'fabrikam', kind: 'net:server', label: 'Fabrikam mail server', sublabel: 'sends as news@fabrikam.com', x: 30, y: 200, w: 220, h: 110 },
    { id: 'contoso', kind: 'net:server', label: 'Contoso mail server', sublabel: 'forwards bob@contoso.com', x: 480, y: 200, w: 220, h: 110 },
    { id: 'litware', kind: 'net:server', label: 'Litware Mail', sublabel: 'Bob’s personal mailbox', x: 930, y: 200, w: 220, h: 110 },
    { id: 'dns', kind: 'net:dns', label: 'DNS', sublabel: 'SPF, DKIM, DMARC records', x: 705, y: 20, w: 200, h: 100 },
  ],
  edges: [
    { id: 'hop1', from: 'fabrikam', to: 'contoso', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'hop2', from: 'contoso', to: 'litware', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'lookup', from: 'litware', to: 'dns', kind: 'net:link', fromSide: 'top', toSide: 'right', hidden: true },
  ],
  steps: [
    {
      id: 'original', title: 'The first hop passes',
      caption: 'Fabrikam sends a newsletter to bob@contoso.com. Contoso checks it: the connecting IP is listed in fabrikam.com’s SPF record, the DKIM signature is valid, and both align with the From domain, so DMARC passes.',
      actions: [{ do: 'packet', edge: 'hop1', label: 'SPF ✓ DKIM ✓' }, { do: 'badge', target: 'contoso', text: 'DMARC pass', tone: 'ok', at: 900 }],
    },
    {
      id: 'forward', title: 'Bob forwards everything',
      caption: 'Bob has a rule that forwards all his mail to his personal Litware address. Contoso sends the message on, still showing From: news@fabrikam.com, but now from Contoso’s own IP address.',
      actions: [{ do: 'packet', edge: 'hop2', label: 'From: fabrikam.com' }, { do: 'highlight', target: 'contoso', colour: 'violet' }],
    },
    {
      id: 'spf-fail', title: 'SPF fails at the second hop',
      caption: 'Litware checks SPF for fabrikam.com against the connecting IP, which belongs to Contoso. Fabrikam’s SPF record doesn’t list it, so SPF fails. That’s expected: SPF only ever describes the first hop.',
      actions: [{ do: 'show', target: 'lookup' }, { do: 'packet', edge: 'lookup', label: 'SPF fabrikam.com?' }, { do: 'badge', target: 'litware', text: 'SPF fail (Contoso IP)', tone: 'warn', at: 900 }],
    },
    {
      id: 'dkim-saves', title: 'DKIM usually saves it',
      caption: 'The DKIM signature travels inside the message. If Contoso forwards it untouched, the signature still verifies and still aligns with fabrikam.com, so DMARC passes on DKIM alone. This is why DKIM matters more than SPF.',
      actions: [{ do: 'badge', target: 'litware', text: 'DKIM ✓ → DMARC pass', tone: 'ok' }, { do: 'highlight', target: 'fabrikam', colour: 'lime' }],
    },
    {
      id: 'dkim-breaks', title: 'Until the forwarder changes the message',
      caption: 'Mailing lists and some gateways add footers, rewrite links or tag the subject with “[External]”. Any change to the signed content breaks DKIM. With SPF and DKIM both failing, Fabrikam’s p=reject policy tells Litware to reject it.',
      actions: [{ do: 'packet', edge: 'hop2', label: 'subject tagged', colour: 'amber' }, { do: 'badge', target: 'litware', text: 'DMARC fail → reject', tone: 'fail', at: 900 }],
    },
    {
      id: 'srs', title: 'SRS fixes SPF, not DMARC',
      caption: 'Sender Rewriting Scheme changes the envelope sender to an address at contoso.com, so SPF passes for Contoso and bounces go back via Contoso. But contoso.com doesn’t match the From domain, so SRS gives DMARC no aligned pass.',
      actions: [{ do: 'badge', target: 'contoso', text: 'SRS: envelope → contoso.com', tone: 'ok' }, { do: 'badge', target: 'litware', text: 'SPF ✓ but not aligned', tone: 'warn', at: 600 }],
    },
    {
      id: 'arc', title: 'ARC: the forwarder vouches',
      caption: 'With ARC, Contoso records the results it saw (SPF, DKIM and DMARC passed) in an ARC-Authentication-Results header and seals the chain with its own signature. If Litware trusts Contoso as a sealer, it can accept the message despite the failures.',
      actions: [{ do: 'packet', edge: 'hop2', label: 'ARC sealed', colour: 'lime', locked: true }, { do: 'badge', target: 'litware', text: 'trusts Contoso’s ARC seal', tone: 'ok', at: 900 }],
    },
    {
      id: 'practice', title: 'In practice',
      caption: 'ARC only helps where the receiver trusts the sealer; big providers decide for themselves. In Microsoft 365 you can list a third-party filtering service as a trusted ARC sealer. Senders should always DKIM-sign; forwarders should avoid editing messages.',
      actions: [{ do: 'highlight', target: ['fabrikam', 'contoso', 'litware'], colour: 'lime' }, { do: 'dim', except: ['fabrikam', 'contoso', 'litware', 'hop1', 'hop2'] }],
    },
  ],
  related: { tools: ['email-auth-record-generator', 'email-header-analyzer', 'domain-health-check'], walkthroughs: ['mail-flow-spf-dkim-dmarc', 'bulk-sender-requirements'] },
}
