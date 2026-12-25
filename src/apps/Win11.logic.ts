/** Windows 11 hardware readiness for one device or a fleet CSV, plus an Autopilot checklist. Pure functions. */

export type Device = { name: string; cpu: string; tpm: string; secureBoot: string; ramGB: number; diskGB: number; uefi?: string }
export type Verdict = 'ready' | 'not-ready' | 'check'
export type Result = { device: Device; verdict: Verdict; reasons: string[] }

/** CPU support from the model name, following Microsoft's supported processor lists (summarised, last checked Dec 2026). */
export function cpuSupport(cpu: string): { ok: boolean | null; why: string } {
  const c = cpu.replace(/\(R\)|\(TM\)|CPU|@.*$/gi, '').replace(/\s+/g, ' ').trim()
  if (!c) return { ok: null, why: 'No processor given' }
  if (/Core\s*\(?TM\)?\s*Ultra|Core Ultra/i.test(c)) return { ok: true, why: 'Intel Core Ultra' }
  if (/Snapdragon|Qualcomm|SQ[1-3]\b/i.test(c)) return /7c Gen 1|850\b/i.test(c) ? { ok: null, why: 'Early Snapdragon: check Microsoft’s Qualcomm list' } : { ok: true, why: 'Snapdragon (7c Gen 2, 8cx and later)' }
  if (/Apple M\d/i.test(c)) return { ok: null, why: 'Apple silicon: Windows 11 runs in Parallels, not natively' }
  let m = c.match(/Core\s*(?:i[3579])[- ](\d{4,5})[A-Z0-9]{0,3}/i) || c.match(/\bi[3579]-(\d{4,5})/i)
  if (m) {
    const n = m[1]
    // 5 digits (10400, 12700) or 4 digits starting with 1 (1135G7, 1235U) are 10th gen or later
    const gen = n.length === 5 ? Number(n.slice(0, 2)) : n[0] === '1' ? 10 + Number(n[1]) : Number(n[0])
    if (gen >= 8) return { ok: true, why: `Intel ${gen}th generation Core` }
    if (gen === 7 && /7820HQ|7640X|7740X|7800X|7820X|7900X|7920X|7940X|7960X|7980XE/i.test(c)) return { ok: true, why: 'One of the few supported 7th generation Intel CPUs' }
    return { ok: false, why: `Intel ${gen}th generation Core is older than 8th generation` }
  }
  if ((m = c.match(/Core\s*([3579])\s+(\d{3})[A-Z]{0,2}/i))) return { ok: true, why: 'Intel Core (Series 1 or later)' }
  // Microsoft's 25H2 list has the Intel Processor N90, N100 and N200 series.
  if (/Intel.*\bN(?:9[57]|1[05]0|2[05]0)\b/i.test(c)) return { ok: true, why: 'Intel Processor N-series' }
  if ((m = c.match(/Xeon.*?(?:W-|E-|Silver|Gold|Platinum|Bronze)/i))) return { ok: null, why: 'Xeon: check the model against Microsoft’s Intel list (Skylake-SP and later are mostly supported)' }
  if ((m = c.match(/(Pentium|Celeron)\s*(?:Gold|Silver)?\s*([A-Z]?)(\d{4,5})/i))) {
    const num = Number(m[3])
    if (/^N\d{3,4}$|N[45]\d{3}/i.test(`${m[2]}${m[3]}`) || (m[2] === 'N' && num >= 4000)) return { ok: num >= 4000 ? true : false, why: num >= 4000 ? 'Gemini Lake or later Pentium/Celeron' : 'Pentium/Celeron older than Gemini Lake' }
    return num >= 4000 && num < 10000 && num !== 4415 ? { ok: true, why: 'Pentium/Celeron from the 8th generation era' } : { ok: null, why: 'Pentium/Celeron: check the exact model on Microsoft’s list' }
  }
  if ((m = c.match(/Ryzen\s*(?:Threadripper\s*(?:PRO\s*)?)?(?:[3579]\s*)?(?:PRO\s*)?(\d)(\d)(\d{2})([A-Z]{0,2})/i))) {
    const series = Number(m[1])
    const suffix = m[4].toUpperCase()
    if (/Threadripper/i.test(c)) return series >= 2 ? { ok: true, why: 'Threadripper 2000 or later' } : { ok: false, why: 'First-generation Threadripper (Zen) isn’t supported' }
    if (series === 1) return { ok: false, why: 'Ryzen 1000 series (Zen) isn’t supported' }
    if (series === 2 && /G|GE|U|H/.test(suffix)) return { ok: false, why: 'Ryzen 2000 APUs (2200G, 2400G, 2500U, 2700U) are Zen, not Zen+' }
    if (series === 3 && /^3[0-2]\d{2}U$|3000G/i.test(`${m[1]}${m[2]}${m[3]}${suffix}`) && Number(m[2]) <= 2 && suffix === 'U') return { ok: null, why: 'Some Ryzen 3000 U-series chips are older cores: check the model' }
    return { ok: true, why: `Ryzen ${series}000 series or later` }
  }
  if (/Athlon\s*(?:Gold|Silver)\s*\d{4}/i.test(c) || /Athlon\s*3\d{3}/i.test(c)) return { ok: true, why: 'Athlon 3000 series or Gold/Silver' }
  if (/Athlon|A[46-9]-\d{4}|FX-|Phenom|Opteron/i.test(c)) return { ok: false, why: 'Older AMD processor' }
  if (/Core\s*2|Pentium\s*(D|4|Dual)|Atom/i.test(c)) return { ok: false, why: 'Processor is far too old' }
  return { ok: null, why: 'Not recognised: check it against Microsoft’s supported processor lists' }
}

