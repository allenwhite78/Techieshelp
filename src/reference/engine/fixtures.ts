import type { CatalogueRef, FrameworkRef } from './types'

/**
 * Two small, fictional references that exercise every part of the engine in tests (and in a local preview).
 * They're never registered in data/index.ts, so they never become pages. Not real content: don't copy facts from here.
 */
export const SAMPLE_CATALOGUE: CatalogueRef = {
  kind: 'catalogue',
  id: 'sample-catalogue',
  group: 'cloud',
  title: 'Sample catalogue: services across two clouds',
  shortName: 'Sample catalogue',
  tagline: 'A test fixture for the reference engine.',
  description: 'A small fictional catalogue used to test the reference engine: categories, two providers, notes, statuses, icons and links.',
  inShort: 'This is a fixture. It exists to test filtering, anchors, sources and links.',
  version: 'fixture v1',
  updated: '2026-12-16',
  faqs: [
    { question: 'Is this real?', answer: 'No, it is a test fixture.' },
    { question: 'Why is it here?', answer: 'To test the engine.' },
    { question: 'Will it be published?', answer: 'Never.' },
  ],
  sources: {
    a: { title: 'Fixture source A', url: 'https://example.com/a' },
    b: { title: 'Fixture source B', url: 'https://example.com/b' },
  },
  mainSources: ['a'],
  notice: 'Fixture data. Not for publication.',
  termSetName: 'Sample services',
  published: false,
  related: { tools: ['vm-size-converter'], references: ['c4'] },
  providers: [{ id: 'aws', name: 'AWS' }, { id: 'azure', name: 'Azure' }],
  categories: [{ id: 'compute', name: 'Compute' }, { id: 'storage', name: 'Storage' }],
  itemNoun: { one: 'service', many: 'services' },
  items: [
    {
      id: 'virtual-machines', name: 'Virtual machines', category: 'compute', summary: 'Servers you rent by the hour.',
      equivalents: { aws: { name: 'Amazon EC2', src: ['a'], icon: 'amazon-ec2' }, azure: { name: 'Azure Virtual Machines', src: ['b'] } },
      note: 'Sizes don’t line up one to one.', noteSrc: ['a'],
      links: { tools: ['vm-size-converter'], guides: ['aws-ec2-session-manager'], studioTemplates: ['aws-three-tier'] },
    },
    {
      id: 'object-storage', name: 'Object storage', category: 'storage', summary: 'Files kept as objects in buckets.',
      equivalents: { aws: { name: 'Amazon S3', src: ['a'] }, azure: null },
    },
    {
      id: 'old-thing', name: 'An old service', category: 'storage', summary: 'Something being retired.',
      equivalents: { aws: { name: 'Old Service', src: ['a'], status: 'retiring', statusNote: 'Ends 31 Dec 2027' }, azure: { name: '', src: ['b'], none: true } },
    },
  ],
}

export const SAMPLE_FRAMEWORK: FrameworkRef = {
  kind: 'framework',
  id: 'sample-framework',
  group: 'security',
  title: 'Sample framework: functions and categories',
  shortName: 'Sample framework',
  tagline: 'A test fixture for the reference engine.',
  description: 'A small fictional framework used to test the reference engine: three levels, codes, anchors, sources and links into our content.',
  inShort: 'This is a fixture. It exists to test the hierarchy, anchors and search.',
  version: 'fixture v1',
  updated: '2026-12-16',
  faqs: [
    { question: 'Is this real?', answer: 'No, it is a test fixture.' },
    { question: 'Why is it here?', answer: 'To test the engine.' },
    { question: 'Will it be published?', answer: 'Never.' },
  ],
  sources: { s: { title: 'Fixture framework source', url: 'https://example.com/framework' } },
  mainSources: ['s'],
  notice: 'Fixture data. Not for publication.',
  termSetName: 'Sample framework',
  published: false,
  levels: ['Function', 'Category', 'Outcome'],
  nodes: [
    {
      id: 'protect', code: 'PR', name: 'Protect', summary: 'Keep things safe.', src: ['s'],
      children: [
        {
          id: 'pr-backup', code: 'PR.BK', name: 'Backups', summary: 'Copies you can restore.', src: ['s'], links: { guides: ['azure-backup-vms'] },
          children: [{ id: 'pr-bk-01', code: 'PR.BK-01', name: 'Backups are tested', summary: 'Restores are tried regularly.', good: 'A restore test at least every quarter.', ownerUrl: 'https://example.com/framework/pr-bk-01' }],
        },
      ],
    },
    { id: 'detect', code: 'DE', name: 'Detect', summary: 'Notice when something is wrong.', src: ['s'], links: { cheatSheets: ['kql'] } },
  ],
}
