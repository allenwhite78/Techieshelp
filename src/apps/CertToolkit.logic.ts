/**
 * SSL/TLS Certificate & CSR Toolkit — pure logic.
 * A small DER/ASN.1 reader (no dependencies) for X.509 certificates and PKCS#10 CSRs,
 * plus an OpenSSL / certreq config builder.
 */

// ───────── DER ─────────
type Node = { tag: number; cls: number; constructed: boolean; num: number; start: number; len: number; end: number; children?: Node[] }

function readNode(b: Uint8Array, pos: number, depth = 0): Node {
  if (depth > 40) throw new Error('Structure nested too deeply')
  const tag = b[pos]
  if (tag === undefined) throw new Error('Unexpected end of data')
  let p = pos + 1
  let len = b[p++]
  if (len & 0x80) {
    const n = len & 0x7f
    if (n === 0 || n > 4) throw new Error('Unsupported length encoding')
    len = 0
    for (let i = 0; i < n; i++) len = len * 256 + b[p++]
  }
  const node: Node = { tag, cls: tag >> 6, constructed: Boolean(tag & 0x20), num: tag & 0x1f, start: p, len, end: p + len }
  if (node.end > b.length) throw new Error('Length runs past the end of the data')
  if (node.constructed) {
    node.children = []
    let c = p
    while (c < node.end) {
      const child = readNode(b, c, depth + 1)
      node.children.push(child)
      c = child.end
    }
  }
  return node
}

const kids = (n?: Node) => n?.children ?? []
const ctx = (n: Node | undefined, k: number) => kids(n).find((c) => c.cls === 2 && c.num === k)

function oid(b: Uint8Array, n: Node): string {
  const bytes = b.subarray(n.start, n.end)
  const parts = [Math.floor(bytes[0] / 40), bytes[0] % 40]
  let v = 0
  for (let i = 1; i < bytes.length; i++) {
    v = v * 128 + (bytes[i] & 0x7f)
    if (!(bytes[i] & 0x80)) { parts.push(v); v = 0 }
  }
  return parts.join('.')
}

function str(b: Uint8Array, n: Node): string {
  const bytes = b.subarray(n.start, n.end)
  if (n.tag === 0x1e) { let s = ''; for (let i = 0; i + 1 < bytes.length; i += 2) s += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]); return s }
  return new TextDecoder(n.tag === 0x0c ? 'utf-8' : 'latin1').decode(bytes)
}

function time(b: Uint8Array, n: Node): Date {
  const s = str(b, n)
  const m = n.tag === 0x17 ? s.match(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/) : s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/)
  if (!m) return new Date(NaN)
  let y = Number(m[1])
  if (n.tag === 0x17) y += y < 50 ? 2000 : 1900
  return new Date(Date.UTC(y, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? 0)))
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (x) => x.toString(16).padStart(2, '0')).join(':').toUpperCase()

const NAMES: Record<string, string> = {
  '2.5.4.3': 'CN', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.5': 'serialNumber',
  '1.2.840.113549.1.9.1': 'emailAddress', '0.9.2342.19200300.100.1.25': 'DC', '2.5.4.97': 'organizationIdentifier',
}
const SIG: Record<string, string> = {
  '1.2.840.113549.1.1.5': 'SHA-1 with RSA', '1.2.840.113549.1.1.11': 'SHA-256 with RSA', '1.2.840.113549.1.1.12': 'SHA-384 with RSA',
  '1.2.840.113549.1.1.13': 'SHA-512 with RSA', '1.2.840.113549.1.1.10': 'RSA-PSS', '1.2.840.10045.4.3.2': 'ECDSA with SHA-256',
  '1.2.840.10045.4.3.3': 'ECDSA with SHA-384', '1.2.840.10045.4.3.4': 'ECDSA with SHA-512', '1.3.101.112': 'Ed25519', '1.2.840.113549.1.1.4': 'MD5 with RSA',
}
const CURVES: Record<string, string> = { '1.2.840.10045.3.1.7': 'P-256', '1.3.132.0.34': 'P-384', '1.3.132.0.35': 'P-521' }
const EKU: Record<string, string> = {
  '1.3.6.1.5.5.7.3.1': 'Server authentication', '1.3.6.1.5.5.7.3.2': 'Client authentication', '1.3.6.1.5.5.7.3.3': 'Code signing',
  '1.3.6.1.5.5.7.3.4': 'Email protection', '1.3.6.1.5.5.7.3.8': 'Time stamping', '1.3.6.1.5.5.7.3.9': 'OCSP signing', '1.3.6.1.4.1.311.20.2.2': 'Smart card logon',
}
const KU = ['Digital signature', 'Non-repudiation', 'Key encipherment', 'Data encipherment', 'Key agreement', 'Certificate signing', 'CRL signing', 'Encipher only', 'Decipher only']

