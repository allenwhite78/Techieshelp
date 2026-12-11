/**
 * npm run icons:studio -- <aws-package-folder> <azure-package-folder>
 *
 * Copies the full AWS and Azure architecture icon sets for Diagram Studio (decision-studio-multi-notation.md,
 * "Studio needs the full sets"), unchanged byte for byte, to public/icons/<vendor>/studio/<key>.svg, and writes
 * public/icons/<vendor>/studio/manifest.json (key, product name, category). The palette fetches the manifest
 * only when it's needed, and diagrams load just the icons they use, so visitors never download the whole set.
 * Nothing is recoloured, cropped, rotated or reshaped (vendor terms).
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const [awsDir, azureDir] = process.argv.slice(2)
if (!awsDir || !azureDir) throw new Error('Usage: npm run icons:studio -- <aws-package-folder> <azure-package-folder>')

export type StudioIcon = { key: string; name: string; category: string }
const slug = (s: string) => s.toLowerCase().replace(/\(([^)]*)\)/g, '-$1').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = path.join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p] })

function write(vendor: 'aws' | 'azure', icons: (StudioIcon & { src: string })[]) {
  const dest = path.join(process.cwd(), 'public/icons', vendor, 'studio')
  rmSync(dest, { recursive: true, force: true })
  mkdirSync(dest, { recursive: true })
  for (const i of icons) copyFileSync(i.src, path.join(dest, `${i.key}.svg`))
  const manifest = icons.map(({ key, name, category }) => ({ key, name, category })).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
  writeFileSync(path.join(dest, 'manifest.json'), `${JSON.stringify(manifest, null, 0).replace(/\},\{/g, '},\n{')}\n`)
  console.log(`${vendor}: ${icons.length} icons`)
}

// ---------- AWS: Architecture Service Icons (48 px) ----------
const AWS_CATEGORY: Record<string, string> = {
  'Networking-Content-Delivery': 'Networking and content delivery', 'Security-Identity': 'Security, identity and compliance',
  'Front-End-Web-Mobile': 'Front-end web and mobile', 'Migration-Modernization': 'Migration and modernisation',
  'Cloud-Financial-Management': 'Cloud financial management', 'Internet-of-Things': 'Internet of Things',
  'End-User-Computing': 'End-user computing', 'Artificial-Intelligence': 'Artificial intelligence', 'General-Icons': 'General',
}
const awsService = path.join(awsDir, 'Architecture-Service-Icons_07312026')
if (!existsSync(awsService)) throw new Error(`${awsService} not found`)
const aws: (StudioIcon & { src: string })[] = []
const seenAws = new Set<string>()
for (const file of walk(awsService).filter((f) => /\/48\/[^/]+_48\.svg$/.test(f))) {
  const dir = path.basename(path.dirname(path.dirname(file))).replace(/^Arch_/, '')
  const name = path.basename(file).replace(/^Arch_/, '').replace(/_48\.svg$/, '').replace(/-/g, ' ')
  const key = slug(name)
  if (seenAws.has(key)) continue
  seenAws.add(key)
  aws.push({ key, name, category: AWS_CATEGORY[dir] ?? dir.replace(/-/g, ' ').replace(/^(.)(.*)$/, (_, a: string, b: string) => a + b.toLowerCase()), src: file })
}
// Resource icons (Application Load Balancer, NAT gateway, User, Client and so on). Light versions only.
const awsRes = path.join(awsDir, 'Resource-Icons_07312026')
for (const file of walk(awsRes).filter((f) => /\.svg$/.test(f) && !/_Dark\.svg$/.test(f) && !/Res_48_Dark/.test(f))) {
  const base = path.basename(file).replace(/^Res_/, '').replace(/(_48)?(_Light)?\.svg$/, '')
  const [svc, ...rest] = base.split('_')
  const resource = (rest.length ? rest.join(' ') : svc!).replace(/-/g, ' ')
  const service = rest.length ? svc!.replace(/-/g, ' ') : ''
  const name = service && !resource.toLowerCase().startsWith(service.toLowerCase()) && !/^(Amazon|AWS) /.test(resource) ? `${service} ${resource}` : resource
  const key = `res-${slug(name)}`
  if (seenAws.has(key)) continue
  seenAws.add(key)
  const dir = path.relative(awsRes, file).split(path.sep)[0]!.replace(/^Res_/, '')
  const cat = AWS_CATEGORY[dir] ?? dir.replace(/-/g, ' ').replace(/^(.)(.*)$/, (_, a: string, b: string) => a + b.toLowerCase())
  aws.push({ key, name, category: `${cat} (resources)`, src: file })
}
// Group icons (the small corner icons on Region, VPC, subnet and other group frames). Light versions only; the
// frames themselves are drawn by Studio in AWS's group colours.
const awsGroups = path.join(awsDir, 'Architecture-Group-Icons_07312026')
// The AWS Cloud logo variant is a logo, so it's left out.
for (const f of readdirSync(awsGroups).filter((x) => /_32\.svg$/.test(x) && !/logo/i.test(x))) {
  const name = f.replace(/_32\.svg$/, '').replace(/-/g, ' ')
  aws.push({ key: `group-${slug(name)}`, name, category: 'Groups', src: path.join(awsGroups, f) })
}
write('aws', aws)

// ---------- Azure: Azure Public Service Icons V25 ----------
const azIcons = path.join(azureDir, 'Icons')
if (!existsSync(azIcons)) throw new Error(`${azIcons} not found`)
const LOW = new Set(['new icons', 'other', 'menu', 'general'])
const files = walk(azIcons).filter((f) => f.endsWith('.svg'))
// Prefer a real category over "new icons", "other", "menu" or "general" when an icon appears in several.
files.sort((a, b) => Number(LOW.has(path.basename(path.dirname(a)))) - Number(LOW.has(path.basename(path.dirname(b)))) || a.localeCompare(b))
const azure: (StudioIcon & { src: string })[] = []
const seenAz = new Set<string>()
const AZ_CATEGORY: Record<string, string> = { 'ai + machine learning': 'AI and machine learning', iot: 'IoT', devops: 'DevOps', intune: 'Intune', 'new icons': 'New', 'hybrid + multicloud': 'Hybrid and multicloud' }
const cap = (s: string) => AZ_CATEGORY[s] ?? (s[0]!.toUpperCase() + s.slice(1)).replace(/\s*\+\s*/g, ' and ')
for (const file of files) {
  const name = path.basename(file).replace(/^\d+-icon-service-/, '').replace(/\.svg$/, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim()
  const key = slug(name)
  if (!key || seenAz.has(key)) continue
  seenAz.add(key)
  azure.push({ key, name, category: cap(path.basename(path.dirname(file))), src: file })
}
write('azure', azure)
