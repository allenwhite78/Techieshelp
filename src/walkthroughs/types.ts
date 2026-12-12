/**
 * Animated walkthroughs: the scene format. A scene is plain, typed data (one file per walkthrough in
 * ./scenes); the engine validates it, works out the state at any step, and draws it as SVG.
 */

export type Accent = 'cyan' | 'violet' | 'lime' | 'amber' | 'rose' | 'blue'
export type WalkthroughCategory = 'identity-security' | 'networking' | 'email' | 'cloud-infrastructure' | 'archimate' | 'data-integration' | 'ai' | 'itsm-sre' | 'developer' | 'enterprise-apps' | 'windows' | 'linux' | 'mcp'
export type Notation = 'archimate' | 'c4' | 'network' | 'sequence' | 'togaf' | 'decision' | 'aws' | 'azure'

/** `archimate:<element key from Archi.model>` · `net:<icon>` · `c4:<shape>` · `seq:lifeline` · `togaf:<ADM phase id>` · `aws:<icon key>` / `azure:<icon key>` (icons/manifest.ts). */
export type NodeKind = `archimate:${string}` | `net:${NetIcon}` | `c4:${'person' | 'system' | 'external' | 'container' | 'database' | 'component'}` | 'seq:lifeline' | `flow:${'start' | 'check' | 'allow' | 'deny'}` | `togaf:${'preliminary' | 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'requirements'}` | `${VendorId}:${string}`
export type NetIcon = 'client' | 'server' | 'router' | 'firewall' | 'switch' | 'load-balancer' | 'cloud' | 'database' | 'dns' | 'certificate' | 'user'

export type Node = {
  id: string
  kind: NodeKind
  label: string
  /** Second line, e.g. a host name or a C4 technology. */
  sublabel?: string
  x: number
  y: number
  w?: number
  h?: number
  /** Draw as a container: title at the top, children placed inside it. */
  container?: boolean
  /** Hidden until a `show` action. */
  hidden?: boolean
  /** Drawing order: lower first. Containers default to 0, everything else to 1. */
  layer?: number
}

export type EdgeKind = `archimate:${string}` | 'net:link' | 'net:flow' | 'c4:rel' | 'seq:message' | 'seq:reply'
export type Side = 'left' | 'right' | 'top' | 'bottom'
export type Edge = {
  id: string
  from: string
  to: string
  kind: EdgeKind
  /** 'ortho' (default) bends at right angles; 'straight' is a direct line; points are extra bends in between. */
  route?: 'ortho' | 'straight' | [number, number][]
  fromSide?: Side
  toSide?: Side
  /** Shifts the ends along their side, to separate a request from its reply: one number for both ends, or [from, to]. */
  offset?: number | [number, number]
  /** Sequence messages: the y position of the message. */
  y?: number
  /** Drawn from the start (default) or only after a `draw` or `show` action. */
  hidden?: boolean
  /** A label that always travels with the line (sequence messages, protocol names). */
  text?: string
}

/** The clouds with official icon sets we may use (terms in public/icons/<vendor>/README.md). */
export type VendorId = 'aws' | 'azure'
/** One official icon, inlined server-side by `withIcons()` so the browser only gets the icons a scene uses. */
export type VendorIcon = { name: string; light: { viewBox: string; body: string }; dark?: { viewBox: string; body: string } }

export type Group = {
  id: string
  /** `aws:grp-<key>` / `aws:az` and `azure:<icon key>` draw the vendor's group boundary with its icon. */
  kind: 'archimate:grouping' | 'zone' | 'trust-boundary' | `${VendorId}:${string}`
  label: string
  x: number
  y: number
  w: number
  h: number
  hidden?: boolean
}

