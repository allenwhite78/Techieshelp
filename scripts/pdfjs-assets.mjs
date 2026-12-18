// Copies the PDF.js worker and the data files it loads at run time into public/engines/pdfjs/<version>/, so
// Document Studio serves them from its own origin and never from a CDN (Document Studio handoff §0.2–0.3).
// Only files under MIT, Apache 2.0 or BSD terms are copied (§0.3):
//   - build/pdf.worker.min.mjs (PDF.js, Apache 2.0)
//   - cmaps/*.bcmap (Adobe CMap resources, BSD 3-clause)
//   - standard_fonts/Foxit*.pfb (PDFium, BSD 3-clause); the Liberation fonts (GPL 2 with a font exception) are left
//     out, so PDFs that don't embed their fonts fall back to the system's fonts
//   - wasm/openjpeg.wasm (BSD 2-clause), wasm/jbig2.wasm (PDFium BSD and PDF.js Apache 2.0), wasm/qcms_bg.wasm (MIT)
//     and their pure-JavaScript fallbacks; QuickJS is left out (it only runs JavaScript inside PDFs, which we never do)
// Run before `next build` and `next dev`.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const pkgDir = 'node_modules/pdfjs-dist'
const { version } = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
const pinned = /PDFJS_VERSION = '([^']+)'/.exec(readFileSync('src/docstudio/pdfjs-config.ts', 'utf8'))?.[1]
if (pinned !== version) { console.error(`pdfjs-dist ${version} is installed but src/docstudio/pdfjs-config.ts pins ${pinned}: update PDFJS_VERSION.`); process.exit(1) }

const root = 'public/engines/pdfjs'
const out = join(root, version)
const marker = join(out, '.complete')
if (existsSync(marker)) process.exit(0)
if (existsSync(root)) for (const d of readdirSync(root)) if (d !== version) rmSync(join(root, d), { recursive: true, force: true })

const copyDir = (from, to, keep) => {
  mkdirSync(to, { recursive: true })
  for (const f of readdirSync(from)) if (keep(f)) copyFileSync(join(from, f), join(to, f))
}
mkdirSync(out, { recursive: true })
copyFileSync(join(pkgDir, 'build/pdf.worker.min.mjs'), join(out, 'pdf.worker.min.mjs'))
copyDir(join(pkgDir, 'cmaps'), join(out, 'cmaps'), (f) => f.endsWith('.bcmap') || f === 'LICENSE')
copyDir(join(pkgDir, 'standard_fonts'), join(out, 'standard_fonts'), (f) => f.startsWith('Foxit') || f === 'LICENSE_FOXIT')
const WASM = ['openjpeg.wasm', 'openjpeg_nowasm_fallback.js', 'jbig2.wasm', 'jbig2_nowasm_fallback.js', 'qcms_bg.wasm', 'LICENSE_OPENJPEG', 'LICENSE_PDFJS_OPENJPEG', 'LICENSE_JBIG2', 'LICENSE_PDFJS_JBIG2', 'LICENSE_QCMS', 'LICENSE_PDFJS_QCMS']
copyDir(join(pkgDir, 'wasm'), join(out, 'wasm'), (f) => WASM.includes(f))
copyFileSync(join(pkgDir, 'LICENSE'), join(out, 'LICENSE'))
copyFileSync(join(pkgDir, 'package.json'), marker)
console.log(`PDF.js ${version} assets copied to ${out}`)
