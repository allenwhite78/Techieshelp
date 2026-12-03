import { getApps, getArticles, getIntegrations, getSettings } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

/** llms.txt — a plain-markdown map of the site for AI assistants and agents (https://llmstxt.org). */
export async function GET() {
  const [s, i, apps, articles] = await Promise.all([getSettings(), getIntegrations(), getApps(), getArticles({ limit: 50 })])
  const lines = [
    `# ${s.siteName}`,
    '',
    `> ${i.llmsIntro || s.description}`,
    '',
    'Free browser-based tools and practitioner-written analysis for IT engineers, sysadmins and solution architects. Sponsored content is always labelled.',
    '',
    '## Tools',
    ...apps.map((a) => `- [${a.name}](${absoluteUrl(`/apps/${a.slug}`)}): ${a.summary.replace(/\s+/g, ' ')} (status: ${a.status})`),
    '',
    '## Articles',
    ...articles.docs.map((a) => `- [${a.title}](${absoluteUrl(`/articles/${a.slug}`)}): ${a.excerpt.replace(/\s+/g, ' ')}`),
    '',
    '## About',
    `- [The vision](${absoluteUrl('/vision')}): what Techies Help is and how it is funded`,
    `- [About the author](${absoluteUrl('/about')})`,
    `- [Advertise](${absoluteUrl('/advertise')})`,
    '',
    '## Optional',
    `- [RSS feed](${absoluteUrl('/feed.xml')})`,
    `- [Sitemap](${absoluteUrl('/sitemap.xml')})`,
  ]
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
