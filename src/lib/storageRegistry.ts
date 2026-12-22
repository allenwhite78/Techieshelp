/**
 * Every cookie and browser-storage key the site uses, in one place (legal pages handoff §3.8). The privacy page's
 * cookie and storage table is generated from this list, and `storageRegistry.test.ts` fails CI if code starts using a
 * localStorage, sessionStorage, IndexedDB or cookie key that isn't registered here, so the table can't drift.
 *
 * Adding storage? Add an entry (and the file that uses it to `files`), then say what it's for in plain English.
 */
export type StorageKind = 'cookie' | 'localStorage' | 'sessionStorage' | 'indexedDB'
export type StorageCategory = 'necessary' | 'functional' | 'analytics' | 'advertising'

export type StorageEntry = {
  /** The exact name, or a pattern with * for the variable part (th:vote:* covers every page's vote). */
  key: string
  kind: StorageKind
  category: StorageCategory
  /** Who sets it: us, or a third party (only after consent). */
  setBy: 'Techies Help' | 'Google'
  purpose: string
  duration: string
  /** Source files that read or write this key directly. The CI check uses these. */
  files: string[]
  /** Only present when this is switched on (shown in the table as a note). */
  when?: string
}

export const STORAGE_REGISTRY: StorageEntry[] = [
  {
    key: 'th-consent-v1',
    kind: 'localStorage',
    category: 'necessary',
    setBy: 'Techies Help',
    purpose: 'Remembers your cookie choices (analytics and advertising on or off), so we don’t ask on every page.',
    duration: 'Until you clear your browser data or change your choice',
    files: ['src/components/Analytics.tsx', 'src/lib/gtag.ts'],
  },
  {
    key: 'th-theme',
    kind: 'localStorage',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'Remembers which theme you chose (Dark, Light or Frost).',
    duration: 'Until you clear your browser data',
    files: ['src/components/ThemeToggle.tsx', 'src/lib/theme.ts'],
  },
  {
    key: 'th:announce:*',
    kind: 'localStorage',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'Remembers that you closed an announcement, so it stays closed.',
    duration: 'Until you clear your browser data',
    files: ['src/components/nav/AnnouncementBar.tsx'],
  },
  {
    key: 'th:vote:*',
    kind: 'localStorage',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'Remembers that you already answered “Was this useful?” on a page, so you aren’t asked again. Your answer itself is only counted on our server, without any identifier.',
    duration: 'Until you clear your browser data',
    files: ['src/components/engage/storage.ts'],
  },
  {
    key: 'th:toolkit',
    kind: 'localStorage',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'My toolkit: the tools and pages you saved. Never sent to us; you can export it.',
    duration: 'Until you remove items or clear your browser data',
    files: ['src/components/engage/storage.ts'],
  },
  {
    key: 'th:recent',
    kind: 'localStorage',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'Recently used: the last few tools and pages you opened. Never sent to us.',
    duration: 'Until you clear your browser data',
    files: ['src/components/engage/storage.ts'],
  },
  {
    key: 'th:<tool or guide>',
    kind: 'localStorage',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'What you typed into a tool, or your values and progress in a setup guide, so it’s still there when you come back; for the builder tools (such as the Home Assistant YAML Generator), the named projects you save. Kept only in your browser and never sent to us. Each tool has a Clear or Forget button, or a Delete button per project.',
    duration: 'Until you clear it in the tool or clear your browser data',
    files: ['src/apps/kit/local.ts', 'src/apps/kit/ProjectsPanel.tsx'],
  },
  {
    key: '__th_probe',
    kind: 'localStorage',
    category: 'necessary',
    setBy: 'Techies Help',
    purpose: 'A test write to check browser storage works before offering My toolkit. Removed straight away.',
    duration: 'Removed immediately',
    files: ['src/components/engage/storage.ts'],
  },
  {
    key: '_ga',
    kind: 'cookie',
    category: 'analytics',
    setBy: 'Google',
    purpose: 'Google Analytics: tells visits from different browsers apart, so we can count visitors. Only set if you allow analytics.',
    duration: '2 years (Google’s default)',
    files: [],
    when: 'Analytics is switched on',
  },
  {
    key: '_ga_<container-id>',
    kind: 'cookie',
    category: 'analytics',
    setBy: 'Google',
    purpose: 'Google Analytics: keeps track of the current visit. Only set if you allow analytics.',
    duration: '2 years (Google’s default)',
    files: [],
    when: 'Analytics is switched on',
  },
  {
    key: 'Google advertising cookies',
    kind: 'cookie',
    category: 'advertising',
    setBy: 'Google',
    purpose: 'Google AdSense: shows, limits and measures ads. Only set if you allow advertising cookies. Google lists the names and lifetimes in its cookie policy.',
    duration: 'Set by Google (see Google’s policy)',
    files: [],
    when: 'AdSense is switched on',
  },
  {
    key: 'th-studio',
    kind: 'indexedDB',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'Diagram Studio keeps your projects, their version history and the last project you opened in this browser, so you can come back to them. When you use “Open in Diagram Studio” on another page, the diagram waits here for Studio to pick it up, then is deleted (or after 24 hours). Nothing is sent to our server; clear it by deleting projects or your site data.',
    duration: 'Until you delete the project or clear site data',
    files: ['src/studio/store.ts'],
  },
  {
    key: 'th-itcal',
    kind: 'indexedDB',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'The IT Calendar keeps your stacks (the products and versions you run), your saved views, your own dates, your notes and status per product, and your settings in this browser, so they’re there when you come back. Nothing is sent to our server; delete it with “Clear all data” in the IT Calendar, or by clearing your site data.',
    duration: 'Until you clear it',
    files: ['src/itcal/ui/store.ts', 'src/itcal/ui/lister.ts'],
  },
  {
    key: 'th-costs',
    kind: 'indexedDB',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'Cloud Cost Explorer keeps your projects (their names, settings and what each bill file reconciled to) in this browser. Your bill files are kept only if you turn on “Store data in this browser” for a project; otherwise they’re read in the tab and forgotten when you close it. Nothing is sent to our server; delete it with “Clear all data” in Cloud Cost Explorer, or by clearing your site data.',
    duration: 'Until you clear it',
    files: ['src/cost/ui/store.ts', 'src/cost/ui/lister.ts'],
  },
  {
    key: 'th-docs',
    kind: 'indexedDB',
    category: 'functional',
    setBy: 'Techies Help',
    purpose: 'Document Studio keeps your projects (their names, settings, and the list of files with what was done to each) in this browser. The files themselves, your redaction lists and any saved form answers are kept only if you turn on “Store data in this browser” for a project; otherwise they’re read in the tab and forgotten when you close it. Nothing is sent to our server; delete it with “Clear everything” in Document Studio, or by clearing your site data.',
    duration: 'Until you clear it',
    files: ['src/docstudio/ui/store.ts', 'src/docstudio/ui/lister.ts'],
  },
]

