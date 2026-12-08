import type { Sheet } from './types'
import { sheet as subnetting } from './sheets/subnetting-cidr'
import { sheet as ports } from './sheets/common-ports'
import { sheet as dns } from './sheets/dns-record-types'
import { sheet as osi } from './sheets/osi-tcp-ip-models'
import { sheet as http } from './sheets/http-status-codes'
import { sheet as tls } from './sheets/tls-versions-cipher-suites'
import { sheet as email } from './sheets/spf-dkim-dmarc'
import { sheet as kerberos } from './sheets/kerberos-ntlm'
import { sheet as builds } from './sheets/windows-build-numbers'
import { sheet as archimate } from './sheets/archimate-notation'
import { sheet as c4 } from './sheets/c4-model'
import { sheet as togaf } from './sheets/togaf-adm'

export { CHEATSHEETS } from './catalogue'
export { AREA_LABELS, type Sheet, type SheetArea } from './types'

/** Built sheets, by slug. */
export const SHEETS: Record<string, Sheet> = Object.fromEntries([subnetting, ports, dns, osi, http, tls, email, kerberos, builds, archimate, c4, togaf].map((s) => [s.slug, s]))

export const getSheet = (slug: string): Sheet | null => SHEETS[slug] ?? null
