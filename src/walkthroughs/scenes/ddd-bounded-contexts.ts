import type { Scene } from '../types'

/**
 * No. 65 (handoff part 2 §3.2): domain-driven design (Eric Evans): one big shared model breaks down, so split it into
 * bounded contexts, each with its own ubiquitous language and model, then map how they relate: customer/supplier,
 * open host service with a published language, and an anticorruption layer. ArchiMate Groupings, Business Objects,
 * Application Components and Flows; the business is fictional.
 */
const O = { w: 300, h: 80 }
export const dddBoundedContexts: Scene = {
  slug: 'ddd-bounded-contexts',
  title: 'Domain-driven design: bounded contexts',
  summary: 'Why one shared model of “the customer” breaks down, and how domain-driven design fixes it: bounded contexts with their own language and model, and a context map showing how they relate, including an anticorruption layer.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 'g-sales', kind: 'archimate:grouping', label: 'Sales context', x: 20, y: 30, w: 360, h: 230, hidden: true },
    { id: 'g-bill', kind: 'archimate:grouping', label: 'Billing context', x: 420, y: 30, w: 360, h: 230, hidden: true },
    { id: 'g-ship', kind: 'archimate:grouping', label: 'Shipping context', x: 820, y: 30, w: 360, h: 230, hidden: true },
    { id: 'g-erp', kind: 'archimate:grouping', label: 'Legacy ERP', x: 820, y: 400, w: 360, h: 210, hidden: true },
  ],
  nodes: [
    { id: 'big', kind: 'archimate:business-object', label: 'Customer (one shared model, 60 fields)', x: 400, y: 300, w: 400, h: 110 },
    { id: 'sales', kind: 'archimate:business-object', label: 'Customer', sublabel: 'lead source, contacts, open deals', x: 50, y: 110, ...O, hidden: true },
    { id: 'bill', kind: 'archimate:business-object', label: 'Customer', sublabel: 'account, payment terms, credit limit', x: 450, y: 110, ...O, hidden: true },
    { id: 'ship', kind: 'archimate:business-object', label: 'Recipient', sublabel: 'delivery address, time slot', x: 850, y: 110, ...O, hidden: true },
    { id: 'erp', kind: 'archimate:business-object', label: 'KUNDE table', sublabel: 'cryptic codes, mixed meanings', x: 850, y: 490, ...O, hidden: true },
    { id: 'acl', kind: 'archimate:application-component', label: 'Anticorruption layer', x: 450, y: 490, w: 300, h: 80, hidden: true },
  ],
  edges: [
    { id: 'm-sb', from: 'sales', to: 'bill', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'customer/supplier', hidden: true },
    { id: 'm-bs', from: 'bill', to: 'ship', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'OrderPaid event', hidden: true },
    { id: 'm-acl', from: 'erp', to: 'acl', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'm-bill', from: 'acl', to: 'bill', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'translated', hidden: true },
  ],
  steps: [
    {
      id: 'big', title: 'One model for everyone',
      caption: 'Many systems start with one shared model of the customer that every team uses. It grows to dozens of fields, half of them meaningful to only one team, and every change needs everyone to agree.',
      actions: [{ do: 'highlight', target: 'big', colour: 'amber', pulse: true }, { do: 'badge', target: 'big', text: 'Everyone depends on it', tone: 'warn' }],
    },
    {
      id: 'language', title: 'Same word, different meanings',
      caption: 'Listen to the teams and “customer” means different things. To sales it is a lead with contacts and deals; to billing an account with payment terms; to shipping, just someone at an address.',
      actions: [{ do: 'hide', target: 'big' }, { do: 'show', target: ['sales', 'bill', 'ship'], at: 400 }],
    },
    {
      id: 'contexts', title: 'Bounded contexts',
      caption: 'Domain-driven design draws a boundary around each area where a model and its words mean one thing: a bounded context. Inside it, the team and its code share one precise ubiquitous language.',
      actions: [{ do: 'show', target: ['g-sales', 'g-bill', 'g-ship'] }, { do: 'highlight', target: ['g-sales', 'g-bill', 'g-ship'], colour: 'violet', at: 400 }],
    },
    {
      id: 'map', title: 'A context map',
      caption: 'Contexts still need each other, so a context map shows how. Sales is upstream of billing: when a deal closes, billing gets what it needs. In a customer/supplier relationship the two teams agree what upstream provides.',
      actions: [{ do: 'draw', edge: 'm-sb' }, { do: 'packet', edge: 'm-sb', label: 'deal closed', at: 700 }],
    },
    {
      id: 'published', title: 'A published language',
      caption: 'Billing offers an open host service: a well-documented event, OrderPaid, in a published language any context can consume. Shipping uses it without knowing anything about billing’s model.',
      actions: [{ do: 'draw', edge: 'm-bs' }, { do: 'packet', edge: 'm-bs', label: 'OrderPaid', colour: 'violet', at: 700 }],
    },
    {
      id: 'acl', title: 'An anticorruption layer',
      caption: 'Billing also needs credit data from a legacy ERP whose model is a mess. Rather than let it leak in, an anticorruption layer translates ERP data into billing’s own language at the boundary.',
      actions: [
        { do: 'show', target: ['g-erp', 'erp'] }, { do: 'show', target: 'acl', at: 500 }, { do: 'draw', edge: 'm-acl', at: 700 }, { do: 'draw', edge: 'm-bill', at: 900 },
        { do: 'packet', edge: 'm-acl', label: 'KUNDE rows', colour: 'amber', at: 1400 }, { do: 'packet', edge: 'm-bill', label: 'credit limit', colour: 'lime', at: 2400 },
      ],
    },
    {
      id: 'teams', title: 'Contexts, teams and services',
      caption: 'Bounded contexts make good boundaries for teams and for services: each team owns one context and changes its model freely. That is why they are a common starting point for splitting a monolith.',
      actions: [{ do: 'highlight', target: ['g-sales', 'g-bill', 'g-ship'], colour: 'lime' }],
    },
  ],
  transcript: 'Domain-driven design, bounded contexts, ubiquitous language and context mapping patterns such as customer/supplier, open host service, published language and anticorruption layer come from Eric Evans’ book “Domain-Driven Design”. This walkthrough explains them in our own words; the business is fictional.',
  related: { tools: ['data-pattern-advisor'], walkthroughs: ['monolith-to-microservices', 'cqrs-event-sourcing', 'event-driven-pub-sub'] },
}
