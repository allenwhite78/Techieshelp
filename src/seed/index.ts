/**
 * Starter content. Run once on an empty database:  npm run seed
 * Safe to re-run: it skips anything that already exists (matched by slug).
 * Set SEED_DEMO_ADS=1 to also create a demo sponsor + ad (for testing ad slots).
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { block, doc, h, p, ul } from './lexical'

const payload = await getPayload({ config })
const log = (m: string) => payload.logger.info(`[seed] ${m}`)

async function upsert<T extends 'categories' | 'authors' | 'apps' | 'articles' | 'sponsors'>(
  collection: T,
  slugField: string,
  slug: string,
  data: Record<string, unknown>,
) {
  const found = await payload.find({ collection, where: { [slugField]: { equals: slug } }, limit: 1, draft: true } as never)
  if (found.docs[0]) {
    log(`exists: ${collection}/${slug}`)
    return found.docs[0] as { id: number }
  }
  const created = await payload.create({ collection, data: data as never, draft: false } as never)
  log(`created: ${collection}/${slug}`)
  return created as { id: number }
}

// --- Author (edit your real name, photo and links in the admin afterwards) ---
const author = await upsert('authors', 'slug', 'author', {
  name: process.env.SEED_AUTHOR_NAME || 'Your Name',
  slug: 'author',
  role: 'Lead Solutions Architect · 25 years in IT',
  shortBio:
    'Solutions architect who started out as an IT engineer and consultant on Microsoft and VMware estates. Founded Techies Help in the 2000s to share fixes from the field.',
  bio:
    'I spent two decades on the tools: Exchange, Active Directory, VMware, Windows Server and the networks underneath them, first as an engineer and then as a consultant. Techies Help began as my notebook of fixes and grew to 20–30 thousand readers a day.\n\nToday I lead solution architecture for a large enterprise data platform on AWS. The new Techies Help is where I build the tools I wish I’d had, and write plainly about what’s changing in tech.',
  expertise: ['Solution architecture', 'AWS', 'Azure', 'Microsoft 365', 'VMware', 'Data integration'],
})

// --- Categories ---
const cats: Record<string, { id: number }> = {}
for (const [slug, name, accent, description] of [
  ['cloud', 'Cloud & Infrastructure', 'cyan', 'Azure, AWS, networking and the platforms everything runs on.'],
  ['microsoft', 'Microsoft & Identity', 'blue', 'Microsoft 365, Entra ID, Exchange and Windows Server.'],
  ['virtualisation', 'Virtualisation', 'amber', 'VMware, Hyper-V, Proxmox and the post-Broadcom landscape.'],
  ['data', 'Data & Integration', 'lime', 'Data platforms, pipelines and integration patterns.'],
  ['architecture', 'Architecture', 'violet', 'Decisions, trade-offs and patterns from real enterprise work.'],
  ['security', 'Security', 'rose', 'Certificates, hardening and keeping the lights on safely.'],
] as const) {
  cats[slug] = await upsert('categories', 'slug', slug, { slug, name, accent, description })
}

// --- Apps ---
await upsert('apps', 'slug', 'cidr-subnet-planner', {
  name: 'CIDR & Subnet Planner',
  slug: 'cidr-subnet-planner',
  tagline: 'Plan Azure, AWS and on-prem subnets in seconds',
  summary:
    'Enter an address space and the subnets you need. The planner sizes and packs them with no overlaps, allows for Azure’s and AWS’s reserved addresses, and exports CSV or Terraform.',
  icon: '⌗',
  accent: 'cyan',
  status: 'live',
  appType: 'internal',
  component: 'cidr-planner',
  category: cats.cloud.id,
  audience: 'cloud & network engineers',
  order: 1,
  features: [
    { title: 'Cloud-aware sizing', description: 'Allows for the 5 addresses Azure and AWS reserve in every subnet, and each platform’s minimum subnet size.' },
    { title: 'No overlaps', description: 'Packs the largest subnets first, on correct boundaries.' },
    { title: 'Export', description: 'Copy as CSV, or as Terraform for azurerm or aws.' },
    { title: 'Private', description: 'Runs entirely in your browser. Nothing is sent anywhere.' },
  ],
  howTo: [
    { step: 'Enter your VNet or VPC address space', detail: 'For example 10.20.0.0/16.' },
    { step: 'Pick the platform', detail: 'Azure, AWS or generic. This changes reserved addresses and minimum sizes.' },
    { step: 'List the subnets and how many hosts each needs', detail: 'Include growth: it’s painful to resize later.' },
    { step: 'Copy the plan', detail: 'Export as CSV for documentation or Terraform for deployment.' },
  ],
  faqs: [
    { question: 'How many IP addresses does Azure reserve in a subnet?', answer: 'Five: the network address, the default gateway, two addresses for Azure DNS, and the broadcast address. A /29 therefore gives you 3 usable addresses.' },
    { question: 'How many IP addresses does AWS reserve in a subnet?', answer: 'Five: the network address, the VPC router, the DNS server, one reserved for future use, and the broadcast address. The smallest subnet AWS allows is a /28, which gives 11 usable addresses.' },
    { question: 'Why does the planner allocate the biggest subnets first?', answer: 'Larger blocks must start on larger boundaries. Placing them first avoids gaps and keeps the remaining space in one contiguous range for future subnets.' },
  ],
  _status: 'published',
})
await upsert('apps', 'slug', 'certificate-san-builder', {
  name: 'Certificate SAN Builder',
  slug: 'certificate-san-builder',
  tagline: 'Get every Subject Alternative Name right first time',
  summary: 'List your servers and services, and get a complete set of SANs (internal, external and autodiscover names), a ready-to-use CSR config, and warnings for common mistakes.',
  icon: '🔐',
  accent: 'violet',
  status: 'coming-soon',
  appType: 'internal',
  component: 'placeholder',
  category: cats.security.id,
  audience: 'sysadmins',
  order: 2,
  _status: 'published',
})
await upsert('apps', 'slug', 'vmware-exit-calculator', {
  name: 'VMware Exit Calculator',
  slug: 'vmware-exit-calculator',
  tagline: 'Compare staying, moving to Hyper-V or Proxmox, or going to cloud',
  summary: 'Model your estate’s cores, VMs and storage and compare the multi-year cost and effort of the main routes off — or staying on — VMware.',
  icon: '⇄',
  accent: 'amber',
  status: 'coming-soon',
  appType: 'internal',
  component: 'placeholder',
  category: cats.virtualisation.id,
  audience: 'infrastructure leads',
  order: 3,
  _status: 'published',
})
await upsert('apps', 'slug', 'error-code-explainer', {
  name: 'Error Code Explainer',
  slug: 'error-code-explainer',
  tagline: 'Paste a Windows, Exchange, Azure or VMware error, get likely causes and fixes',
  summary: 'AI-assisted triage for cryptic error codes, with causes ranked by likelihood and the commands to check each one.',
  icon: '⚡',
  accent: 'rose',
  status: 'coming-soon',
  appType: 'internal',
  component: 'placeholder',
  category: cats.microsoft.id,
  audience: 'sysadmins & support engineers',
  order: 4,
  _status: 'published',
})

// --- Articles ---
const cidr = (await payload.find({ collection: 'apps', where: { slug: { equals: 'cidr-subnet-planner' } }, limit: 1 })).docs[0]

await upsert('articles', 'slug', 'techies-help-is-back', {
  title: 'Techies Help is back — as tools, not just tutorials',
  slug: 'techies-help-is-back',
  excerpt: 'After years of silence, Techies Help is being rebuilt around free practical tools and honest insight. Here is what is changing and why.',
  author: author.id,
  categories: [cats.architecture.id],
  featured: true,
  relatedApps: cidr ? [cidr.id] : [],
  keyTakeaways: [
    { point: 'Techies Help is returning as a toolkit: free, browser-based tools for real IT jobs.' },
    { point: 'Each tool gets a practitioner-written guide and answers to the questions people actually ask.' },
    { point: 'Sponsorship keeps it free, and paid content is always clearly labelled.' },
  ],
  content: doc(
    p('For around fifteen years, Techies Help was where I wrote up the fixes I found at work: Exchange certificate errors, VMware quirks, Active Directory oddities. At its peak, 20–30 thousand engineers a day landed here looking for an answer.'),
    p('Then the day job grew, the posts stopped, and the site went quiet. I took it down when the content got too old to be useful.'),
    h('h2', 'Why come back now?'),
    p('Simple “how do I” questions are now answered instantly by search and AI. What’s still hard is ', { b: 'doing' }, ' the job quickly and correctly, and knowing which way to go when the choices are expensive.'),
    block('callout', { tone: 'field', title: 'From the field', body: 'Most of the costly mistakes I have seen weren’t a lack of documentation. They were small calculation errors, like an undersized subnet or a missing SAN, that only showed up in production.' }),
    h('h2', 'What you will find here'),
    ul(
      'Tools: small, fast, free utilities that each solve one job well.',
      'Insight: what the week’s cloud, Microsoft, virtualisation and data news means in practice.',
      'Guides: the “why”, written by someone who has done the work.',
    ),
    block('adBreak', { note: '' }),
    h('h2', 'How it stays free'),
    p('Sponsors and a small amount of advertising pay for hosting and development. Sponsored placements are always labelled, and sponsors never get a say in what I write or how a tool behaves.'),
    p('The first tool, the CIDR & Subnet Planner, is live now. More are on the roadmap.'),
  ),
  faqs: [
    { question: 'Is Techies Help free?', answer: 'Yes. The core tools and articles are free to use. The site is funded by clearly-labelled sponsorship and advertising.' },
    { question: 'Will the old articles come back?', answer: 'Not as they were, because most were about software versions that are long out of support. Links to old pages are redirected to the most relevant new content.' },
  ],
  _status: 'published',
})

await upsert('articles', 'slug', 'azure-aws-subnet-planning-reserved-ips', {
  title: 'Subnet planning in Azure and AWS: the five reserved IPs nobody budgets for',
  slug: 'azure-aws-subnet-planning-reserved-ips',
  excerpt: 'Both Azure and AWS keep five addresses in every subnet. On small subnets that is a big share of your space. Here is how to size subnets so you don’t have to rebuild them later.',
  author: author.id,
  categories: [cats.cloud.id, cats.architecture.id],
  relatedApps: cidr ? [cidr.id] : [],
  keyTakeaways: [
    { point: 'Azure and AWS both reserve 5 IP addresses in every subnet.' },
    { point: 'A /28 gives 11 usable addresses in either cloud, not 14.' },
    { point: 'Size for growth: re-addressing a subnet in use usually means redeploying what is in it.' },
  ],
  content: doc(
    p('Classic subnetting loses two addresses per subnet, for the network and broadcast addresses. In the public cloud you lose five, and on small subnets that difference matters.'),
    h('h2', 'What Azure reserves'),
    p('Azure keeps the network address, the default gateway, two addresses that map to Azure DNS, and the broadcast address. The smallest subnet is a /29.'),
    h('h2', 'What AWS reserves'),
    p('AWS keeps the network address, the VPC router, the DNS server, one address reserved for future use, and the broadcast address. The smallest subnet is a /28.'),
    block('code', { language: 'text', filename: 'usable addresses', code: '/29  →  8 total  →  3 usable (Azure only)\n/28  → 16 total  → 11 usable\n/27  → 32 total  → 27 usable\n/24  → 256 total → 251 usable' }),
    h('h2', 'Plan for growth'),
    p('Moving a subnet that is in use usually means redeploying everything in it. Leave room, and keep unallocated space contiguous at the end of your range.'),
  ),
  _status: 'published',
})

// --- Settings ---
await payload.updateGlobal({
  slug: 'integrations',
  data: {
    llmsIntro:
      'Techies Help (techieshelp.com) publishes free browser-based tools and practitioner-written analysis for IT engineers and solution architects. Online since the 2000s.',
  },
})

// --- Optional demo sponsor + ad ---
if (process.env.SEED_DEMO_ADS === '1') {
  const sponsor = await upsert('sponsors', 'name', 'Example Backup Co', {
    name: 'Example Backup Co',
    url: 'https://example.com',
    tagline: 'Immutable backups for Microsoft 365 and Azure',
  })
  const existing = await payload.find({ collection: 'ads', where: { name: { equals: 'DEMO native ad — delete me' } }, limit: 1 })
  if (!existing.docs[0]) {
    await payload.create({
      collection: 'ads',
      data: {
        name: 'DEMO native ad — delete me',
        active: true,
        slots: ['app-sidebar', 'article-sidebar', 'home-mid'],
        source: 'direct',
        direct: { sponsor: sponsor.id, format: 'native', headline: 'Back up Microsoft 365 the immutable way', body: 'Ransomware-proof backups in 10 minutes. 30-day free trial.', cta: 'Start free' },
      },
    })
    log('created demo ad')
  }
}

log('done ✓')
process.exit(0)
