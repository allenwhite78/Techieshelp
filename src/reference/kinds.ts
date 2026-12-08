/**
 * In-context help (handoff part 2 §4.5): what a walkthrough shape is, in one line, and where to learn more.
 * Used by walkthrough tooltips and legends. ArchiMate and C4 shapes link to their reference cards; generic
 * network and sequence shapes get a plain description.
 */
import { ARCHI_RELATIONSHIPS, LAYER_INFO, archiElement } from './archimate'
import { C4_KIND_TO_ABSTRACTION, c4Abstraction } from './c4'
import { admPhase } from './togaf'
import { vendorIconInfo } from '../walkthroughs/icons/info'

export type KindHelp = { name: string; type: string; meaning: string; href?: string }

const NET: Record<string, [string, string]> = {
  client: ['Client', 'A device or app that starts the conversation, such as a laptop or browser.'],
  server: ['Server', 'A machine or service that answers requests.'],
  router: ['Router', 'Forwards packets between networks using its routing table.'],
  firewall: ['Firewall', 'Allows or blocks traffic according to rules.'],
  switch: ['Switch', 'Connects devices on the same local network and forwards frames between them.'],
  'load-balancer': ['Load balancer', 'Spreads incoming requests across a pool of servers.'],
  cloud: ['Cloud or internet', 'A network or service you reach but don’t manage, such as the internet or a cloud provider.'],
  database: ['Database', 'Stores data and answers queries.'],
  dns: ['DNS', 'Turns names into IP addresses and other records.'],
  certificate: ['Certificate', 'Proves an identity, signed by a certificate authority.'],
  user: ['User', 'A person using the system.'],
}

export function kindHelp(kind: string): KindHelp | null {
  const [ns, k] = kind.split(':')
  if (ns === 'archimate') {
    const el = archiElement(k)
    if (el) return { name: el.name, type: `ArchiMate · ${LAYER_INFO[el.layer].name}`, meaning: el.definition, href: `/reference/archimate#${el.id}` }
    const rel = ARCHI_RELATIONSHIPS.find((r) => r.id === k)
    if (rel) return { name: rel.name, type: 'ArchiMate relationship', meaning: rel.meaning, href: `/reference/archimate#rel-${rel.id}` }
    return null
  }
  if (ns === 'c4') {
    const a = c4Abstraction(C4_KIND_TO_ABSTRACTION[k] ?? '')
    if (!a) return k === 'rel' ? { name: 'Relationship', type: 'C4', meaning: 'A one-way arrow labelled with what flows and how.', href: '/reference/c4#notation' } : null
    const name = k === 'external' ? 'External software system' : k === 'database' ? 'Container (data store)' : a.name
    return { name, type: 'C4 model', meaning: a.definition, href: `/reference/c4#${a.id}` }
  }
  if (ns === 'togaf') {
    const p = admPhase(k)
    return p ? { name: p.key.length === 1 ? `Phase ${p.key}: ${p.name}` : p.name, type: 'TOGAF ADM', meaning: p.purpose, href: `/reference/togaf#${p.id}` } : null
  }
  if (ns === 'flow') {
    const FLOW: Record<string, [string, string]> = {
      start: ['Request', 'The request being evaluated: who is asking to do what, to which resource.'],
      check: ['Check', 'One step of the evaluation. The answer decides whether evaluation continues or stops.'],
      allow: ['Allow', 'The final decision: the request is allowed.'],
      deny: ['Deny', 'The final decision: the request is refused.'],
    }
    return FLOW[k] ? { name: FLOW[k][0], type: 'Decision tree', meaning: FLOW[k][1] } : null
  }
  if (ns === 'net' && NET[k]) return { name: NET[k][0], type: 'Network', meaning: NET[k][1] }
  if (ns === 'aws' || ns === 'azure') {
    if (kind === 'azure:entra-id') return { name: 'Microsoft Entra ID', type: 'Microsoft Azure', meaning: 'Microsoft’s cloud identity service: users, groups, sign-in and app access.', href: 'https://www.microsoft.com/security/business/identity-access/microsoft-entra-id' }
    const v = vendorIconInfo(ns, k)
    return v ? { name: v.name, type: ns === 'aws' ? 'Amazon Web Services' : 'Microsoft Azure', meaning: v.blurb, href: v.url } : null
  }
  if (kind === 'seq:lifeline') return { name: 'Lifeline', type: 'Sequence diagram', meaning: 'One participant; time runs down the dashed line.' }
  return null
}
