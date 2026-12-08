import { blockPlain } from './SheetView'
import type { Sheet } from './types'

/** Plain-text body for JSON-LD and search: every block's title and text. */
export const sheetBodyText = (s: Sheet) => s.blocks.map((b) => blockPlain(b)).join(' ').slice(0, 6000)

/** Default page title: "<topic> cheat sheet", kept to 60 characters before the site suffix. */
export const sheetTitle = (s: Sheet) => (s.title.length <= 60 ? s.title : s.title.replace(/ cheat sheet$/, ''))
