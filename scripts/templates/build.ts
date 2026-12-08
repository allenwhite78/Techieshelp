/**
 * npm run templates:build [-- slug ...] [--no-preview]
 *
 * Builds every template in templates/content/*.yaml into public/templates/<slug>/ (gitignored):
 *   Word:        <slug>-a4.docx, <slug>-a4.dotx, <slug>-letter.docx, <slug>-letter.dotx
 *   PowerPoint:  <slug>.pptx, <slug>.potx
 * plus <slug>.pdf (rendered by LibreOffice from the A4/16:9 file) and preview-1..6.png.
 * Runs in GitHub Actions; needs LibreOffice and poppler-utils for previews. SOFFICE overrides the binary.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
import { buildWord, type WordTemplate } from '../../templates/build/word'
import { buildPowerPoint, type DeckTemplate } from '../../templates/build/powerpoint'

const ROOT = process.cwd()
const CONTENT = path.join(ROOT, 'templates/content')
const OUT = path.join(ROOT, 'public/templates')
const args = process.argv.slice(2)
const noPreview = args.includes('--no-preview')
const only = args.filter((a) => !a.startsWith('--'))

function preview(dir: string, source: string, slug: string) {
  const soffice = process.env.SOFFICE ?? 'soffice'
  const tmp = path.join(dir, '.render')
  rmSync(tmp, { recursive: true, force: true })
  mkdirSync(tmp)
  const cmd = soffice.endsWith('.py') ? ['python3', soffice] : [soffice]
  execFileSync(cmd[0]!, [...cmd.slice(1), '--headless', '--convert-to', 'pdf', '--outdir', tmp, source], { stdio: 'pipe', timeout: 180_000 })
  const pdf = path.join(tmp, path.basename(source).replace(/\.\w+$/, '.pdf'))
  if (!existsSync(pdf)) throw new Error(`LibreOffice produced no PDF for ${source}`)
  renameSync(pdf, path.join(dir, `${slug}.pdf`))
  execFileSync('pdftoppm', ['-png', '-r', '60', '-f', '1', '-l', '6', path.join(dir, `${slug}.pdf`), path.join(tmp, 'p')])
  const pages = readdirSync(tmp).filter((f) => f.endsWith('.png')).sort()
  pages.forEach((f, i) => renameSync(path.join(tmp, f), path.join(dir, `preview-${i + 1}.png`)))
  rmSync(tmp, { recursive: true, force: true })
}

async function main() {
  const files = readdirSync(CONTENT).filter((f) => f.endsWith('.yaml')).sort()
  let built = 0
  for (const file of files) {
    const t = parse(readFileSync(path.join(CONTENT, file), 'utf8')) as WordTemplate | DeckTemplate
    if (`${t.slug}.yaml` !== file) throw new Error(`${file}: slug "${t.slug}" does not match the file name`)
    if (only.length && !only.includes(t.slug)) continue
    const dir = path.join(OUT, t.slug)
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    let source: string
    if (t.format === 'word') {
      for (const size of ['a4', 'letter'] as const) {
        for (const kind of ['docx', 'dotx'] as const) writeFileSync(path.join(dir, `${t.slug}-${size}.${kind}`), await buildWord(t, size, kind))
      }
      source = path.join(dir, `${t.slug}-a4.docx`)
    } else {
      for (const kind of ['pptx', 'potx'] as const) writeFileSync(path.join(dir, `${t.slug}.${kind}`), await buildPowerPoint(t, kind))
      source = path.join(dir, `${t.slug}.pptx`)
    }
    if (!noPreview) preview(dir, source, t.slug)
    console.log(`built ${t.slug} (${t.format})`)
    built++
  }
  if (!built) throw new Error(only.length ? `No template matches ${only.join(', ')}` : 'No templates found')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
