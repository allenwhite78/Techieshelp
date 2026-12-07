/**
 * Semantic search playground helpers: chunking with overlap, cosine similarity,
 * BM25 keyword ranking for comparison, and a 2D PCA projection of embeddings.
 */
export type Doc = { title: string; text: string }
export type Chunk = { id: number; doc: number; title: string; text: string; start: number; words: number }
export type Strategy = 'paragraph' | 'sentence' | 'fixed'

const words = (s: string) => s.match(/\S+/g) ?? []

/** Split documents into chunks of about `size` words with `overlap` words carried over. */
export function chunk(docs: Doc[], strategy: Strategy, size: number, overlap: number): Chunk[] {
  const out: Chunk[] = []
  const size_ = Math.max(10, size), ov = Math.max(0, Math.min(overlap, Math.floor(size_ / 2)))
  docs.forEach((d, di) => {
    const text = d.text.replace(/\r\n/g, '\n')
    if (!text.trim()) return
    let units: { text: string; start: number }[] = []
    if (strategy === 'paragraph') {
      const re = /[^\n]+(?:\n(?!\s*\n)[^\n]+)*/g; let m
      while ((m = re.exec(text))) units.push({ text: m[0].trim(), start: m.index })
    } else if (strategy === 'sentence') {
      const re = /[^.!?\n]+(?:[.!?]+|\n|$)/g; let m
      while ((m = re.exec(text))) if (m[0].trim()) units.push({ text: m[0].trim(), start: m.index })
    } else {
      const re = /\S+/g; let m
      while ((m = re.exec(text))) units.push({ text: m[0], start: m.index })
    }
    units = units.filter((u) => u.text)
    // Pack units into chunks up to `size` words; carry `overlap` words into the next.
    let cur: { text: string; start: number }[] = []
    let count = 0
    const flush = () => {
      if (!cur.length) return
      const t = cur.map((u) => u.text).join(strategy === 'fixed' ? ' ' : strategy === 'sentence' ? ' ' : '\n\n')
      out.push({ id: out.length, doc: di, title: d.title || `Document ${di + 1}`, text: t, start: cur[0].start, words: words(t).length })
      if (ov > 0) {
        const keep: { text: string; start: number }[] = []; let w = 0
        for (let i = cur.length - 1; i >= 0 && w < ov; i--) { keep.unshift(cur[i]); w += words(cur[i].text).length }
        cur = keep.length < cur.length ? keep : []; count = cur.reduce((s, u) => s + words(u.text).length, 0)
      } else { cur = []; count = 0 }
    }
    for (const u of units) {
      const n = words(u.text).length
      if (count + n > size_ && count > 0) flush()
      if (n > size_ && strategy !== 'fixed') {
        // A single paragraph or sentence longer than the size: split it by words.
        const ws = words(u.text)
        for (let i = 0; i < ws.length; i += size_ - ov) { cur = [{ text: ws.slice(i, i + size_).join(' '), start: u.start }]; count = Math.min(size_, ws.length - i); flush(); cur = []; count = 0 }
        continue
      }
      cur.push(u); count += n
    }
    if (cur.length && (out.length === 0 || out[out.length - 1].doc !== di || count > ov)) flush()
  })
  return out
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i] }
  return na && nb ? dot / Math.sqrt(na * nb) : 0
}

export function rank(query: number[], vectors: number[][]): { id: number; score: number }[] {
  return vectors.map((v, id) => ({ id, score: cosine(query, v) })).sort((x, y) => y.score - x.score)
}

// ---------- BM25 keyword baseline ----------

const STOP = new Set('a an and are as at be by for from has have how i in is it its of on or that the this to was what when where which who why will with you your'.split(' '))
export const terms = (s: string) => (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((t) => !STOP.has(t))

export function bm25(query: string, texts: string[], k1 = 1.2, b = 0.75): { id: number; score: number }[] {
  const docs = texts.map(terms)
  const avg = docs.reduce((s, d) => s + d.length, 0) / Math.max(1, docs.length)
  const df = new Map<string, number>()
  for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1)
  const q = [...new Set(terms(query))]
  return docs.map((d, id) => {
    let s = 0
    for (const t of q) {
      const f = d.filter((x) => x === t).length
      if (!f) continue
      const idf = Math.log(1 + (docs.length - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5))
      s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.length) / (avg || 1)))
    }
    return { id, score: s }
  }).sort((x, y) => y.score - x.score)
}

// ---------- 2D projection ----------

/** Project vectors to 2D with PCA (power iteration), for plotting. */
export function pca2(vectors: number[][]): [number, number][] {
  const n = vectors.length
  if (!n) return []
  const dim = vectors[0].length
  const mean = new Array(dim).fill(0)
  for (const v of vectors) for (let i = 0; i < dim; i++) mean[i] += v[i] / n
  const X = vectors.map((v) => v.map((x, i) => x - mean[i]))
  const comps: number[][] = []
  for (let c = 0; c < 2; c++) {
    let w = Array.from({ length: dim }, (_, i) => Math.sin(i * 12.9898 + c * 78.233) + 0.1)
    for (let it = 0; it < 60; it++) {
      const next = new Array(dim).fill(0)
      for (const x of X) { const p = x.reduce((s, xi, i) => s + xi * w[i], 0); for (let i = 0; i < dim; i++) next[i] += p * x[i] }
      for (const prev of comps) { const d = next.reduce((s, xi, i) => s + xi * prev[i], 0); for (let i = 0; i < dim; i++) next[i] -= d * prev[i] }
      const norm = Math.sqrt(next.reduce((s, x) => s + x * x, 0)) || 1
      w = next.map((x) => x / norm)
    }
    comps.push(w)
  }
  return X.map((x) => [x.reduce((s, xi, i) => s + xi * comps[0][i], 0), x.reduce((s, xi, i) => s + xi * comps[1][i], 0)])
}

export const SAMPLE_DOCS: Doc[] = [
  { title: 'VPN guide', text: 'To connect to the VPN, open the GlobalProtect client and sign in with your work account.\n\nIf the VPN keeps disconnecting, check your home Wi-Fi signal and restart the client. Hotel and train Wi-Fi often block VPN traffic; try your phone’s hotspot instead.\n\nThe VPN is only needed for the finance system and file shares. Email, Teams and SharePoint work without it.' },
  { title: 'Password policy', text: 'Passwords must be at least 14 characters. Use three random words rather than a complex short password.\n\nYou will not be asked to change your password regularly. Change it straight away if you think someone else knows it.\n\nNever share your password, even with IT. The service desk will never ask for it.' },
  { title: 'New starter equipment', text: 'New starters get a laptop, charger, headset and a monitor for home working. Equipment is ordered by the line manager at least five working days before the start date.\n\nIf something is missing on your first day, contact the service desk and we will send a replacement by courier.' },
  { title: 'Printing', text: 'Print to the Follow-Me queue and release the job at any office printer with your ID badge.\n\nIf a print job is stuck, cancel it from the printer’s touchscreen and send it again. Colour printing is available on the second floor only.' },
  { title: 'Remote access to files', text: 'Files in OneDrive and SharePoint can be opened from anywhere without the VPN. Old network drives such as the H: and S: drives need the VPN.\n\nWe are moving shared drives to SharePoint during the spring, team by team.' },
]