function dn(b: Uint8Array, n: Node): { text: string; parts: [string, string][] } {
  const parts: [string, string][] = []
  for (const set of kids(n)) for (const atv of kids(set)) {
    const [o, v] = kids(atv)
    if (o && v) parts.push([NAMES[oid(b, o)] ?? oid(b, o), str(b, v)])
  }
  return { parts, text: parts.map(([k, v]) => `${k}=${v}`).join(', ') }
}

function publicKey(b: Uint8Array, spki: Node): { algorithm: string; bits?: number; detail: string } {
  const [alg, bits] = kids(spki)
  const algOid = oid(b, kids(alg)[0])
  if (algOid === '1.2.840.113549.1.1.1') {
    const inner = readNode(b, bits.start + 1)
    const mod = kids(inner)[0]
    let m = b.subarray(mod.start, mod.end)
    while (m[0] === 0 && m.length > 1) m = m.subarray(1)
    const size = m.length * 8 - Math.clz32(m[0]) + 24
    return { algorithm: 'RSA', bits: size, detail: `RSA ${size}-bit` }
  }
  if (algOid === '1.2.840.10045.2.1') {
    const curve = kids(alg)[1] ? CURVES[oid(b, kids(alg)[1])] ?? oid(b, kids(alg)[1]) : 'unknown curve'
    const bitsByCurve: Record<string, number> = { 'P-256': 256, 'P-384': 384, 'P-521': 521 }
    return { algorithm: 'ECDSA', bits: bitsByCurve[curve], detail: `ECDSA ${curve}` }
  }
  if (algOid === '1.3.101.112') return { algorithm: 'Ed25519', bits: 256, detail: 'Ed25519' }
  return { algorithm: algOid, detail: `Key algorithm ${algOid}` }
}

type Ext = { san: string[]; keyUsage: string[]; eku: string[]; isCA?: boolean; pathLen?: number; other: string[] }

function extensions(b: Uint8Array, list: Node[]): Ext {
  const e: Ext = { san: [], keyUsage: [], eku: [], other: [] }
  for (const ext of list) {
    const c = kids(ext)
    const id = oid(b, c[0])
    const octet = c[c.length - 1]
    const val = readNode(b, octet.start)
    if (id === '2.5.29.17') {
      for (const g of kids(val)) {
        if (g.num === 2) e.san.push(`DNS:${str(b, g)}`)
        else if (g.num === 7) e.san.push(`IP:${g.len === 4 ? Array.from(b.subarray(g.start, g.end)).join('.') : Array.from({ length: 8 }, (_, i) => ((b[g.start + i * 2] << 8) | b[g.start + i * 2 + 1]).toString(16)).join(':')}`)
        else if (g.num === 1) e.san.push(`email:${str(b, g)}`)
        else if (g.num === 6) e.san.push(`URI:${str(b, g)}`)
      }
    } else if (id === '2.5.29.15') {
      const unused = b[val.start]
      const bytes = b.subarray(val.start + 1, val.end)
      KU.forEach((name, i) => {
        const byte = bytes[i >> 3]
        if (byte !== undefined && (byte & (0x80 >> (i & 7))) && !(i >> 3 === bytes.length - 1 && (7 - (i & 7)) < unused)) e.keyUsage.push(name)
      })
    } else if (id === '2.5.29.37') {
      e.eku = kids(val).map((o) => EKU[oid(b, o)] ?? oid(b, o))
    } else if (id === '2.5.29.19') {
      const bc = kids(val)
      e.isCA = bc[0]?.tag === 0x01 ? b[bc[0].start] !== 0 : false
      const pl = bc.find((x) => x.tag === 0x02)
      if (pl) e.pathLen = b[pl.start]
    } else {
      const known: Record<string, string> = { '2.5.29.14': 'Subject key identifier', '2.5.29.35': 'Authority key identifier', '2.5.29.31': 'CRL distribution points', '1.3.6.1.5.5.7.1.1': 'Authority info access (OCSP / CA issuers)', '2.5.29.32': 'Certificate policies', '1.3.6.1.4.1.11129.2.4.2': 'Certificate Transparency SCTs' }
      e.other.push(known[id] ?? id)
    }
  }
  return e
}

