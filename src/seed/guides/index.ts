/**
 * Seed content for setup guides: one file per guide, `src/seed/guides/<slug>.ts`, exporting a GuideData.
 * Add each file to GUIDE_SEEDS. Waves G1–G8 arrive in later PRs (GC2 onwards); GC1 ships the engine only.
 *
 * Series guides (SSO, site-to-site VPN, email authentication) build from a shared outline in ./patterns,
 * with the vendor-specific steps written fresh for each page (part 2 §2.7).
 */
import type { GuideData } from '../../guides/types'

export type GuideSeed = Omit<GuideData, 'vendors'> & { vendors: string[] }

export const GUIDE_SEEDS: GuideSeed[] = []
