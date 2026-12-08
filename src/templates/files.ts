import 'server-only'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { TemplateManifest } from './types'

/**
 * Template files, previews and manifest.json are built in GitHub Actions (npm run templates:build) and shipped in
 * the site image under public/templates/<slug>/. Local and CI builds may not have them, so pages check first.
 */
export function getManifest(slug: string): TemplateManifest | null {
  const file = join(process.cwd(), 'public', 'templates', slug, 'manifest.json')
  if (!/^[a-z0-9-]+$/.test(slug) || !existsSync(file)) return null
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as TemplateManifest
  } catch {
    return null
  }
}

export const fileUrl = (slug: string, file: string) => `/templates/${slug}/${file}`

export function formatBytes(n: number): string {
  return n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`
}