export type Decoded = {
  kind: 'certificate' | 'csr'
  subject: string
  subjectParts: [string, string][]
  issuer?: string
  serial?: string
  notBefore?: Date
  notAfter?: Date
  signature: string
  key: { algorithm: string; bits?: number; detail: string }
  ext: Ext
  selfSigned?: boolean
  der: Uint8Array
  findings: { level: 'ok' | 'warn' | 'bad'; text: string }[]
}

export function pemBlocks(text: string): { label: string; der: Uint8Array }[] {
  const out: { label: string; der: Uint8Array }[] = []
  const re = /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const b64 = m[2].replace(/[^A-Za-z0-9+/=]/g, '')
    const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary')
    out.push({ label: m[1], der: Uint8Array.from(bin, (c) => c.charCodeAt(0)) })
  }
  return out
}

export function decode(label: string, der: Uint8Array, now = new Date()): Decoded {
  const root = readNode(der, 0)
  const top = kids(root)
  const isCsr = /REQUEST/.test(label)
  const tbs = top[0]
  const sigAlg = oid(der, kids(top[1])[0])
  const findings: Decoded['findings'] = []
  let d: Decoded
  if (isCsr) {
    const [, subjectN, spki, attrs] = kids(tbs)
    const subject = dn(der, subjectN)
    let exts: Node[] = []
    for (const a of kids(attrs)) {
      const [o, set] = kids(a)
      if (oid(der, o) === '1.2.840.113549.1.9.14') exts = kids(kids(set)[0])
    }
    d = { kind: 'csr', subject: subject.text, subjectParts: subject.parts, signature: SIG[sigAlg] ?? sigAlg, key: publicKey(der, spki), ext: extensions(der, exts), der, findings }
  } else {
    let i = 0
    const t = kids(tbs)
    if (t[0].cls === 2 && t[0].num === 0) i = 1
    const serialN = t[i], issuerN = t[i + 2], validity = t[i + 3], subjectN = t[i + 4], spki = t[i + 5]
    const extsWrap = ctx(tbs, 3)
    const subject = dn(der, subjectN)
    const issuer = dn(der, issuerN)
    let serialBytes = der.subarray(serialN.start, serialN.end)
    if (serialBytes[0] === 0 && serialBytes.length > 1) serialBytes = serialBytes.subarray(1)
    d = {
      kind: 'certificate', subject: subject.text, subjectParts: subject.parts, issuer: issuer.text, serial: hex(serialBytes),
      notBefore: time(der, kids(validity)[0]), notAfter: time(der, kids(validity)[1]), signature: SIG[sigAlg] ?? sigAlg,
      key: publicKey(der, spki), ext: extensions(der, extsWrap ? kids(kids(extsWrap)[0]) : []), selfSigned: subject.text === issuer.text, der, findings,
    }
    const days = Math.floor((d.notAfter!.getTime() - now.getTime()) / 86400000)
    if (now < d.notBefore!) findings.push({ level: 'bad', text: `Not valid yet: starts ${d.notBefore!.toUTCString()}` })
    else if (days < 0) findings.push({ level: 'bad', text: `Expired ${-days} day${days === -1 ? '' : 's'} ago` })
    else if (days <= 30) findings.push({ level: 'warn', text: `Expires in ${days} day${days === 1 ? '' : 's'}: renew now` })
    else findings.push({ level: 'ok', text: `Valid for another ${days} days` })
    const lifetime = Math.round((d.notAfter!.getTime() - d.notBefore!.getTime()) / 86400000)
    if (!d.ext.isCA && lifetime > 398) findings.push({ level: 'warn', text: `Lifetime is ${lifetime} days. Publicly trusted TLS certificates are limited to 398 days or less (and falling), so browsers would reject this from a public CA` })
    if (d.selfSigned) findings.push({ level: d.ext.isCA ? 'ok' : 'warn', text: d.ext.isCA ? 'Self-signed root CA certificate' : 'Self-signed: browsers won’t trust it unless it’s installed manually' })
  }
  const cn = d.subjectParts.find(([k]) => k === 'CN')?.[1]
  if (!d.ext.san.length && !d.ext.isCA) findings.push({ level: 'bad', text: 'No Subject Alternative Names. Browsers ignore the CN, so this won’t be trusted for any hostname' })
  else if (cn && d.ext.san.length && !d.ext.san.some((s) => s.toLowerCase() === `dns:${cn.toLowerCase()}` || s === `IP:${cn}`)) findings.push({ level: 'warn', text: `The CN (${cn}) isn’t in the SAN list. Add it as a SAN` })
  if (d.key.algorithm === 'RSA' && (d.key.bits ?? 0) < 2048) findings.push({ level: 'bad', text: `RSA ${d.key.bits}-bit key is too weak: use 2048-bit or larger` })
  if (/SHA-1|MD5/.test(d.signature)) findings.push({ level: 'bad', text: `${d.signature} signatures are no longer trusted` })
  if (d.ext.san.some((s) => /^DNS:\*\..*\*/.test(s) || /^DNS:.+\*\./.test(s))) findings.push({ level: 'warn', text: 'A wildcard is only valid as the left-most label (*.contoso.com)' })
  if (d.kind === 'csr') findings.push({ level: 'ok', text: `Certificate request for ${cn ?? 'no CN'} with ${d.ext.san.length} SAN${d.ext.san.length === 1 ? '' : 's'}` })
  return d
}

