/**
 * Execution trust text (APP_PRINCIPLES 1.3), shared by the tool page badge and the Markdown twin so they
 * always say the same thing. Driven by the CMS "Processing" field; lookup tools also name where the value
 * the reader types is sent (focus plan C.2.3), because "nothing leaves the browser" isn't true for them.
 */
export type Trust = { icon: string; text: string; server?: boolean }

/** Where each lookup tool sends what the reader types. Keep in step with the tool's fetch calls. */
export const LOOKUP_DESTINATIONS: Record<string, string> = {
  'dns-lookup': 'The name or address you enter goes to the public DNS resolver you pick (Cloudflare or Google).',
  'reverse-dns-checker': 'The address you enter, and the names it points to, go to the public DNS resolver you pick (Cloudflare or Google).',
  'dns-propagation-checker': 'The name you enter goes to Cloudflare’s and Google’s public DNS resolvers.',
  'rdap-lookup': 'The domain, IP address or AS number you enter goes to IANA’s RDAP directory and to the registry that holds the record.',
  'mail-flow-troubleshooter': 'Bounce messages you paste stay in this page. If you run the domain check, the domain goes to the public DNS resolver you pick (Cloudflare or Google).',
  'domain-health-check':
    'The domain goes to the DNS resolver you pick (Cloudflare or Google), server addresses go to RIPEstat for the RPKI check, and the domain’s own website is asked for its security.txt. Only joining the Hall of Fame sends the domain to us.',
}

export function trustFor(processing: string | null | undefined, slug?: string | null): Trust {
  if (processing === 'local-ai') return { icon: '🔒', text: 'Runs on your device. The model downloads once; your data never leaves.' }
  if (processing === 'ai') return { icon: '☁', text: 'Core tool runs in your browser. The optional AI feature sends only what it shows you.', server: true }
  if (processing === 'lookup') {
    const where = (slug && LOOKUP_DESTINATIONS[slug]) || 'What you enter goes to public DNS or registry services.'
    const ours = slug === 'domain-health-check' ? '' : ' Nothing goes to our server.'
    return { icon: '🔎', text: `Runs in your browser. ${where}${ours}` }
  }
  if (processing === 'echo') return { icon: '🔒', text: 'Our server only reads your own IP address from this connection. Nothing is logged.' }
  return { icon: '🔒', text: 'Runs in your browser. Your data never leaves this device.' }
}
