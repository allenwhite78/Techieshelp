/** Every place on the site an ad can appear. Add a slot here, then drop <AdSlot slot="…" /> into a page. */
export const AD_SLOTS = [
  { value: 'home-below-hero', label: 'Home · below hero (leaderboard)' },
  { value: 'home-mid', label: 'Home · between sections' },
  { value: 'listing-inline', label: 'Apps/Articles listing · inline card' },
  { value: 'article-top', label: 'Article · below title' },
  { value: 'article-inline', label: 'Article · in-content (Ad break blocks)' },
  { value: 'article-sidebar', label: 'Article · sidebar (sticky)' },
  { value: 'article-end', label: 'Article · end of article' },
  { value: 'app-top', label: 'App page · above the tool' },
  { value: 'app-sidebar', label: 'App page · sidebar' },
  { value: 'app-below', label: 'App page · below the tool' },
  { value: 'footer-banner', label: 'Site-wide · above footer' },
] as const

export type AdSlotName = (typeof AD_SLOTS)[number]['value']
