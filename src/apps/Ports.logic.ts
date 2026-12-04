import { PORTS, type Port } from './Ports.data'

export function search(q: string): Port[] {
  const s = q.trim().toLowerCase()
  if (!s) return PORTS
  const range = s.match(/^(\d+)\s*-\s*(\d+)$/)
  if (range) { const a = +range[1], b = +range[2]; return PORTS.filter((p) => p.port <= b && (p.to ?? p.port) >= a) }
  if (/^\d+$/.test(s)) { const n = +s; return PORTS.filter((p) => n >= p.port && n <= (p.to ?? p.port)) }
  const words = s.split(/\s+/)
  return PORTS.filter((p) => { const hay = `${p.service} ${p.desc} ${p.note ?? ''} ${p.proto}`.toLowerCase(); return words.every((w) => hay.includes(w)) })
}

export function portLabel(p: Port) { return p.to ? `${p.port}–${p.to}` : String(p.port) }

export function category(n: number): string {
  if (n < 0 || n > 65535) return 'Not a valid port (0–65535)'
  if (n < 1024) return 'Well-known (0–1023): needs root/admin to listen on Unix'
  if (n < 49152) return 'Registered (1024–49151)'
  return 'Dynamic / ephemeral (49152–65535): used for outbound client connections'
}
