/**
 * Web Serial terminal helpers: input encoding, line assembly with timestamps,
 * hex dumps, log formatting and hints from common device output.
 */
export const BAUDS = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 74880, 115200, 230400, 460800, 921600, 1000000, 2000000]
export type Ending = 'none' | 'lf' | 'cr' | 'crlf'
export const ENDINGS: Record<Ending, { label: string; bytes: number[] }> = {
  none: { label: 'None', bytes: [] }, lf: { label: 'LF (\\n)', bytes: [10] }, cr: { label: 'CR (\\r)', bytes: [13] }, crlf: { label: 'CR LF (\\r\\n)', bytes: [13, 10] },
}

export function parseHex(s: string): { bytes: number[] | null; error?: string } {
  const clean = s.replace(/0x/gi, '').replace(/[\s,:-]+/g, '')
  if (!clean) return { bytes: [] }
  if (!/^[0-9a-f]+$/i.test(clean)) return { bytes: null, error: 'Hex can only contain 0–9 and A–F (spaces, commas and 0x are fine).' }
  if (clean.length % 2) return { bytes: null, error: 'Hex needs an even number of digits: each byte is two.' }
  return { bytes: clean.match(/../g)!.map((h) => parseInt(h, 16)) }
}

/** Backslash escapes in text mode: \n \r \t \xNN \\ */
export function unescape(s: string): string {
  return s.replace(/\\(x[0-9a-f]{2}|n|r|t|\\)/gi, (_, e: string) => (e === 'n' ? '\n' : e === 'r' ? '\r' : e === 't' ? '\t' : e === '\\' ? '\\' : String.fromCharCode(parseInt(e.slice(1), 16))))
}

export function encodeInput(text: string, mode: 'text' | 'hex', ending: Ending, escapes = true): { bytes: Uint8Array | null; error?: string } {
  if (mode === 'hex') {
    const r = parseHex(text)
    if (!r.bytes) return { bytes: null, error: r.error }
    return { bytes: new Uint8Array([...r.bytes, ...ENDINGS[ending].bytes]) }
  }
  const body = new TextEncoder().encode(escapes ? unescape(text) : text)
  return { bytes: new Uint8Array([...body, ...ENDINGS[ending].bytes]) }
}

// ---------- Receiving ----------

export type Line = { t: number; text: string; dir: 'rx' | 'tx' | 'info' }

// eslint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07/g
export const stripAnsi = (s: string) => s.replace(ANSI, '')

/** Turns a stream of decoded text into complete lines, timestamped when each line started. */
export class LineAssembler {
  private partial = ''
  private started = 0
  constructor(private ansi = true) {}
  push(text: string, now: number): Line[] {
    const out: Line[] = []
    if (!this.partial) this.started = now
    let buf = this.partial + text
    buf = buf.replace(/\r\n/g, '\n')
    const parts = buf.split(/\n|\r(?!$)/)
    this.partial = parts.pop() ?? ''
    for (const p of parts) { out.push({ t: this.started, text: this.ansi ? stripAnsi(p) : p, dir: 'rx' }); this.started = now }
    if (this.partial.endsWith('\r')) this.partial = this.partial.slice(0, -1)
    return out
  }
  /** Text received but not yet ended with a newline, such as a prompt. */
  pending(): Line | null { return this.partial ? { t: this.started, text: this.ansi ? stripAnsi(this.partial) : this.partial, dir: 'rx' } : null }
  flush(): Line[] { const p = this.pending(); this.partial = ''; return p ? [p] : [] }
}

export function hexDump(bytes: Uint8Array | number[], offset = 0, width = 16): string {
  const b = Array.from(bytes)
  const out: string[] = []
  for (let i = 0; i < b.length; i += width) {
    const row = b.slice(i, i + width)
    const hex = row.map((x) => x.toString(16).padStart(2, '0')).join(' ').padEnd(width * 3 - 1, ' ')
    const asc = row.map((x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : '.')).join('')
    out.push(`${(offset + i).toString(16).padStart(8, '0')}  ${hex}  |${asc}|`)
  }
  return out.join('\n')
}