type At = { /** Start time within the step, in ms at 1× speed. Actions run in parallel unless they set this. */ at?: number }
export type Action = At & (
  | { do: 'show' | 'hide'; target: string | string[] }
  | { do: 'draw'; edge: string }
  | { do: 'packet'; edge: string; label?: string; colour?: Accent; reverse?: boolean; count?: number; /** Draw a padlock: encrypted, the receiver can't read it. */ locked?: boolean }
  | { do: 'highlight'; target: string | string[]; colour?: Accent; pulse?: boolean }
  | { do: 'dim'; except: string[] }
  | { do: 'badge'; target: string; text: string; tone?: 'ok' | 'warn' | 'fail'; /** Keep the badge on later steps. */ sticky?: boolean; /** Where it sits above the box: right (default) or left. */ place?: 'top-right' | 'top-left' }
  | { do: 'label'; edge: string; text: string; /** Position along the line, 0–1 (default 0.5). */ pos?: number }
  | { do: 'move' | 'morph'; target: string; to: Partial<Pick<Node, 'x' | 'y' | 'w' | 'h' | 'label' | 'sublabel'>> }
  | { do: 'camera'; focus: string[] | 'all'; zoom?: number }
)

export type Step = {
  id: string
  title: string
  /** Plain English, about 240 characters at most. Says what happens and why. */
  caption: string
  /** Optional captions at other depths (Diagram Studio handoff §7). `caption` is the Practitioner (default) depth. */
  depths?: { beginner?: string; expert?: string }
  actions: Action[]
  /** Total step length in ms at 1×. Defaults to the animation plus reading time. */
  duration?: number
}

export type Scene = {
  slug: string
  title: string
  summary: string
  category: WalkthroughCategory
  notation: Notation
  canvas: { w: number; h: number }
  nodes: Node[]
  edges: Edge[]
  groups?: Group[]
  steps: Step[]
  transcript?: string
  related: { tools?: string[]; cheatSheets?: string[]; articles?: string[]; walkthroughs?: string[] }
  /** Comparison mode (part 2 §2.1): set by `comparisonScene()`, which lays the panes out on this canvas. */
  comparison?: Comparison
  /** Decision mode (part 2 §2.2): set by `decisionScene()`. */
  decision?: Decision
  /** Official icons by `vendor:key`, attached by `withIcons()` on the server. Never written by hand. */
  icons?: Record<string, VendorIcon>
}

export type Decision = {
  /** The policy documents shown in the code panel. */
  documents: { id: string; title: string; lang: 'json' | 'text'; code: string }[]
  /** Preset scenarios; each is a run of steps starting at `first`. */
  scenarios: { id: string; title: string; outcome: 'allow' | 'deny'; result?: string; first: number; count: number }[]
  /** For each step id: which document to show and which lines decide it (1-based, inclusive). */
  code: Record<string, { doc: string; lines?: [number, number] }>
  /** The vendor's documentation of the evaluation logic. */
  source: { title: string; url: string }
}

export type CloudId = 'aws' | 'azure' | 'gcp' | 'oci'
export const CLOUD_LABELS: Record<CloudId, string> = { aws: 'AWS', azure: 'Azure', gcp: 'Google Cloud', oci: 'OCI' }

export type Comparison = {
  /** Each pane's rectangle on the shared canvas, in reading order. */
  panes: { id: CloudId; label: string; x: number; y: number; w: number; h: number }[]
  /** One short line per pane for each step id: "AWS: …". */
  lines: Record<string, Partial<Record<CloudId, string>>>
  /** Prefixed node ids with no equivalent in the other clouds (the "Differences" toggle). */
  differences: string[]
  /** 'archimate' by default; 'vendor' switches AWS and Azure panes to official icons once those are available. */
  iconStyle: 'archimate' | 'vendor'
}

export const CATEGORY_LABELS: Record<WalkthroughCategory, string> = {
  'identity-security': 'Identity and security',
  networking: 'Networking',
  email: 'Email',
  'cloud-infrastructure': 'Cloud and infrastructure',
  archimate: 'Architecture',
  'data-integration': 'Data and integration',
  ai: 'AI',
  'itsm-sre': 'ITSM and SRE',
  developer: 'Developer',
  'enterprise-apps': 'Enterprise applications (Oracle, SAP)',
  windows: 'Windows and endpoints',
  linux: 'Linux',
  mcp: 'MCP',
}

/** Caption depths (Diagram Studio handoff §7). Practitioner is the default and is always the step's `caption`. */
export type CaptionDepth = 'beginner' | 'practitioner' | 'expert'
export const DEPTH_LABELS: Record<CaptionDepth, string> = { beginner: 'Beginner', practitioner: 'Practitioner', expert: 'Expert' }
