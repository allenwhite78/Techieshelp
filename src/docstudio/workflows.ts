/**
 * Workflows (handoff §1): a guided sequence of modules. Each step opens a module (and, for the PDF workbench, one
 * tool); the file made by one step is the file the next step opens. Ready-made ones cover what's built so far;
 * the reader can save their own sequence in the project (no content, just the steps).
 */
import type { ModuleId } from './types'

export type PdfTool = 'organise' | 'merge' | 'numbers' | 'watermark' | 'compress' | 'properties'
export type StepId = 'redact' | 'clean' | 'bundle' | 'compare' | 'sign' | 'images' | 'sheet' | 'merge' | `pdf:${PdfTool}`
export type WorkflowStep = { step: StepId; policy?: string }
export type Workflow = { id: string; name: string; summary: string; steps: WorkflowStep[]; builtIn?: boolean }

/** Every step a workflow can use, with the words the step bar shows. */
export const STEPS: Record<StepId, { module: ModuleId; tool?: PdfTool; name: string; hint: string }> = {
  redact: { module: 'redact', name: 'Redact', hint: 'Review the matches, then Apply and check. Add the result to your files, then go to the next step.' },
  clean: { module: 'clean', name: 'Clean before sharing', hint: 'Tick what to remove, then Clean and check. Add the result to your files, then go to the next step.' },
  compare: { module: 'compare', name: 'Compare versions', hint: 'Choose the original and the revised version, compare them, then download the redline as Word with tracked changes, a marked-up PDF or a report.' },
  sign: { module: 'sign', name: 'Fill, annotate and sign', hint: 'Fill in the form, add any notes and your signature, make the PDF, then add it to your files.' },
  images: { module: 'images', name: 'Images and screenshots', hint: 'Annotate the screenshot or make a guide, then add the result to your files.' },
  sheet: { module: 'sheet', name: 'Spreadsheet workbench', hint: 'Add your steps or run a saved recipe, then add the result to your files.' },
  merge: { module: 'merge', name: 'Mail merge', hint: 'Choose what to make, check a few rows, then download the result. A single document or sheet of labels can go into your files.' },
  bundle: { module: 'bundle', name: 'Bundle', hint: 'The files this workflow made are already in the bundle. Add a cover and numbers, then build it.' },
  'pdf:organise': { module: 'pdf', tool: 'organise', name: 'Organise pages', hint: 'Reorder, turn or delete pages, then save a new PDF and add it to your files.' },
  'pdf:merge': { module: 'pdf', tool: 'merge', name: 'Merge', hint: 'Tick and order the files to merge, merge them, then add the result to your files.' },
  'pdf:numbers': { module: 'pdf', tool: 'numbers', name: 'Page numbers', hint: 'Choose the numbers and any header or footer, add them, then add the result to your files.' },
  'pdf:watermark': { module: 'pdf', tool: 'watermark', name: 'Watermark', hint: 'Add “Confidential” or your own text, then add the result to your files.' },
  'pdf:compress': { module: 'pdf', tool: 'compress', name: 'Compress', hint: 'Try lossless first; re-render only if it needs to be much smaller.' },
  'pdf:properties': { module: 'pdf', tool: 'properties', name: 'Properties', hint: 'Set or clear the title and author, then add the result to your files.' },
}
export const STEP_IDS = Object.keys(STEPS) as StepId[]

