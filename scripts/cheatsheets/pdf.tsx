/**
 * Renders every built cheat sheet to PDF (A4 and US Letter, landscape) and a print-preview PNG thumbnail.
 * Runs in GitHub Actions before the image is built (.github/workflows/docker-image.yml), so the files ship in
 * the site image under public/cheat-sheets/. Never runs on the droplet. No database or server needed: the
 * sheet is rendered from the same code and stylesheet as the web page.
 *
 *   npm run cheatsheets:pdf            (needs `npx playwright install chromium` once)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { chromium } from 'playwright'
import { SHEETS } from '../../src/cheatsheets'
import SheetView from '../../src/cheatsheets/SheetView'

const ROOT = join(import.meta.dirname, '../..')
const OUT = join(ROOT, 'public/cheat-sheets')
// The site's own fonts (brand pass), embedded so the PDF looks the same on every machine.
const font = (f: string) => `data:font/woff2;base64,${readFileSync(join(ROOT, 'src/fonts', f)).toString('base64')}`
const css = readFileSync(join(ROOT, 'src/cheatsheets/sheet.css'), 'utf8')
const date = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

function html(slug: string): string {
  const s = SHEETS[slug]!
  const body = renderToStaticMarkup(
    <div className="cs-printable">
      <div className="cs-print-head">
        <h1>{s.title.replace(/ cheat sheet$/, '')}</h1>
        <span>techieshelp.com · v{s.version}</span>
      </div>
      <SheetView sheet={s} print />
      {s.attribution && <p className="cs-print-foot">{s.attribution}</p>}
    </div>,
  )
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>${s.title}</title><style>
@font-face { font-family: 'Atkinson Hyperlegible Next'; src: url(${font('atkinson-hyperlegible-next-latin-wght-normal.woff2')}) format('woff2'); font-weight: 200 800; }
@font-face { font-family: 'Atkinson Hyperlegible Mono'; src: url(${font('atkinson-hyperlegible-mono-latin-wght-normal.woff2')}) format('woff2'); font-weight: 200 800; }
:root { --mono: 'Atkinson Hyperlegible Mono', Consolas, monospace; }
html, body { margin: 0; font-family: 'Atkinson Hyperlegible Next', Arial, sans-serif; line-height: 1.3; }
${css}
/* This document holds only the sheet, so the browser-print trick that hides the rest of the page isn't needed. */
@media print { body * { visibility: visible; } .cs-printable { position: static; } }
</style></head><body>${body}</body></html>`
}

async function main() {
  mkdirSync(join(OUT, 'pdf'), { recursive: true })
  mkdirSync(join(OUT, 'thumbs'), { recursive: true })
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1123, height: 794 } })
  const report: string[] = []
  const over: string[] = []
  for (const slug of Object.keys(SHEETS)) {
    const s = SHEETS[slug]!
    await page.setContent(html(slug), { waitUntil: 'load' })
    await page.emulateMedia({ media: 'print' })
    const footer = `<div style="width:100%;font-size:7px;color:#5F6B7D;padding:0 9mm;display:flex;justify-content:space-between;font-family:Arial,sans-serif"><span>techieshelp.com/cheat-sheets/${slug} · v${s.version} · ${date(s.checked)}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`
    for (const [format, suffix] of [['A4', ''], ['Letter', '-letter']] as const) {
      const pdf = await page.pdf({ format, landscape: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: footer, margin: { top: '9mm', bottom: '12mm', left: '9mm', right: '9mm' } })
      writeFileSync(join(OUT, 'pdf', `${slug}${suffix}.pdf`), pdf)
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
      report.push(`${slug}${suffix}: ${pages} page(s), ${(pdf.length / 1024).toFixed(0)} KB`)
      if (pages > s.pages) over.push(`${slug}${suffix} is ${pages} pages; the target is ${s.pages}`)
    }
    // Thumbnail: the top of the first page, as the print layout looks.
    await page.setViewportSize({ width: 1123, height: 794 })
    await page.screenshot({ path: join(OUT, 'thumbs', `${slug}.png`), clip: { x: 0, y: 0, width: 1123, height: 794 } })
  }
  await browser.close()
  console.log(report.join('\n'))
  // A sheet that spills onto an extra page prints badly: fail so it gets trimmed before release.
  if (over.length) {
    console.error(`Too long:\n  ${over.join('\n  ')}`)
    process.exit(1)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