const yes = (s: string | undefined) => /^(y|yes|true|1|on|enabled|2\.0|2)$/i.test(String(s ?? '').trim())
const no = (s: string | undefined) => /^(n|no|false|0|off|disabled|1\.2|none)$/i.test(String(s ?? '').trim())

export function checkDevice(d: Device): Result {
  const reasons: string[] = []
  let verdict: Verdict = 'ready'
  const fail = (m: string) => { verdict = 'not-ready'; reasons.push(m) }
  const maybe = (m: string) => { if (verdict !== 'not-ready') verdict = 'check'; reasons.push(m) }
  const cpu = cpuSupport(d.cpu)
  if (cpu.ok === false) fail(`CPU: ${cpu.why}`)
  else if (cpu.ok === null) maybe(`CPU: ${cpu.why}`)
  const tpm = String(d.tpm).trim()
  if (/^2(\.0)?$|^yes$|^true$/i.test(tpm)) { /* ok */ } else if (/^1\.2$/.test(tpm) || no(tpm)) fail(`TPM: ${/1\.2/.test(tpm) ? 'TPM 1.2 only (2.0 required)' : 'no TPM (2.0 required; enable fTPM/PTT in the firmware if present)'}`)
  else maybe('TPM: version unknown (run tpm.msc or Get-Tpm)')
  if (yes(d.secureBoot)) { /* ok */ } else if (no(d.secureBoot)) maybe('Secure Boot: off. The device must support it; turn it on in UEFI settings (needs GPT disk and UEFI mode)')
  else maybe('Secure Boot: unknown (run Confirm-SecureBootUEFI)')
  if (d.uefi !== undefined && no(d.uefi)) maybe('Firmware: legacy BIOS mode. Convert the disk with mbr2gpt and switch to UEFI')
  if (d.ramGB > 0 && d.ramGB < 4) fail(`RAM: ${d.ramGB} GB (4 GB minimum)`)
  else if (d.ramGB > 0 && d.ramGB < 8) reasons.push(`RAM: ${d.ramGB} GB meets the minimum, but 8 GB or more is recommended`)
  if (d.diskGB > 0 && d.diskGB < 64) fail(`Storage: ${d.diskGB} GB (64 GB minimum)`)
  return { device: d, verdict, reasons }
}

const HEADERS: Record<string, keyof Device> = { name: 'name', computer: 'name', computername: 'name', device: 'name', devicename: 'name', hostname: 'name', cpu: 'cpu', processor: 'cpu', processorname: 'cpu', tpm: 'tpm', tpmversion: 'tpm', securebootenabled: 'secureBoot', secureboot: 'secureBoot', ram: 'ramGB', ramgb: 'ramGB', memory: 'ramGB', memorygb: 'ramGB', disk: 'diskGB', diskgb: 'diskGB', storage: 'diskGB', storagegb: 'diskGB', uefi: 'uefi', biosmode: 'uefi' }

