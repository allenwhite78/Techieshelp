/**
 * Outside data the site's tools and pages read, shown on /licences with a link to each provider. Add a row when a
 * tool starts using a new source (the handoff's list also names RIPEstat, which isn't used yet).
 */
export type DataSource = { name: string; provider: string; usedFor: string; url: string }

export const DATA_SOURCES: DataSource[] = [
  { name: 'Security Update Guide API (CVRF)', provider: 'Microsoft Security Response Center', usedFor: 'Patch Tuesday release pages', url: 'https://msrc.microsoft.com/update-guide' },
  { name: 'Known Exploited Vulnerabilities Catalog', provider: 'CISA', usedFor: 'Marking Patch Tuesday fixes that are known to be exploited', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog' },
  { name: 'Euro foreign exchange reference rates', provider: 'European Central Bank', usedFor: 'Currency conversion in cost tools (fetched by our server twice a day)', url: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html' },
  { name: 'Google Cloud IP address ranges', provider: 'Google', usedFor: 'Cloud IP checks', url: 'https://www.gstatic.com/ipranges/cloud.json' },
  { name: 'DNS over HTTPS', provider: 'Cloudflare (1.1.1.1) or Google Public DNS, your choice', usedFor: 'DNS lookups you run in the browser', url: 'https://developers.cloudflare.com/1.1.1.1/privacy/public-dns-resolver/' },
  { name: 'RDAP bootstrap registry', provider: 'IANA', usedFor: 'Finding the right registry for domain and IP lookups', url: 'https://data.iana.org/rdap/' },
  { name: 'RDAP registration data', provider: 'Domain and IP registries (for example Verisign, Nominet, ARIN)', usedFor: 'Domain and IP ownership lookups you run in the browser', url: 'https://www.iana.org/domains/root/db' },
]
