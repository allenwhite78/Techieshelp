import type { Scene } from '../types'

/**
 * YW3 (content plan §7): who the Cyber Resilience Act, NIS2 and DORA each apply to, and how they meet. Checked 22 Dec 2026:
 * CRA (Commission pages and Regulation (EU) 2024/2847): products with digital elements; reporting since 11 Sep 2026
 * (24 h, 72 h, then 14 days after a fix for vulnerabilities or one month for incidents), the rest from 11 Dec 2027.
 * NIS2 (Commission FAQ): essential and important entities; 24 h, 72 h, one month. DORA (Regulation (EU) 2022/2554 and
 * Delegated Regulation (EU) 2025/301): financial entities from 17 Jan 2025; 4 h after classifying as major and within
 * 24 h of awareness, or 4 h after classifying if that comes later (Article 5(2)), 72 h, one month; lex specialis to NIS2 (recital 16). Facts, not legal advice. Contoso is fictional.
 */
const N = { w: 270, h: 84 }
export const craNis2Dora: Scene = {
  slug: 'cra-nis2-dora',
  title: 'Cyber Resilience Act, NIS2 and DORA: which applies to whom',
  summary: 'Three EU security laws on one diagram: the Cyber Resilience Act for products, NIS2 for essential and important organisations and DORA for financial firms, with where they overlap and each one’s reporting deadlines.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'cra', kind: 'archimate:driver', label: 'Cyber Resilience Act', sublabel: 'rules for products', x: 60, y: 40, ...N },
    { id: 'nis2', kind: 'archimate:driver', label: 'NIS2 Directive', sublabel: 'rules for organisations', x: 465, y: 40, ...N },
    { id: 'dora', kind: 'archimate:driver', label: 'DORA', sublabel: 'rules for finance', x: 870, y: 40, ...N },
    { id: 'maker', kind: 'archimate:business-actor', label: 'Contoso Firewalls', sublabel: 'makes hardware and software', x: 60, y: 210, ...N },
    { id: 'entity', kind: 'archimate:business-actor', label: 'A hospital', sublabel: 'essential entity', x: 465, y: 210, ...N },
    { id: 'bank', kind: 'archimate:business-actor', label: 'A bank', sublabel: 'financial entity', x: 870, y: 210, ...N },
    { id: 'product', kind: 'archimate:application-component', label: 'Firewall and its software', sublabel: 'product with digital elements', x: 60, y: 380, ...N },
    { id: 'care', kind: 'archimate:business-service', label: 'Patient care', x: 465, y: 380, ...N },
    { id: 'pay', kind: 'archimate:business-service', label: 'Payments', x: 870, y: 380, ...N },
    { id: 'srp', kind: 'archimate:application-service', label: 'Single Reporting Platform', sublabel: 'run by ENISA', x: 60, y: 535, ...N, hidden: true },
    { id: 'csirt', kind: 'archimate:business-actor', label: 'National CSIRT or authority', x: 465, y: 535, ...N, hidden: true },
    { id: 'sup', kind: 'archimate:business-actor', label: 'Financial supervisor', x: 870, y: 535, ...N, hidden: true },
  ],
  edges: [
    { id: 'c-m', from: 'cra', to: 'maker', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'n-e', from: 'nis2', to: 'entity', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'd-b', from: 'dora', to: 'bank', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'm-p', from: 'maker', to: 'product', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'e-c', from: 'entity', to: 'care', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'b-p', from: 'bank', to: 'pay', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'p-c', from: 'product', to: 'care', kind: 'archimate:serving', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p-pay', from: 'product', to: 'pay', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'bottom', route: [[195, 497], [1005, 497]], hidden: true },
  ],
  steps: [
    {
      id: 'three', title: 'Three laws, three questions',
      caption: 'The Cyber Resilience Act asks “is this product secure?”. NIS2 asks “is this organisation secure?”. DORA asks “can this financial firm keep running when its technology fails?”. One company can face more than one.',
      actions: [{ do: 'highlight', target: 'cra', colour: 'cyan' }, { do: 'highlight', target: 'nis2', colour: 'violet', at: 700 }, { do: 'highlight', target: 'dora', colour: 'amber', at: 1400 }],
    },
    {
      id: 'cra', title: 'The CRA follows the product',
      caption: 'It covers hardware and software with digital elements sold in the EU, wherever the maker is based. Makers must design them securely, fix flaws and support them. Most rules start on 11 December 2027, but reporting began on 11 September 2026.',
      actions: [{ do: 'highlight', target: ['cra', 'maker', 'product'], colour: 'cyan' }, { do: 'badge', target: 'product', text: 'CE mark from Dec 2027', tone: 'ok', at: 900 }],
    },
    {
      id: 'nis2', title: 'NIS2 follows the organisation',
      caption: 'It covers essential and important entities, in sectors such as energy, transport, health and digital infrastructure. They must manage security risks, including those from suppliers. It’s a directive, so each country’s own law sets the details.',
      actions: [{ do: 'highlight', target: ['nis2', 'entity', 'care'], colour: 'violet' }, { do: 'badge', target: 'nis2', text: 'check national law', tone: 'warn', at: 900 }],
    },
    {
      id: 'dora', title: 'DORA follows the money',
      caption: 'It has applied to banks, insurers, investment firms and other financial entities since 17 January 2025. It covers technology risk, incidents, resilience testing and contracts with technology suppliers.',
      actions: [{ do: 'highlight', target: ['dora', 'bank', 'pay'], colour: 'amber' }, { do: 'badge', target: 'dora', text: 'since 17 Jan 2025', tone: 'ok', at: 900 }],
    },
    {
      id: 'overlap', title: 'When a bank is in both',
      caption: 'Banking is a NIS2 sector too. DORA is the more specific law, so financial entities follow DORA’s rules on technology risk and incident reporting instead of NIS2’s equivalents, rather than doing both.',
      actions: [{ do: 'badge', target: 'bank', text: 'DORA comes first', tone: 'ok' }, { do: 'highlight', target: ['dora', 'bank'], colour: 'lime' }, { do: 'highlight', target: 'nis2', colour: 'violet', at: 800 }],
    },
    {
      id: 'chain', title: 'One product links all three',
      caption: 'The hospital and the bank both rely on Contoso’s firewall. The CRA makes Contoso responsible for the product. NIS2 and DORA make its customers responsible for choosing, running and patching it well.',
      actions: [{ do: 'packet', edge: 'p-c', label: 'protects', colour: 'cyan' }, { do: 'draw', edge: 'p-pay', at: 700 }, { do: 'packet', edge: 'p-pay', label: 'protects', colour: 'cyan', at: 1200 }],
    },
    {
      id: 'report', title: 'A flaw is attacked: three clocks',
      caption: 'Contoso warns within 24 hours and gives details within 72. The hospital does the same if its services are seriously hit. The bank has 4 hours from classing the incident as major, usually within 24 hours of learning of it.',
      actions: [{ do: 'show', target: ['srp', 'csirt', 'sup'] }, { do: 'badge', target: 'maker', text: '24 h · 72 h', tone: 'warn', at: 500 }, { do: 'badge', target: 'entity', text: '24 h · 72 h', tone: 'warn', at: 900 }, { do: 'badge', target: 'bank', text: '4 h once major · 72 h', tone: 'fail', at: 1300 }, { do: 'highlight', target: ['srp', 'csirt', 'sup'], colour: 'rose', at: 1300 }],
    },
    {
      id: 'do', title: 'Work out where you stand',
      caption: 'Do you sell software or devices in the EU? Look at the CRA. Do you run an essential or important service there? NIS2. Are you a financial firm? DORA. If you supply any of them, expect their security questions in your contracts.',
      actions: [{ do: 'badge', target: 'cra', text: 'we make it', tone: 'ok' }, { do: 'badge', target: 'nis2', text: 'we run it', tone: 'ok', at: 500 }, { do: 'badge', target: 'dora', text: 'we’re in finance', tone: 'ok', at: 1000 }],
    },
  ],
  transcript: 'Who the EU Cyber Resilience Act (Regulation (EU) 2024/2847), the NIS2 Directive (Directive (EU) 2022/2555) and DORA (Regulation (EU) 2022/2554) apply to, where they meet and their first reporting deadlines, from the European Commission’s pages, the regulations on EUR-Lex and the European supervisory authorities (checked 22 December 2026). A factual summary in our own words, not legal advice. Contoso is fictional.',
  related: { tools: ['compliance-readiness-mapper'], articles: ['eu-cyber-resilience-act'], walkthroughs: ['vulnerability-management-lifecycle', 'incident-lifecycle', 'software-supply-chain'] },
}