function splitCsv(line: string): string[] {
  const out: string[] = []
  let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false; else cur += ch }
    else if (ch === '"') q = true
    else if (ch === ',') { out.push(cur); cur = '' }
    else cur += ch
  }
  out.push(cur)
  return out.map((x) => x.trim())
}

export function parseFleet(csv: string, max = 20000): { devices: Device[]; error?: string } {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim()).slice(0, max + 1)
  if (lines.length < 2) return { devices: [], error: 'Paste a header row and at least one device' }
  const head = splitCsv(lines[0]).map((h) => HEADERS[h.toLowerCase().replace(/[^a-z]/g, '')])
  if (!head.includes('cpu')) return { devices: [], error: 'The header needs a CPU (or Processor) column' }
  const devices = lines.slice(1).map((l) => {
    const cells = splitCsv(l)
    const d: Device = { name: '', cpu: '', tpm: '', secureBoot: '', ramGB: 0, diskGB: 0 }
    head.forEach((k, i) => {
      if (!k) return
      const v = cells[i] ?? ''
      if (k === 'ramGB' || k === 'diskGB') d[k] = Number(v.replace(/[^\d.]/g, '')) || 0
      else (d as Record<string, unknown>)[k] = v
    })
    return d
  })
  return { devices }
}

export const FLEET_SAMPLE = `Name,Processor,TPM,SecureBoot,RAMGB,DiskGB
PC-RECEPTION,Intel Core i5-7500,2.0,Yes,8,256
PC-FINANCE-01,Intel Core i7-8650U,2.0,Yes,16,512
PC-FINANCE-02,Intel Core i5-1135G7,2.0,No,16,256
LT-SALES-07,AMD Ryzen 5 2500U,2.0,Yes,8,256
LT-SALES-08,AMD Ryzen 7 PRO 5850U,2.0,Yes,16,512
PC-WAREHOUSE,Intel Celeron J1900,None,No,4,32
LT-CEO,Intel Core Ultra 7 155H,2.0,Yes,32,1024`

export const POWERSHELL = `# Run on a device (PowerShell as administrator) to collect what this checker needs
$cpu  = (Get-CimInstance Win32_Processor).Name
$tpm  = (Get-CimInstance -Namespace root/cimv2/security/microsofttpm -ClassName Win32_Tpm).SpecVersion -split ',' | Select-Object -First 1
$sb   = try { Confirm-SecureBootUEFI } catch { $false }
$ram  = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
$disk = [math]::Round((Get-Disk | Where-Object IsBoot).Size / 1GB)
"$env:COMPUTERNAME,$cpu,$tpm,$sb,$ram,$disk"
# Across a fleet, use Intune's Work from anywhere / Windows 11 readiness report instead.`

export const AUTOPILOT: { group: string; items: string[] }[] = [
  { group: 'Licensing and tenant', items: ['Users have Microsoft Entra ID P1 and Intune licences (or Microsoft 365 Business Premium / E3 / E5)', 'Automatic MDM enrolment is on for the right users (Entra ID → Mobility → Microsoft Intune)', 'Company branding is set (Autopilot shows it at sign-in)', 'Users are allowed to join devices to Entra ID, or a device enrolment account is set'] },
  { group: 'Devices', items: ['Hardware hashes uploaded, or devices registered by the OEM or reseller', 'Devices assigned to a group targeted by a deployment profile', 'TPM 2.0 with attestation for self-deploying and pre-provisioning modes', 'Firmware and drivers current; Windows 11 supported hardware'] },
  { group: 'Profiles and policies', items: ['Deployment profile: user-driven, self-deploying or pre-provisioned; Entra joined (or hybrid with Intune Connector)', 'Enrolment Status Page set to block until required apps and policies install', 'Required apps limited to essentials so setup stays under the ESP timeout', 'Compliance policy, Windows Hello for Business, BitLocker and update rings assigned to devices'] },
  { group: 'Network', items: ['Devices can reach Autopilot, Intune, Entra ID and Windows Update endpoints (no SSL inspection on them)', 'Proxy or firewall allows time sync and the TPM attestation endpoints', 'A pilot device has completed a full Autopilot reset and redeploy'] },
]
