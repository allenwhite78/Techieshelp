/**
 * PDF.js (pdfjs-dist, Apache 2.0) as Document Studio uses it. The version is pinned here and checked by
 * scripts/pdfjs-assets.mjs, which copies the worker, character maps, fonts and image decoders into
 * public/engines/pdfjs/<version>/ so they're served from our own origin (handoff §0.2).
 */
export const PDFJS_VERSION = '6.5.438'
export const PDFJS_BASE = `/engines/pdfjs/${PDFJS_VERSION}`

/**
 * Options for every getDocument call. Nothing here reaches another origin: the worker and data come from
 * PDFJS_BASE, and scripting, XFA and eval are off. Fonts a PDF doesn't embed fall back to system fonts.
 */
export const PDFJS_OPTIONS = {
  cMapUrl: `${PDFJS_BASE}/cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `${PDFJS_BASE}/standard_fonts/`,
  wasmUrl: `${PDFJS_BASE}/wasm/`,
  useSystemFonts: true,
  isEvalSupported: false,
  enableXfa: false,
  stopAtErrors: false,
} as const
