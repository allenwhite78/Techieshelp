import { decisionScene } from '../decision'
import type { Edge, Node } from '../types'

/**
 * No. 193 (handoff part 2 §3.13, no. 184, decision mode): the SAP ABAP authorisation concept. A user holds PFCG
 * roles whose generated profiles carry authorisations: values for the fields of authorisation objects. Starting
 * a transaction checks S_TCODE; the application then checks objects such as F_BKPF_BUK (activity and company
 * code). Simplified; names are fictional. Source: SAP Learning, Maintaining User Authorizations with Roles and Profiles.
 */
const C = { x: 220, w: 330, h: 54 }
const Y = [90, 180, 270, 360]
const CHECKS: [string, string][] = [
  ['role', 'Does the user have a role assigned and valid today?'],
  ['tcode', 'S_TCODE: may the user start this transaction?'],
  ['actvt', 'F_BKPF_BUK: is the activity (ACTVT) allowed?'],
  ['bukrs', 'F_BKPF_BUK: is the company code (BUKRS) allowed?'],
]
const nodes: Node[] = [
  { id: 'req', kind: 'flow:start', label: 'Task: post a supplier invoice in FB60, company code 1000', x: 175, y: 8, w: 420, h: 54 },
  ...CHECKS.map(([id, label], i): Node => ({ id, kind: 'flow:check', label, x: C.x, y: Y[i]!, w: C.w, h: C.h })),
  { id: 'no-role', kind: 'flow:deny', label: 'No authorisation at all', x: 600, y: Y[0]! + 7, w: 170, h: 40 },
  { id: 'no-tcode', kind: 'flow:deny', label: 'No authorisation for FB60', x: 600, y: Y[1]! + 7, w: 170, h: 40 },
  { id: 'no-actvt', kind: 'flow:deny', label: 'Display only', x: 600, y: Y[2]! + 7, w: 170, h: 40 },
  { id: 'no-bukrs', kind: 'flow:deny', label: 'No authorisation for 2000', x: 600, y: Y[3]! + 7, w: 170, h: 40 },
  { id: 'ok', kind: 'flow:allow', label: 'Posted', x: 325, y: 450, w: 120, h: 44 },
]
const down = (from: string, to: string, text = 'Yes'): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text })
const no = (from: string, to: string): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'No' })
const edges: Edge[] = [
  down('req', 'role', ''), down('role', 'tcode'), down('tcode', 'actvt'), down('actvt', 'bukrs'), down('bukrs', 'ok'),
  no('role', 'no-role'), no('tcode', 'no-tcode'), no('actvt', 'no-actvt'), no('bukrs', 'no-bukrs'),
]

const ROLE = `User PSHAH (SU01)
  Role Z_FI_AP_CLERK_UK   valid 01.01.2027–31.12.9999

Role Z_FI_AP_CLERK_UK (PFCG)
  Menu: FB60, MIRO, FBL1N
  Generated profile T-CA27000412
    S_TCODE     TCD    = FB60, MIRO, FBL1N
    F_BKPF_BUK  ACTVT  = 01, 02, 03
                BUKRS  = 1000
    F_BKPF_KOA  ACTVT  = 01, 02, 03
                KOART  = K

Role Z_FI_DISPLAY (PFCG)
    F_BKPF_BUK  ACTVT  = 03
                BUKRS  = *`

const P = (...ids: string[]) => ids
const full = ['req', 'req-role', 'role', 'role-tcode', 'tcode', 'tcode-actvt', 'actvt', 'actvt-bukrs', 'bukrs']
const start = (what: string) => ({ id: 'request', title: 'The task', caption: what, path: P('req') })

