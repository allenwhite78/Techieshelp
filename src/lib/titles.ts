/**
 * Page titles (plain headings handoff §2.1). The layout appends `TITLE_SEPARATOR + site name` to every plain
 * title, so helpers that build titles budget for it: the whole title, suffix included, should fit Google's
 * roughly 60 characters. No imports, so vitest can load it from anywhere.
 */
export const SITE_NAME = 'Techies Help'
/** Same separator as the tool and article SEO titles stored in the CMS (" | Techies Help"). */
export const TITLE_SEPARATOR = ' | '
export const TITLE_SUFFIX = `${TITLE_SEPARATOR}${SITE_NAME}`
export const MAX_TITLE = 60
/** The most a plain title can be before the suffix pushes it past MAX_TITLE (45). */
export const MAX_BASE_TITLE = MAX_TITLE - TITLE_SUFFIX.length
