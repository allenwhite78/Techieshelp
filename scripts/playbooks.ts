/**
 * Compiles playbooks/*.md into src/patch-tuesday/playbooks.generated.ts so the pages and Markdown twins can
 * import them without reading files at runtime. Run with `npm run playbooks` (or `--check` in tests/CI).
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const OUT = join(ROOT, 'src/patch-tuesday/playbooks.generated.ts')

export function generate(): string {
  const dir = join(ROOT, 'playbooks')
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort()
  const entries = files.map((f) => `  ${JSON.stringify(f.replace(/\.md$/, ''))}: ${JSON.stringify(readFileSync(join(dir, f), 'utf8').trim())},`)
  return `// Generated from playbooks/*.md by \`npm run playbooks\`. Don't edit by hand.\n\nexport const PLAYBOOKS: Record<string, string> = {\n${entries.join('\n')}\n}\n`
}

if (process.argv[1] && /playbooks\.ts$/.test(process.argv[1])) {
  const next = generate()
  if (process.argv.includes('--check')) {
    const current = readFileSync(OUT, 'utf8')
    if (current !== next) {
      console.error('playbooks.generated.ts is out of date. Run `npm run playbooks`.')
      process.exit(1)
    }
  } else {
    writeFileSync(OUT, next)
    console.log(`Wrote ${OUT}`)
  }
}
