import { withAbout } from '@/apps/about'
import { absoluteUrl } from '@/lib/site'
import { markdownResponse } from '@/lib/twins'
import { COST_APP_PATH, COST_LANDING_PATH, costLandingMarkdown } from '@/cost/landing'

/** Markdown twin of /apps/cloud-cost-explorer (served at /apps/cloud-cost-explorer.md). */
export async function GET() {
  return markdownResponse(withAbout(costLandingMarkdown(absoluteUrl(COST_LANDING_PATH), absoluteUrl(COST_APP_PATH)), 'studio:cloud-costs'), COST_LANDING_PATH)
}
