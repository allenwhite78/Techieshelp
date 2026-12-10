/**
 * Writes src/legal/third-party.json: the software the site is built on (package.json dependencies), with each
 * package's version, licence and home page from its own package.json. The /licences page renders it, and
 * src/legal/legal.test.ts fails if it's out of step with package.json. Run after changing dependencies:
 *
 *   npm run legal:licences   (from the repository root)
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { dependencies: Record<string, string> }
type Meta = { version?: string; license?: string | { type?: string }; homepage?: string; repository?: string | { url?: string } }

const clean = (u?: string) => (u ?? '').replace(/^git\+/, '').replace(/^git:\/\//, 'https://').replace(/\.git(#.*)?$/, '').replace(/#.*$/, '')
const rows = Object.keys(pkg.dependencies).sort().map((name) => {
  const m = JSON.parse(readFileSync(join(root, 'node_modules', name, 'package.json'), 'utf8')) as Meta
  const license = typeof m.license === 'string' ? m.license : m.license?.type ?? 'See package'
  const repo = typeof m.repository === 'string' ? m.repository : m.repository?.url
  const url = clean(m.homepage) || clean(repo) || `https://www.npmjs.com/package/${name}`
  return { name, version: m.version ?? '', license, url: url.startsWith('http') ? url : `https://www.npmjs.com/package/${name}` }
})
writeFileSync(join(root, 'src', 'legal', 'third-party.json'), JSON.stringify(rows, null, 2) + '\n')
console.log(`Wrote ${rows.length} packages to src/legal/third-party.json`)