/** Keys that look like storage keys but are only browser event names or DOM ids: never written to storage. */
export const NOT_STORAGE = ['th:engage-storage', 'th:ads-ready', 'th:consent-open', 'th:open-palette']

export const CATEGORY_LABELS: Record<StorageCategory, string> = {
  necessary: 'Strictly necessary',
  functional: 'Functional',
  analytics: 'Analytics (with consent)',
  advertising: 'Advertising (with consent)',
}

export const KIND_LABELS: Record<StorageKind, string> = {
  cookie: 'Cookie',
  localStorage: 'Local storage',
  sessionStorage: 'Session storage',
  indexedDB: 'IndexedDB',
}

/** True when `key` is covered by a registry entry (exact, or matching an entry's * or <…> placeholder). */
export function isRegistered(key: string): boolean {
  return STORAGE_REGISTRY.some((e) => {
    if (e.key === key) return true
    const pattern = e.key.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*|<[^>]+>/g, '.+')
    return new RegExp(`^${pattern}$`).test(key)
  })
}

/** Rows for the privacy page, hiding third-party cookies for features that are switched off. */
export function storageRows(opts: { analytics: boolean; ads: boolean }): StorageEntry[] {
  return STORAGE_REGISTRY.filter((e) => (e.category === 'analytics' ? opts.analytics : e.category === 'advertising' ? opts.ads : true))
}
