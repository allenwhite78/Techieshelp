import { decisionScene } from '../decision'
import type { Edge, Node } from '../types'

/**
 * No. 108 (handoff part 2 §3.7, decision mode): the Oracle Fusion Cloud Applications security model. Function
 * security (abstract, job and duty roles holding privileges) and data security (data access for a role in a security
 * context such as a business unit, or HCM security profiles), both of which must allow a task. Simplified; names are
 * fictional. Source: https://docs.oracle.com/en/cloud/saas/applications-common/25d/facsa/
 */
const C = { x: 220, w: 320, h: 54 }
const Y = [90, 180, 270, 360]
const CHECKS: [string, string][] = [
  ['role', 'Does the user have a job or abstract role?'],
  ['priv', 'Does that role inherit the privilege for this task?'],
  ['data', 'Does the user have data access for this context?'],
  ['policy', 'Do data security policies cover these records?'],
]
const nodes: Node[] = [
  { id: 'req', kind: 'flow:start', label: 'Task: create a supplier invoice for business unit UK', x: 190, y: 8, w: 380, h: 54 },
  ...CHECKS.map(([id, label], i): Node => ({ id, kind: 'flow:check', label, x: C.x, y: Y[i]!, w: C.w, h: C.h })),
  { id: 'no-role', kind: 'flow:deny', label: 'No access at all', x: 590, y: Y[0]! + 7, w: 160, h: 40 },
  { id: 'no-priv', kind: 'flow:deny', label: 'Task not on the menu', x: 590, y: Y[1]! + 7, w: 160, h: 40 },
  { id: 'no-data', kind: 'flow:deny', label: 'UK not in the list', x: 590, y: Y[2]! + 7, w: 160, h: 40 },
  { id: 'no-pol', kind: 'flow:deny', label: 'Records not visible', x: 590, y: Y[3]! + 7, w: 160, h: 40 },
  { id: 'ok', kind: 'flow:allow', label: 'Allowed', x: 320, y: 450, w: 120, h: 44 },
]
const down = (from: string, to: string, text = 'Yes'): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text })
const no = (from: string, to: string): Edge => ({ id: `${from}-${to}`, from, to, kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'No' })
const edges: Edge[] = [
  down('req', 'role', ''), down('role', 'priv'), down('priv', 'data'), down('data', 'policy'), down('policy', 'ok'),
  no('role', 'no-role'), no('priv', 'no-priv'), no('data', 'no-data'), no('policy', 'no-pol'),
]

const ROLES = `Accounts Payable Specialist            (job role)
├─ Payables Invoice Processing          (duty role)
│   ├─ Create Payables Invoice          (privilege)
│   └─ Validate Payables Invoice        (privilege)
├─ Payables Inquiry                     (duty role)
└─ inherits: Employee                   (abstract role)

Data access for users
  User      : priya.shah
  Role      : Accounts Payable Specialist
  Context   : Business unit = UK Operations`

const P = (...ids: string[]) => ids
const path = ['req', 'req-role', 'role', 'role-priv', 'priv', 'priv-data', 'data', 'data-policy', 'policy']
const start = (what: string) => ({ id: 'request', title: 'The task', caption: what, path: P('req') })

export const fusionSecurityModel = decisionScene({
  slug: 'fusion-security-model',
  title: 'Oracle Fusion security model',
  summary: 'How Oracle Fusion decides whether someone can do a task: abstract, job and duty roles that grant privileges, data access for a business unit or ledger, and data security policies, with three preset scenarios.',
  category: 'enterprise-apps',
  canvas: { w: 760, h: 510 },
  nodes,
  edges,
  documents: [{ id: 'roles', title: 'Role hierarchy and data access (illustrative)', lang: 'text', code: ROLES }],
  scenarios: [
    {
      id: 'allowed', title: 'Allowed: role and data', outcome: 'allow',
      steps: [
        start('Priya, in accounts payable, wants to enter a supplier invoice for the UK Operations business unit.'),
        { id: 'roles', title: 'Roles grant functions', caption: 'Fusion uses role-based access control. Priya has the Accounts Payable Specialist job role, which inherits duty roles, which hold privileges. Abstract roles like Employee cover what everyone does.', path: P('req', 'req-role', 'role', 'role-priv', 'priv'), code: { doc: 'roles', find: ['(job role)', '(privilege)'] } },
        { id: 'data', title: 'Data access sets the scope', caption: 'Function security says what she can do; data security says on which data. Her role is given data access for the business unit UK Operations, so UK appears in her list.', path: [...path.slice(0, 7)], code: { doc: 'roles', find: 'Context' } },
        { id: 'result', title: 'Allowed', caption: 'The role has the privilege, the data access covers UK Operations, and the data security policies let that role see those invoices. She can create the invoice.', path: [...path, 'policy-ok'], outcome: 'ok' },
      ],
    },
    {
      id: 'no-priv', title: 'Missing privilege', outcome: 'deny',
      steps: [
        start('Sam, a buyer in procurement, tries to enter the same supplier invoice.'),
        { id: 'role', title: 'He has a role, but a different one', caption: 'Sam’s Buyer job role covers purchase orders, not payables. None of its duty roles holds the Create Payables Invoice privilege.', path: P('req', 'req-role', 'role', 'role-priv', 'priv') },
        { id: 'result', title: 'The task isn’t offered', caption: 'Without the privilege, the task doesn’t appear in his navigator at all. Giving him Accounts Payable Specialist would also break segregation of duties between buying and paying.', path: P('req', 'req-role', 'role', 'role-priv', 'priv', 'priv-no-priv'), outcome: 'no-priv' },
      ],
    },
    {
      id: 'no-data', title: 'Wrong business unit', outcome: 'deny',
      steps: [
        start('Priya now needs to enter an invoice for the Ireland business unit.'),
        { id: 'priv', title: 'She has the privilege', caption: 'Her job role still grants Create Payables Invoice, so the task is on her menu.', path: P('req', 'req-role', 'role', 'role-priv', 'priv', 'priv-data', 'data') },
        { id: 'result', title: 'But not for Ireland', caption: 'Her data access only covers UK Operations, so Ireland doesn’t appear in the business unit list. An administrator would add Ireland to her data access for that role, not give her a new role.', path: P('req', 'req-role', 'role', 'role-priv', 'priv', 'priv-data', 'data', 'data-no-data'), outcome: 'no-data' },
      ],
    },
  ],
  source: { title: 'Oracle Fusion Cloud Applications: Securing Applications', url: 'https://docs.oracle.com/en/cloud/saas/applications-common/25d/facsa/' },
  transcript: 'The Oracle Fusion Cloud Applications security model as documented by Oracle: role-based access control with abstract, job and duty roles and privileges (function security), data security through data access for users by security context such as business unit or ledger, HCM security profiles, and data security policies. Simplified to one task; names are fictional.',
  related: { tools: ['raci-matrix-builder', 'jml-access-checklist'], walkthroughs: ['fusion-sso-entra', 'fusion-procure-to-pay', 'oci-iam-policy-evaluation'] },
})
