import { existsSync, readdirSync, readFileSync, statSync } from 'fs'
import { join, relative } from 'path'
import { describe, expect, it } from 'vitest'
import { NOT_STORAGE, STORAGE_REGISTRY, isRegistered } from './storageRegistry'

/**
 * CI check for the privacy page's cookie and storage table (legal pages handoff §3.8): any code that touches browser
 * storage or cookies must be registered in storageRegistry.ts, so the published table stays true.
 */
const ROOT = join(__dirname, '..', '..')
const SRC = join(ROOT, 'src')
const STORAGE_API = /\b(localStorage|sessionStorage|indexedDB)\b|document\.cookie|cookieStore/

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return name === 'migrations' || name === 'node_modules' ? [] : sourceFiles(p)
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) && name !== 'payload-types.ts' ? [p] : []
  })
}

const files = sourceFiles(SRC).map((p) => ({ path: relative(ROOT, p), text: readFileSync(p, 'utf8') }))
const registered = new Set(STORAGE_REGISTRY.flatMap((e) => e.files))
/** Files that mention storage only in comments or documentation strings. */
const MENTIONS_ONLY = new Set(['src/lib/storageRegistry.ts'])
const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

describe('storage registry', () => {
  it('every file that touches browser storage or cookies is registered', () => {
    const users = files.filter((f) => !MENTIONS_ONLY.has(f.path) && STORAGE_API.test(code(f.text))).map((f) => f.path)
    const missing = users.filter((p) => !registered.has(p))
    expect(missing, 'Register these files (and the keys they use) in src/lib/storageRegistry.ts').toEqual([])
  })

  it('every storage key written directly in code is registered', () => {
    const keys = new Set<string>()
    for (const f of files) {
      // ${NAME} where NAME is a string constant in the same file (the theme boot script) resolves to its value.
      const consts = new Map([...f.text.matchAll(/const\s+([A-Z_][A-Z0-9_]*)\s*=\s*['"]([^'"]+)['"]/g)].map((m) => [m[1]!, m[2]!]))
      const resolve = (k: string) => k.replace(/\$\{\s*([A-Za-z_][\w.]*)\s*\}/g, (_, n: string) => consts.get(n) ?? 'x')
      for (const m of code(f.text).matchAll(/(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\(\s*(['"`])([^'"`]+)\1/g)) {
        keys.add(resolve(m[2]!))
      }
      for (const m of code(f.text).matchAll(/['"`](th[-:][A-Za-z0-9:_.${}-]+)['"`]/g)) {
        const k = m[1]!.replace(/\$\{[^}]+\}/g, 'x')
        if (!NOT_STORAGE.includes(k)) keys.add(k)
      }
    }
    expect([...keys].filter((k) => !isRegistered(k)), 'Add these keys to src/lib/storageRegistry.ts').toEqual([])
  })

  it('the files listed in the registry still exist', () => {
    expect(STORAGE_REGISTRY.flatMap((e) => e.files).filter((p) => !existsSync(join(ROOT, p)))).toEqual([])
  })

  it('every entry says what it is for and how long it lasts', () => {
    for (const e of STORAGE_REGISTRY) {
      expect(e.purpose.length, e.key).toBeGreaterThan(20)
      expect(e.duration.length, e.key).toBeGreaterThan(3)
    }
  })
})