/** Decode every PEM block in the input. Private keys are detected and refused. */
export function decodeAll(text: string, now = new Date()): { items: Decoded[]; errors: string[]; privateKey: boolean } {
  const errors: string[] = []
  const privateKey = /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)
  const blocks = pemBlocks(text).filter((x) => !/PRIVATE KEY/.test(x.label))
  if (!blocks.length && text.trim() && !privateKey) errors.push('No PEM certificate or CSR found. Paste text that starts with -----BEGIN CERTIFICATE----- or -----BEGIN CERTIFICATE REQUEST-----')
  const items: Decoded[] = []
  for (const b of blocks) {
    if (!/CERTIFICATE/.test(b.label)) { errors.push(`Skipped a ${b.label} block: only certificates and CSRs are decoded`); continue }
    try { items.push(decode(b.label, b.der, now)) } catch (e) { errors.push(`Couldn’t decode a ${b.label.toLowerCase()}: ${(e as Error).message}`) }
  }
  return { items, errors, privateKey }
}

export async function fingerprint(der: Uint8Array, algo: 'SHA-256' | 'SHA-1' = 'SHA-256'): Promise<string> {
  const buf = await globalThis.crypto.subtle.digest(algo, der as unknown as ArrayBuffer)
  return hex(new Uint8Array(buf))
}

// ───────── CSR builder ─────────
export type CsrInput = { cn: string; sans: string; o: string; l: string; st: string; c: string; key: 'rsa2048' | 'rsa3072' | 'rsa4096' | 'p256' | 'p384'; file: string }

export function sanList(i: CsrInput): string[] {
  const names = i.sans.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean)
  const all = [i.cn.trim().toLowerCase(), ...names].filter(Boolean)
  return [...new Set(all)]
}

