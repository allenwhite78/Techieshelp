import type { WalkthroughContent } from './types'
import { IDENTITY_SECURITY } from './identity-security'
import { NETWORKING_EMAIL } from './networking-email'
import { CLOUD } from './cloud'
import { ARCHITECTURE_DATA } from './architecture-data'
import { AI_OPS_DEV } from './ai-ops-dev'
import { ARCHITECTURE_TOGAF } from './architecture-togaf'
import { DATA_AI } from './data-ai'
import { ENTERPRISE_APPS } from './enterprise-apps'

export type { WalkthroughContent } from './types'

/** Answer-first page content by walkthrough slug. */
export const CONTENT: Record<string, WalkthroughContent> = { ...IDENTITY_SECURITY, ...NETWORKING_EMAIL, ...CLOUD, ...ARCHITECTURE_DATA, ...AI_OPS_DEV, ...ARCHITECTURE_TOGAF, ...DATA_AI, ...ENTERPRISE_APPS }

export const getContent = (slug: string): WalkthroughContent | undefined => CONTENT[slug]

/** Default title when the SEO tab is empty (standard §3). */
export const defaultTitle = (c: WalkthroughContent) => {
  const full = `${c.topic} explained: animated walkthrough`
  return full.length <= 60 ? full : `${c.topic} explained`
}