export const ts = (t: number) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}.${String(d.getMilliseconds()).padStart(3, '0')}` }

export function formatLog(lines: Line[], opts: { timestamps: boolean; arrows: boolean }): string {
  return lines.map((l) => `${opts.timestamps ? `[${ts(l.t)}] ` : ''}${opts.arrows ? (l.dir === 'tx' ? '> ' : l.dir === 'info' ? '# ' : '') : ''}${l.text}`).join('\n') + (lines.length ? '\n' : '')
}

/** Share of bytes that aren't printable text: a high share usually means the wrong baud rate. */
export function garbled(bytes: Uint8Array | number[]): number {
  const b = Array.from(bytes)
  if (b.length < 32) return 0
  const bad = b.filter((x) => !(x === 9 || x === 10 || x === 13 || (x >= 32 && x < 127) || x >= 0xc2)).length
  return bad / b.length
}

export type Hint = { id: string; level: 'info' | 'warn'; text: string }

const RULES: [RegExp, Hint][] = [
  [/rst:0x[0-9a-f]+ \(\w+\),boot:0x[0-9a-f]+/i, { id: 'esp-boot', level: 'info', text: 'ESP32 ROM boot message. “boot:0x13” or similar is a normal flash boot; “DOWNLOAD” means it’s waiting for firmware (GPIO0 held low).' }],
  [/Guru Meditation Error/i, { id: 'esp-panic', level: 'warn', text: 'ESP32 crash (Guru Meditation). Copy the Backtrace line and decode it with the ESP-IDF or PlatformIO exception decoder against your firmware’s .elf file.' }],
  [/Brownout detector was triggered/i, { id: 'esp-brownout', level: 'warn', text: 'Brownout: the supply voltage dipped, usually when Wi-Fi starts. Use a better USB cable or power supply, or add a capacitor near the module.' }],
  [/Task watchdog got triggered|wdt reset|WDT reset/i, { id: 'wdt', level: 'warn', text: 'Watchdog reset: a task blocked for too long. Add delays or yield in long loops.' }],
  [/waiting for download/i, { id: 'esp-dl', level: 'info', text: 'The board is in download (flashing) mode. Release BOOT and press reset (EN) to run the firmware.' }],
  [/ets Jan  8 2013|ets_main\.c/i, { id: 'esp8266', level: 'info', text: 'ESP8266 boot messages appear at 74880 baud; your sketch may use 115200 after boot.' }],
  [/Press RETURN to get started|^\s*(\S+)(>|#)\s*$/m, { id: 'cisco', level: 'info', text: 'Network device console. Common settings are 9600 baud, 8 data bits, no parity, 1 stop bit, no flow control. Press Enter to get a prompt.' }],
  [/login:\s*$|Password:\s*$/m, { id: 'login', level: 'info', text: 'A login prompt. Anything you type is sent to the device and appears in the log, so clear or don’t save the log if you type a password.' }],
  [/U-Boot|Hit any key to stop autoboot/i, { id: 'uboot', level: 'info', text: 'U-Boot bootloader. Pressing a key in time stops autoboot and gives you the bootloader prompt.' }],
  [/Traceback \(most recent call last\)/, { id: 'py', level: 'warn', text: 'MicroPython or CircuitPython exception. The last line names the error; the lines above show where.' }],
]

export function hints(text: string, rxBytes: number[] = []): Hint[] {
  const out: Hint[] = []
  for (const [re, h] of RULES) if (re.test(text) && !out.some((x) => x.id === h.id)) out.push(h)
  const g = garbled(rxBytes.slice(-2048))
  if (g > 0.2) out.unshift({ id: 'baud', level: 'warn', text: `${Math.round(g * 100)}% of recent bytes aren’t text. That usually means the wrong baud rate: try 115200, 9600 or 74880.` })
  return out
}

export function supportMessage(nav: { serial?: unknown; userAgent?: string } | undefined, secure: boolean): string | null {
  if (!secure) return 'Web Serial only works on secure (https) pages.'
  if (!nav || !('serial' in nav) || !nav.serial) return 'Your browser doesn’t support Web Serial. Use Chrome, Edge or Opera on a desktop computer (Windows, macOS, Linux or ChromeOS). Firefox and Safari don’t support it, and nor does Chrome on iOS.'
  return null
}

/** A recorded ESP32 boot with a brownout, for trying the terminal without a device. */
export const SAMPLE_LOG = `ets Jun  8 2016 00:22:57

rst:0x1 (POWERON_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)
configsip: 0, SPIWP:0xee
clk_drv:0x00,q_drv:0x00,d_drv:0x00,cs0_drv:0x00,hd_drv:0x00,wp_drv:0x00
mode:DIO, clock div:1
load:0x3fff0030,len:1184
entry 0x400805e4
[    12][I][main.cpp:21] setup(): Booting sensor node v1.4.2
[   118][I][wifi.cpp:44] connect(): Connecting to Wi-Fi "contoso-iot"
\x1b[0;31mBrownout detector was triggered\x1b[0m

ets Jun  8 2016 00:22:57

rst:0xc (SW_CPU_RESET),boot:0x13 (SPI_FAST_FLASH_BOOT)
[    11][I][main.cpp:21] setup(): Booting sensor node v1.4.2
[  2034][I][wifi.cpp:58] connect(): Connected, IP 192.0.2.41
[  2101][I][sensor.cpp:30] read(): temperature=21.4 humidity=48.2
`
