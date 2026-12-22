/**
 * Setup guides: the data shapes the engine works with. These mirror the `guides` collection's fields
 * (src/collections/Guides.ts), so a Payload document can be passed straight in. Everything in
 * src/guides that isn't a component is pure and tested.
 */

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'
export const DIFFICULTY_LABELS: Record<Difficulty, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }

/** Guide types (setup guides part 2 §2.8). Each sets the outline and adds required sections. */
export type GuideType = 'baseline' | 'deploy' | 'integrate' | 'migrate' | 'operate'
export const GUIDE_TYPE_LABELS: Record<GuideType, string> = {
  baseline: 'Baseline / hardening',
  deploy: 'Deploy / build',
  integrate: 'Integrate (A ↔ B)',
  migrate: 'Migrate / switch',
  operate: 'Operate',
}

export const GUIDE_CATEGORIES = {
  identity: 'Identity and access',
  'microsoft-365': 'Microsoft 365',
  windows: 'Windows and endpoints',
  endpoint: 'Endpoint management',
  'windows-server': 'Windows Server and on-premises',
  azure: 'Azure',
  aws: 'AWS',
  'google-cloud': 'Google Cloud',
  oci: 'OCI',
  cloudflare: 'Cloudflare',
  'firewalls-vpn': 'Firewalls, routers and VPN',
  sso: 'Single sign-on',
  'endpoint-security': 'Endpoint security',
  backup: 'Backup',
  email: 'Email',
  linux: 'Linux',
  'linux-devops': 'Linux and DevOps',
  monitoring: 'Monitoring',
  virtualisation: 'Virtualisation',
  'self-hosting': 'Self-hosting and AI',
  mcp: 'MCP',
  'enterprise-apps': 'Enterprise applications',
} as const
export type GuideCategory = keyof typeof GUIDE_CATEGORIES

/**
 * How a code field is quoted when the reader's values are filled in. `bash` covers az, aws, gcloud and
 * oci command lines; `text` inserts values as typed (configs, plain lists).
 */
export type Shell = 'bash' | 'powershell' | 'bicep' | 'terraform' | 'text'
export const SHELL_LANG: Record<Shell, string> = { bash: 'bash', powershell: 'powershell', bicep: 'bicep', terraform: 'hcl', text: 'text' }

/** Which CLI a bash snippet uses: drives the freshness `--help` check. */
export type CliTool = 'az' | 'aws' | 'gcloud' | 'oci' | 'other'

export type Source = { title: string; url: string }

export type Variable = {
  key: string
  label: string
  default: string
  /** A regular expression the value must match (without slashes), e.g. `^[a-z0-9-]{1,64}$`. */
  pattern?: string | null
  help?: string | null
}

export type GuideStep = {
  /** Stable identity for freshness tasks and progress. Never changes once published, even if steps are reordered. */
  key: string
  title: string
  /** Node ids in the guide's scene to highlight while this step is open. */
  diagramFocus?: string[] | null
  portal?: {
    breadcrumb?: { item: string }[] | null
    settings?: { setting: string; value: string; note?: string | null }[] | null
  } | null
  cli?: { tool?: CliTool | null; code?: string | null } | null
  powershell?: string | null
  bicep?: string | null
  terraform?: string | null
  why: string
  watchOut?: string | null
  verify: { shell?: Shell | null; code?: string | null; expected: string }
  rollback: string
  /** At least one official source, unless `local` is set. */
  sources?: Source[] | null
  /** A purely local step (open a terminal, sign in) that needs no source. */
  local?: boolean | null
}

export type FreshnessState = 'fresh' | 'due' | 'needsReview' | 'broken'
export type Severity = 'low' | 'medium' | 'high'
export type Signal = 'reviewDue' | 'sourceChanged' | 'brokenLink' | 'cliMissing' | 'cliDeprecated' | 'iacInvalid' | 'newMajorVersion' | 'readerReport'

export type FreshnessSignal = { stepKey?: string | null; signal: Signal; severity: Severity; detail: string; sourceUrl?: string | null; changedOn?: string | null; at: string; /** The URL as the guide cites it (tasks only, not stored on the guide). */ pageUrl?: string }
export type Fingerprint = { url: string; /** 'text' since 22 Dec 2026; the others are from the older check and are replaced on the next run. */ kind: 'text' | 'msDate' | 'lastUpdated' | 'etag' | 'lastModified' | 'hash'; value: string; recordedAt: string }

export type Freshness = {
  state?: FreshnessState | null
  lastCheckedAt?: string | null
  signals?: FreshnessSignal[] | null
  fingerprints?: Fingerprint[] | null
}

export type GuideStatus = 'planned' | 'draft' | 'published'

/** A guide as the engine sees it. Internal review fields are listed so `toPublicGuide` can drop them. */
export type GuideData = {
  slug: string
  title: string
  summary: string
  outcome: string
  inShort?: string | null
  keyPoints?: { point: string }[] | null
  guideType: GuideType
  category: GuideCategory
  vendors?: unknown[] | null
  product?: string | null
  difficulty: Difficulty
  timeMinutes: number
  costNote: string
  /** Rough monthly cost while running in GBP, for HowTo estimatedCost. 0 means free. */
  costGbp?: number | null
  freeToTry?: boolean | null
  worksWith?: string | null
  licences?: string | null
  roles?: { role: string }[] | null
  prerequisites?: { item: string }[] | null
  blastRadius?: string | null
  productionWarning?: string | null
  /** Lock-out-risk guides only (part 2 §2.3): what to confirm before starting, and how to undo a lock-out. */
  lockout?: { beforeYouStart?: string | null; undo?: string | null } | null
  sceneSlug?: string | null
  variables?: Variable[] | null
  steps: GuideStep[]
  finalChecks?: string | null
  teardown?: string | null
  /** Baseline guides: the "What good looks like" checklist. */
  goodLooksLike?: { item: string }[] | null
  nextSteps?: { label: string; href: string }[] | null
  faqs?: { question: string; answer: string }[] | null
  status: GuideStatus
  needsChalksReview?: boolean | null
  chalksApproved?: boolean | null
  // Internal only, never rendered publicly:
  lastReviewedAt?: string | null
  reviewedBy?: string | null
  reviewNotes?: string | null
  reviewIntervalDays?: number | null
  freshness?: Freshness | null
  createdAt?: string
  updatedAt?: string
  contentUpdatedAt?: string | null
  publishedAt?: string | null
}

export type VendorData = { name: string; slug: string; summary: string; website: string; products: string[]; trademarkNote?: string }
