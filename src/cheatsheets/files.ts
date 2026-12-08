import 'server-only'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

/**
 * PDFs and print-preview thumbnails are rendered in GitHub Actions (scripts/cheatsheets/pdf.tsx) and shipped
 * in the site image under public/cheat-sheets/. Local and CI builds may not have them, so pages check first.
 */
const dir = (...p: string[]) => join(process.cwd(), 'public', 'cheat-sheets', ...p)
export const hasPdf = (slug: string) => existsSync(dir('pdf', `${slug}.pdf`))
export const hasThumb = (slug: string) => existsSync(dir('thumbs', `${slug}.png`))
