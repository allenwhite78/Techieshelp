/**
 * Turns a merged PR's title into one plain line for "Recent changes" on the About panel, or null when it isn't
 * something a visitor to the tool would notice (content batches, CI, dependency bumps, the MCP package, plumbing).
 */
const NOT_VISIBLE = [
  /^\[?(guides|content|reference|walkthroughs)\b/i, /^(merge|release|revert|wave|ci|chore|test|tests|docs|build|bump|deps)\b/i, /^\d{4}-\d{2}-\d{2}\b/,
  /\bmcp batch\b|\bmcp publish/i, /\bimport \(|nightly .*import/i, /\bfreshness\b|tool-sources\.json|out-of-memory|\bCI\b|npm audit|dependabot/i,
  /search console|first impressions|launch readiness|linkable from|seo-ai|content pass|smoke test|registry|review gate/i, /^wave |^templates:|^cheat sheets:|^e1:|^n2b:|^r\d/i,
]
/** Our own planning codes: "DS10:", "(H5c)", "C4b:", "(D4 batch 5)", "K4a:", "batch 3". They mean nothing to a reader. */
const CODE = /\s*\((?:[A-Z]{1,2}\d+(?:\.\d+)*[a-z]?|[A-Z]\.\d+(?:\.\d+)*)(?:\s+(?:batch|part|item)\s+\w+)?\)|\s+(?:[A-Z]{1,2}\d+(?:\.\d+)*[a-z]?)(?:\s+(?:batch|part)\s+\d+)?(?=:|$)/g

/** The panel is on the tool's own page, so its name in front of a change is noise. */
const OWN_NAME = /^(?:document studio|diagram studio|cloud cost explorer|it calendar|mcp set-up|observability cost|[\w ]+ (?:generator|calculator|builder|planner|analy[sz]er)):\s+/i

/** Plain wording for PRs whose titles were written for us, not for readers. null: nothing a reader would notice. */
const REWORDED = {
  87: null, 121: 'Trends, and an annual review page', 138: 'A trademark notice, and no ads around the generator', 142: 'See any ArchiMate diagram in version 4, with what changed',
  177: 'Fixes to how some updates are filed', 194: 'Figures checked against official sources, with corrections', 213: 'Official sources added', 216: 'Official sources added', 217: 'Official sources added',
  208: 'VS Code’s portable .mcp.json format', 288: 'Seven more products with end-of-support pages', 292: 'Official sources added', 304: 'Fixes to how some updates are filed', 317: 'Java 27 end dates corrected', 319: 'Official sources added',
  347: 'Official sources added, with corrections', 349: 'Official sources added, with Z-Wave and LoRaWAN figures updated', 351: null, 358: 'Workflows that run several steps in one go', 363: 'Clearer wording about what it covers',
  365: 'Compare two versions of a document', 366: 'Compare versions: exports and a contract review workflow', 372: 'Official sources added, with corrected costs', 374: 'Clearer version labels and working vendor links',
  376: 'Clearer tables and headings for keyboard and screen reader users', 379: 'Current models, prices and rules, with official sources', 380: 'Official sources added, with corrections',
}
/** The PR's number, from a squash merge's "(#123)". */
export const prNumber = (raw) => Number(raw.match(/\(#(\d+)\)\s*$/)?.[1]) || undefined

export function plainTitle(raw) {
  const n = prNumber(raw)
  if (n && n in REWORDED) return REWORDED[n]
  const t = raw.replace(/\s*\(#\d+\)\s*$/, '').trim()
  if (NOT_VISIBLE.some((re) => re.test(t))) return null
  const s = t.replace(CODE, '').replace(/^(?:[A-Z]{1,3}\d+[a-z]?):\s*/, '').replace(/,?\s*(?:and )?review screenshots/i, '').replace(/\s+/g, ' ').replace(/^[:\s]+/, '').trim()
  const own = s.replace(OWN_NAME, '')
  return own.length >= 6 ? own[0].toUpperCase() + own.slice(1) : null
}
