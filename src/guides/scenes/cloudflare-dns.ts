import type { Scene } from '../../walkthroughs/types'

/** G3 core: moving a domain's DNS to Cloudflare. DNSSEC off, records checked, nameservers switched at the registrar, DNSSEC back on. Network notation, no vendor logos. */
const N = { w: 190, h: 104 }
export const cloudflareDnsScene: Scene = {
  slug: 'guide-cloudflare-dns',
  title: 'Moving a domain’s DNS to Cloudflare',
  summary: 'The registrar’s nameserver delegation decides which DNS provider answers for the domain. The move checks DNSSEC, copies every record to Cloudflare, tests Cloudflare’s answers, switches the delegation, then signs the zone again.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 460 },
  nodes: [
    { id: 'resolver', kind: 'net:dns', label: 'Resolvers', sublabel: '1.1.1.1, 8.8.8.8, ISPs', x: 30, y: 180, ...N },
    { id: 'registrar', kind: 'net:server', label: 'Registrar', sublabel: 'NS and DS for {{domain}}', x: 330, y: 180, ...N },
    { id: 'oldDns', kind: 'net:server', label: 'Old DNS provider', sublabel: 'current records', x: 660, y: 40, ...N },
    { id: 'cloudflare', kind: 'net:cloud', label: 'Cloudflare DNS', sublabel: '{{cfNs1}}', x: 660, y: 320, ...N, hidden: true },
  ],
  edges: [
    { id: 'r-reg', from: 'resolver', to: 'registrar', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'who answers?' },
    { id: 'reg-old', from: 'registrar', to: 'oldDns', kind: 'net:flow', fromSide: 'right', toSide: 'left', text: 'NS' },
    { id: 'reg-cf', from: 'registrar', to: 'cloudflare', kind: 'net:flow', fromSide: 'right', toSide: 'left', text: 'NS', hidden: true },
    { id: 'old-cf', from: 'oldDns', to: 'cloudflare', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'copy every record', hidden: true },
  ],
  steps: [
    { id: 'now', title: 'Today: the old provider answers', caption: 'Resolvers ask the registrar’s delegation which nameservers answer for {{domain}}, then ask the old provider.', actions: [{ do: 'packet', edge: 'r-reg', label: 'NS?', at: 300 }, { do: 'packet', edge: 'reg-old', label: 'old NS', at: 900 }] },
    { id: 'dnssec', title: 'DNSSEC off first', caption: 'A DS record at the registrar only matches the old provider’s keys. It must go, and its TTL expire, before anything else changes.', actions: [{ do: 'badge', target: 'registrar', text: 'DS removed', tone: 'warn', sticky: true }] },
    { id: 'copy', title: 'Records copied and tested', caption: 'Cloudflare gets every record, email ones DNS only. Asking Cloudflare’s nameservers directly proves the answers match before the switch.', actions: [{ do: 'show', target: ['cloudflare', 'old-cf'] }, { do: 'packet', edge: 'old-cf', label: 'MX, TXT, A…', at: 400 }] },
    { id: 'switch', title: 'Delegation switched', caption: 'At the registrar, the nameservers change to Cloudflare’s two. Resolvers follow as their cached NS records expire.', actions: [{ do: 'hide', target: ['reg-old', 'old-cf'] }, { do: 'show', target: 'reg-cf' }, { do: 'packet', edge: 'reg-cf', label: 'new NS', colour: 'lime', at: 400 }] },
    { id: 'sign', title: 'Signed again', caption: 'With the domain Active, Cloudflare signs the zone and the registrar publishes Cloudflare’s DS record: DNSSEC is back on.', actions: [{ do: 'badge', target: 'registrar', text: 'DS: Cloudflare', tone: 'ok', sticky: true }, { do: 'badge', target: 'cloudflare', text: 'Active', tone: 'ok', sticky: true, at: 400 }] },
  ],
  related: {},
}