/** Ready-made workflows (handoff §1), only for modules that exist. */
export const BUILT_IN_WORKFLOWS: Workflow[] = [
  {
    id: 'dsar', name: 'DSAR or FOI pack', builtIn: true,
    summary: 'Redact with the DSAR policy, clean the hidden data out, then build a bundle with an index, page numbers and an evidence manifest.',
    steps: [{ step: 'redact', policy: 'DSAR standard' }, { step: 'clean' }, { step: 'bundle' }],
  },
  {
    id: 'vendor', name: 'Share logs or screenshots with a vendor', builtIn: true,
    summary: 'Redact with the IT and secrets rules (IP addresses, hostnames, keys and tokens), then clean the hidden data out.',
    steps: [{ step: 'redact', policy: 'Logs or screenshots for a vendor' }, { step: 'clean' }],
  },
  {
    id: 'board', name: 'Board or committee pack', builtIn: true,
    summary: 'Merge the papers into one PDF, add page numbers, mark it confidential, then make it small enough to email.',
    steps: [{ step: 'pdf:merge' }, { step: 'pdf:numbers' }, { step: 'pdf:watermark' }, { step: 'pdf:compress' }],
  },
  {
    id: 'contract', name: 'Contract review', builtIn: true,
    summary: 'Compare two versions of a contract, check the changed numbers and dates, then export a redline: Word with tracked changes, a marked-up PDF or a report.',
    steps: [{ step: 'compare' }],
  },
  {
    id: 'form', name: 'Fill in, sign and send a form', builtIn: true,
    summary: 'Fill in a PDF form, add a picture of your signature and the date, then take out hidden data before you send it.',
    steps: [{ step: 'sign' }, { step: 'clean' }],
  },
  {
    id: 'howto', name: 'How-to guide from screenshots', builtIn: true,
    summary: 'Number the steps on your screenshots, add a caption to each and make a PDF guide, then add page numbers. For Word, download it from the first step.',
    steps: [{ step: 'images' }, { step: 'pdf:numbers' }],
  },
  {
    id: 'spreadsheet', name: 'Tidy a spreadsheet and share it safely', builtIn: true,
    summary: 'Tidy a CSV or Excel sheet, or run last month’s recipe, then redact it with the rules and your own list of names, and check nothing is left.',
    steps: [{ step: 'sheet' }, { step: 'redact' }],
  },
  {
    id: 'letters', name: 'Letters, labels or email drafts from a list', builtIn: true,
    summary: 'Tidy the list first (duplicates, postcodes, date formats), then merge it into letters, certificates, labels or email drafts.',
    steps: [{ step: 'sheet' }, { step: 'merge' }],
  },
]

/** Which modules a file type can go through, so the studio can warn before a step that can't take it. */
const STEP_TYPES: Record<ModuleId, string[]> = {
  redact: ['pdf', 'docx', 'xlsx', 'csv', 'png', 'jpeg', 'webp', 'text', 'eml', 'json', 'markdown'],
  clean: ['pdf', 'docx', 'xlsx', 'pptx', 'png', 'jpeg', 'webp'],
  pdf: ['pdf', 'png', 'jpeg', 'webp'],
  bundle: ['pdf', 'png', 'jpeg', 'webp', 'docx'],
  compare: ['docx', 'pdf', 'text', 'markdown'],
  sign: ['pdf'],
  images: ['png', 'jpeg', 'webp'],
  sheet: ['csv', 'xlsx'],
  merge: ['docx', 'csv', 'xlsx'],
}
export const stepTakes = (s: StepId, type: string) => STEP_TYPES[STEPS[s].module].includes(type)

/** The first step of a workflow that can't open this kind of file (or null if it can go all the way). */
export function blockedStep(w: Workflow, type: string): { index: number; name: string } | null {
  // Image steps turn pictures into PDFs, and Redact turns a picture into a PNG, so only the first step decides
  // for pictures; for everything else, each step keeps the type.
  const i = w.steps.findIndex((s, k) => (k === 0 || !['png', 'jpeg', 'webp'].includes(type)) && !stepTakes(s.step, type))
  return i < 0 ? null : { index: i, name: STEPS[w.steps[i].step].name }
}

/** A saved workflow from a project, checked: unknown steps dropped, names trimmed; null if nothing usable is left. */
export function toWorkflow(v: unknown): Workflow | null {
  if (!v || typeof v !== 'object') return null
  const o = v as Record<string, unknown>
  const name = typeof o.name === 'string' ? o.name.trim().slice(0, 80) : ''
  const steps = Array.isArray(o.steps) ? o.steps.flatMap((s) => {
    const step = (s as Record<string, unknown>)?.step
    const policy = (s as Record<string, unknown>)?.policy
    return typeof step === 'string' && step in STEPS ? [{ step: step as StepId, ...(typeof policy === 'string' && policy ? { policy: policy.slice(0, 80) } : {}) }] : []
  }).slice(0, 12) : []
  if (!name || !steps.length) return null
  return { id: typeof o.id === 'string' && o.id ? o.id.slice(0, 40) : `own-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name, summary: steps.map((s) => STEPS[s.step].name).join(' → '), steps }
}

/** "Redact → Clean before sharing → Bundle". */
export const describeSteps = (w: Workflow) => w.steps.map((s) => STEPS[s.step].name).join(' → ')