export const sapAuthorisationConcept = decisionScene({
  slug: 'sap-authorisation-concept',
  title: 'The SAP authorisation concept',
  summary: 'How SAP decides whether you can post an invoice: roles from PFCG, the profiles they generate, the S_TCODE start check, and authorisation objects with fields such as activity and company code, with three preset scenarios.',
  category: 'enterprise-apps',
  canvas: { w: 780, h: 510 },
  nodes,
  edges,
  documents: [{ id: 'role', title: 'User, roles and authorisations (illustrative)', lang: 'text', code: ROLE }],
  scenarios: [
    {
      id: 'allowed', title: 'Allowed: post in 1000', outcome: 'allow', result: 'Posted',
      steps: [
        start('Priya in accounts payable wants to post a supplier invoice with FB60 in company code 1000, UK.'),
        { id: 'roles', title: 'Roles hold authorisations', caption: 'Security admins build roles in PFCG. A role’s menu lists transactions or Fiori apps, and the profile generator turns its authorisation data into a profile. Priya’s user has the AP clerk role.', path: P('req', 'req-role', 'role'), code: { doc: 'role', find: 'Role Z_FI_AP_CLERK_UK   valid' } },
        { id: 'tcode', title: 'The start check', caption: 'Starting FB60 triggers a check on S_TCODE, the transaction start object. FB60 is in her role’s values, so the transaction opens.', path: P('req', 'req-role', 'role', 'role-tcode', 'tcode'), code: { doc: 'role', find: 'S_TCODE' } },
        { id: 'object', title: 'The application checks objects', caption: 'When she posts, the program runs AUTHORITY-CHECK on F_BKPF_BUK with ACTVT 01 (create) and BUKRS 1000. An authorisation object groups fields that must all match at once.', path: [...full.slice(0, 7)], code: { doc: 'role', find: ['F_BKPF_BUK  ACTVT  = 01, 02, 03', 'BUKRS  = 1000'] } },
        { id: 'result', title: 'Posted', caption: 'Activity 01 and company code 1000 are both in the same authorisation, so the check returns 0 and the invoice posts.', path: [...full, 'bukrs-ok'], outcome: 'ok' },
      ],
    },
    {
      id: 'no-bukrs', title: 'Wrong company code', outcome: 'deny', result: 'No authorisation for company code 2000',
      steps: [
        start('Priya now tries to post an invoice for company code 2000, Ireland.'),
        { id: 'through', title: 'The start check passes', caption: 'She can open FB60 and has activity 01, so she gets as far as entering the invoice.', path: [...full.slice(0, 7)], code: { doc: 'role', find: 'S_TCODE' } },
        { id: 'result', title: 'Blocked on the field value', caption: 'Her F_BKPF_BUK authorisation only allows BUKRS 1000, so the check fails. SU53 shows the failed check, and the fix is a role for company code 2000, not wider wildcards.', path: [...full, 'bukrs-no-bukrs'], outcome: 'no-bukrs', code: { doc: 'role', find: 'BUKRS  = 1000' } },
      ],
    },
    {
      id: 'display', title: 'Display-only role', outcome: 'deny', result: 'Display only',
      steps: [
        start('An auditor with the display role opens FB60 to post a correction.'),
        { id: 'tcode', title: 'Transaction access is not enough', caption: 'Suppose the auditor’s user can start FB60. The auditor still has F_BKPF_BUK only with activity 03, display, though for every company code.', path: P('req', 'req-role', 'role', 'role-tcode', 'tcode', 'tcode-actvt', 'actvt'), code: { doc: 'role', find: ['Role Z_FI_DISPLAY', 'ACTVT  = 03'] } },
        { id: 'result', title: 'Create is refused', caption: 'Activity 01 is not in any authorisation the auditor holds, so posting fails. Fields within one authorisation are combined with AND, so a wildcard company code doesn’t help without the activity.', path: P('req', 'req-role', 'role', 'role-tcode', 'tcode', 'tcode-actvt', 'actvt', 'actvt-no-actvt'), outcome: 'no-actvt' },
      ],
    },
  ],
  source: { title: 'SAP Learning: Maintaining User Authorizations with Roles and Profiles', url: 'https://learning.sap.com/courses/technical-implementation-and-operation-i-of-sap-s-4hana-and-sap-business-suite/maintaining-user-authorizations-with-roles-and-profiles' },
  transcript: 'The AS ABAP authorisation concept as documented by SAP: users (SU01) assigned roles maintained in the profile generator (PFCG), generated profiles holding authorisations, authorisation objects with up to ten fields checked together, the S_TCODE transaction start check, AUTHORITY-CHECK in applications using objects such as F_BKPF_BUK (activity and company code), and SU53 for the last failed check. Simplified; SAP is a trademark of SAP SE and names are fictional.',
  related: { tools: ['jml-access-checklist', 'raci-matrix-builder', 'entra-role-finder'], articles: ['least-privilege-entra-admin-roles', 'joiners-movers-leavers-process'], walkthroughs: ['fusion-security-model', 'sap-transport-management', 'azure-rbac-evaluation'] },
})
