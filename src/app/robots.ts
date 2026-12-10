import type { MetadataRoute } from 'next'
import { getIntegrations } from '@/lib/data'
import { siteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'meta-externalagent', 'Bytespider']

export default async function robots(): Promise<MetadataRoute.Robots> {
  const i = await getIntegrations()
  const allowAi = i.allowAiCrawlers !== false
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/ad/', '/dl/', '/search'] },
      ...(allowAi
        ? [{ userAgent: AI_BOTS, allow: '/', disallow: ['/admin', '/api/', '/ad/'] }]
        : [{ userAgent: AI_BOTS, disallow: '/' }]),
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}
