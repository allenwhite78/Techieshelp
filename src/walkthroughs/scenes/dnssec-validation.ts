import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * DNSSEC validation (RFC 4033–4035): records are signed in RRSIG records; public keys are DNSKEY records, usually a
 * KSK that signs the DNSKEY set and a ZSK that signs the zone's other records. The parent publishes a DS record (a
 * hash of the child's KSK), signed by the parent. A validating resolver starts from the root trust anchor and
 * follows DS → DNSKEY down to the zone, sets the AD bit on a validated answer, and returns SERVFAIL for bogus data.
 * A zone with no DS in its parent is insecure and answered normally. The DO bit asks for DNSSEC records; CD turns
 * validation off for testing. Domain and addresses are fictional (contoso.com, 203.0.113.0/24, RFC 5737).
 */
export const dnssecValidation: Scene = {
  slug: 'dnssec-validation',
  title: 'DNSSEC: how a resolver validates an answer',
  summary: 'How a validating resolver checks a DNS answer: the root trust anchor, DS and DNSKEY records down the chain, RRSIG signatures, the AD flag, and why a broken chain gives SERVFAIL.',
  category: 'networking',
  notation: 'sequence',
  canvas: { w: 1200, h: 620 },
  nodes: lifelines([{ id: 'client', label: 'Laptop' }, { id: 'resolver', label: 'Validating resolver' }, { id: 'root', label: 'Root (.)' }, { id: 'tld', label: '.com' }, { id: 'zone', label: 'contoso.com' }], 1200, { w: 200 }),
  edges: messages([
    ['q', 'client', 'resolver', 'A www.contoso.com?'],
    ['rootq', 'resolver', 'root', 'DNSKEY for the root, DS for com (DO bit)'],
    ['rootr', 'root', 'resolver', 'keys + signed DS for com', true],
    ['tldq', 'resolver', 'tld', 'DNSKEY for com, DS for contoso.com'],
    ['tldr', 'tld', 'resolver', 'keys + signed DS for contoso.com', true],
    ['zq', 'resolver', 'zone', 'DNSKEY and A for www'],
    ['zr', 'zone', 'resolver', 'A 203.0.113.80 + RRSIG, DNSKEY + RRSIG', true],
    ['ans', 'resolver', 'client', 'A 203.0.113.80, AD flag set', true],
  ], { y0: 130, step: 56 }),
  steps: [
    {
      id: 'why', title: 'Plain DNS can be forged',
      caption: 'Ordinary DNS answers carry no proof of where they came from, so a forged answer can send you to the wrong server (cache poisoning). DNSSEC adds signatures to answers. It proves they’re genuine; it doesn’t encrypt them.',
      actions: [{ do: 'draw', edge: 'q' }, { do: 'packet', edge: 'q', label: 'A www?' }, { do: 'highlight', target: 'resolver', colour: 'amber' }],
    },
    {
      id: 'anchor', title: 'Start from the trust anchor',
      caption: 'The validating resolver ships with one key it trusts: the root zone’s key-signing key. Everything else must chain back to it. It asks with the DO bit set, so servers include their signatures.',
      actions: [{ do: 'badge', target: 'resolver', text: 'trust anchor: root KSK', tone: 'ok', sticky: true }, { do: 'draw', edge: 'rootq' }, { do: 'packet', edge: 'rootq', label: 'DO' }],
    },
    {
      id: 'root', title: 'The root vouches for .com',
      caption: 'The root returns its DNSKEY set, signed with the root KSK, and a DS record for .com: a hash of .com’s key-signing key, signed by the root. Now the resolver knows which .com key to trust.',
      actions: [{ do: 'draw', edge: 'rootr' }, { do: 'packet', edge: 'rootr', label: 'DS com', colour: 'lime' }, { do: 'badge', target: 'root', text: 'DS com ✓', tone: 'ok', at: 900 }],
    },
    {
      id: 'tld', title: '.com vouches for contoso.com',
      caption: 'The same again one level down: .com’s DNSKEY set must match the DS the root signed, and .com returns a signed DS for contoso.com. This DS is what the domain owner gives the registrar when DNSSEC is switched on.',
      actions: [{ do: 'draw', edge: 'tldq' }, { do: 'packet', edge: 'tldq', label: 'DO' }, { do: 'draw', edge: 'tldr', at: 900 }, { do: 'packet', edge: 'tldr', label: 'DS contoso', colour: 'lime', at: 900 }, { do: 'badge', target: 'tld', text: 'DS contoso.com ✓', tone: 'ok', at: 1700 }],
    },
    {
      id: 'zone', title: 'The zone signs its records',
      caption: 'contoso.com returns its DNSKEY set and the A record, each with an RRSIG. The key-signing key, which must hash to the DS from .com, signs the key set; the zone-signing key signs the records. Each signature has an expiry date.',
      actions: [{ do: 'draw', edge: 'zq' }, { do: 'packet', edge: 'zq', label: 'DO' }, { do: 'draw', edge: 'zr', at: 900 }, { do: 'packet', edge: 'zr', label: 'A + RRSIG', colour: 'violet', at: 900 }, { do: 'badge', target: 'zone', text: 'RRSIG valid ✓', tone: 'ok', at: 1700 }],
    },
    {
      id: 'ad', title: 'Validated: the AD flag',
      caption: 'Every link checks out, so the resolver answers with the AD (authenticated data) flag set and caches the result. The laptop usually trusts its resolver to do this work rather than validating itself.',
      actions: [{ do: 'draw', edge: 'ans' }, { do: 'packet', edge: 'ans', label: 'AD', colour: 'lime' }, { do: 'badge', target: 'client', text: 'answer authenticated', tone: 'ok', at: 900 }],
    },
    {
      id: 'servfail', title: 'A broken chain means SERVFAIL',
      caption: 'If a signature has expired or the DS doesn’t match any key, the answer is bogus and the resolver returns SERVFAIL: the site disappears for everyone using a validating resolver. A domain with no DS isn’t validated and resolves as usual.',
      actions: [{ do: 'badge', target: 'resolver', text: 'bogus → SERVFAIL', tone: 'fail' }, { do: 'highlight', target: ['tld', 'zone'], colour: 'rose' }],
    },
    {
      id: 'troubleshoot', title: 'Common causes and checks',
      caption: 'The classic outage: moving DNS to a new provider but leaving the old DS at the registrar. Others are expired signatures and botched key rollovers. Compare dig +dnssec with dig +cd: if +cd works, DNSSEC is the problem.',
      actions: [{ do: 'highlight', target: 'tld', colour: 'amber' }, { do: 'badge', target: 'tld', text: 'old DS left behind?', tone: 'warn' }],
    },
  ],
  related: { tools: ['domain-health-check', 'dns-lookup', 'dns-record-generator'], walkthroughs: ['dns-resolution', 'pki-certificate-chain'] },
}
