/**
 * PowerPoint (.pptx) for Clean (handoff §3): document properties, speaker notes, comments (classic and modern) and
 * hidden slides. Pure: runs in the browser and in tests.
 */
import { clearProperties, dropPart, dropRels, openPkg, parseRels, propertyNames, relsPath, resolveTarget, savePkg, unescapeXml, type Pkg } from './xml'

export type PptxFindings = { properties: string[]; notes: number; comments: number; hiddenSlides: number[]; slides: number }

async function slideList(pkg: Pkg): Promise<string[]> {
  const rels = parseRels(await pkg.read('ppt/_rels/presentation.xml.rels'))
  return [...(await pkg.read('ppt/presentation.xml')).matchAll(/<p:sldId\b[^>]*r:id="([^"]+)"/g)].map((m) => resolveTarget('ppt/presentation.xml', rels.find((r) => r.id === m[1])?.target ?? ''))
}

const COMMENT_TYPE = /\/(?:comments|modernComment|comment)$/i

export async function inspectPptx(bytes: Uint8Array): Promise<PptxFindings> {
  const pkg = await openPkg(bytes)
  const slides = await slideList(pkg)
  let notes = 0, comments = 0
  const hidden: number[] = []
  for (const [i, s] of slides.entries()) {
    if (/<p:sld\b[^>]*\bshow="(?:0|false)"/.test(await pkg.read(s))) hidden.push(i + 1)
    for (const r of parseRels(await pkg.read(relsPath(s)))) {
      if (/\/notesSlide$/.test(r.type) && /<a:t>[^<]*\S[^<]*<\/a:t>/.test(await pkg.read(resolveTarget(s, r.target)))) notes++
      if (COMMENT_TYPE.test(r.type)) comments += ((await pkg.read(resolveTarget(s, r.target))).match(/<p(?:188)?:cm\b/g) ?? []).length
    }
  }
  return { properties: await propertyNames(pkg), notes, comments, hiddenSlides: hidden, slides: slides.length }
}

export type PptxCleanOptions = { properties: boolean; notes: boolean; comments: boolean }

export async function cleanPptx(pkg: Pkg, o: PptxCleanOptions) {
  const slides = await slideList(pkg)
  for (const s of slides) {
    if (o.notes) for (const r of await dropRels(pkg, s, (x) => /\/notesSlide$/.test(x.type))) await dropPart(pkg, resolveTarget(s, r.target))
    if (o.comments) for (const r of await dropRels(pkg, s, (x) => COMMENT_TYPE.test(x.type))) await dropPart(pkg, resolveTarget(s, r.target))
  }
  if (o.notes) for (const f of pkg.list(/^ppt\/notesSlides\/notesSlide\d+\.xml$/)) await dropPart(pkg, f)
  if (o.comments) {
    for (const r of await dropRels(pkg, 'ppt/presentation.xml', (x) => /\/(?:commentAuthors|authors)$/i.test(x.type))) await dropPart(pkg, resolveTarget('ppt/presentation.xml', r.target))
    for (const f of pkg.list(/^ppt\/(?:comments\/|commentAuthors\.xml$|authors\.xml$)/)) await dropPart(pkg, f)
  }
  if (o.properties) await clearProperties(pkg)
}

/** The text on slides and in notes, for showing what notes say before removing them. */
export async function pptxNotesText(bytes: Uint8Array): Promise<string[]> {
  const pkg = await openPkg(bytes)
  const out: string[] = []
  for (const f of pkg.list(/^ppt\/notesSlides\/notesSlide\d+\.xml$/)) {
    const t = [...(await pkg.read(f)).matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unescapeXml(m[1])).join(' ').trim()
    if (t) out.push(t)
  }
  return out
}

export { openPkg, savePkg }