const isIp = (s: string) => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) || s.includes(':')

export function csrWarnings(i: CsrInput): string[] {
  const w: string[] = []
  const sans = sanList(i)
  if (!i.cn.trim()) w.push('Enter the main hostname (common name)')
  sans.filter((s) => !isIp(s) && !/^(\*\.)?([a-z0-9-]+\.)+[a-z]{2,63}$/.test(s) && !/^[a-z0-9-]+$/.test(s)).forEach((s) => w.push(`“${s}” isn’t a valid hostname`))
  if (sans.some((s) => /^[a-z0-9-]+$/.test(s))) w.push('Public CAs won’t issue certificates for single-label names (like “mail”) or internal names (.local). Use the FQDN, or an internal CA')
  if (sans.some((s) => /\.(local|lan|internal|corp)$/.test(s))) w.push('Names ending .local, .lan, .internal or .corp can only be issued by an internal CA')
  if (i.c && !/^[A-Z]{2}$/.test(i.c)) w.push('Country must be a 2-letter code, e.g. GB, US')
  return w
}

export function opensslConfig(i: CsrInput): string {
  const sans = sanList(i)
  const subj = [`CN = ${i.cn.trim()}`, i.o && `O = ${i.o}`, i.l && `L = ${i.l}`, i.st && `ST = ${i.st}`, i.c && `C = ${i.c}`].filter(Boolean).join('\n')
  const dns = sans.map((s, n) => (isIp(s) ? `IP.${n + 1} = ${s}` : `DNS.${n + 1} = ${s}`)).join('\n')
  return `[req]\nprompt = no\ndistinguished_name = dn\nreq_extensions = ext\n\n[dn]\n${subj}\n\n[ext]\nsubjectAltName = @alt\nkeyUsage = critical, digitalSignature${i.key.startsWith('rsa') ? ', keyEncipherment' : ''}\nextendedKeyUsage = serverAuth\n\n[alt]\n${dns}`
}

export function opensslCommand(i: CsrInput): string {
  const f = i.file.trim() || (i.cn.trim() || 'server').replace(/^\*\./, 'wildcard.').replace(/[^a-z0-9.-]/gi, '_')
  const key = i.key.startsWith('rsa') ? `-newkey rsa:${i.key.slice(3)}` : `-newkey ec -pkeyopt ec_paramgen_curve:${i.key === 'p256' ? 'P-256' : 'P-384'}`
  return `openssl req -new ${key} -nodes -keyout ${f}.key -out ${f}.csr -config ${f}.cnf\n\n# Check it before sending to your CA:\nopenssl req -in ${f}.csr -noout -text`
}

export function certreqInf(i: CsrInput): string {
  const sans = sanList(i)
  const subject = [`CN=${i.cn.trim()}`, i.o && `O=${i.o}`, i.l && `L=${i.l}`, i.st && `S=${i.st}`, i.c && `C=${i.c}`].filter(Boolean).join(', ')
  const keyLine = i.key.startsWith('rsa') ? `KeyAlgorithm = RSA\nKeyLength = ${i.key.slice(3)}` : `KeyAlgorithm = ECDSA_${i.key === 'p256' ? 'P256' : 'P384'}\nKeyLength = ${i.key === 'p256' ? 256 : 384}`
  return `[Version]\nSignature = "$Windows NT$"\n\n[NewRequest]\nSubject = "${subject}"\n${keyLine}\nExportable = TRUE\nMachineKeySet = TRUE\nHashAlgorithm = SHA256\nRequestType = PKCS10\nKeySpec = 1\nKeyUsage = 0xA0\n\n[Extensions]\n2.5.29.17 = "{text}"\n${sans.map((s) => `_continue_ = "${isIp(s) ? 'ipaddress' : 'dns'}=${s}&"`).join('\n')}\n\n[EnhancedKeyUsageExtension]\nOID = 1.3.6.1.5.5.7.3.1\n\n; Run in an elevated prompt:\n;   certreq -new request.inf ${(i.file.trim() || 'server')}.csr`
}
