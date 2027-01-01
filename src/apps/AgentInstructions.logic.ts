/**
 * Instructions for AI coding agents, written once and output as CLAUDE.md, AGENTS.md,
 * GitHub Copilot instructions and a Cursor rule.
 */
export type Spec = {
  name: string; summary: string; stack: string
  install: string; dev: string; build: string; test: string; lint: string; typecheck: string; format: string
  structure: string // "path: purpose" per line
  conventions: string; dos: string; donts: string
  testing: string; review: string; git: string; security: string; docs: string
}
export const BLANK: Spec = { name: '', summary: '', stack: '', install: '', dev: '', build: '', test: '', lint: '', typecheck: '', format: '', structure: '', conventions: '', dos: '', donts: '', testing: '', review: '', git: '', security: '', docs: '' }

export const PRESETS: { key: string; label: string; spec: Spec }[] = [
  {
    key: 'next', label: 'Next.js + TypeScript', spec: {
      ...BLANK, name: 'contoso-portal', summary: 'Customer portal for Contoso Retail: order history, returns and account settings.', stack: 'Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS, PostgreSQL via Drizzle ORM, Vitest, Playwright',
      install: 'npm ci', dev: 'npm run dev', build: 'npm run build', test: 'npm test', lint: 'npm run lint', typecheck: 'npx tsc --noEmit', format: 'npx prettier --write .',
      structure: 'src/app: routes and pages (server components by default)\nsrc/components: shared UI components\nsrc/lib: data access and utilities\nsrc/db/schema.ts: database schema; change it, then run npm run db:generate\ne2e: Playwright tests',
      conventions: 'Server components by default; add "use client" only when needed\nFetch data in server components or route handlers, never in client components\nNamed exports, one component per file, PascalCase file names for components\nUse the design tokens in tailwind.config.ts; no hard-coded colours',
      dos: 'Run typecheck, lint and tests before saying a task is done\nKeep changes small and focused on the task\nAdd or update tests for every behaviour change\nAsk before adding a new dependency',
      donts: 'Don’t edit generated files in src/db/migrations by hand\nDon’t use any or @ts-ignore to silence errors\nDon’t commit .env files or print secrets\nDon’t change public API routes without updating the OpenAPI spec',
      testing: 'Unit tests next to the code as *.test.ts (Vitest)\nEnd-to-end tests in e2e/ (Playwright); run npm run e2e for user-facing changes',
      review: 'Accessible: labels on inputs, keyboard navigation works\nNo new console errors\nLoading and error states handled',
      git: 'Branch names: feature/<short-description> or fix/<short-description>\nConventional commits: feat:, fix:, chore:, docs:',
      security: 'Never log personal data (names, emails, addresses)\nValidate all input on the server with zod',
      docs: 'README.md: setup\ndocs/architecture.md: how the pieces fit together',
    },
  },
  {
    key: 'python', label: 'Python + FastAPI', spec: {
      ...BLANK, name: 'fabrikam-orders-api', summary: 'Orders API for Fabrikam: creates, updates and queries orders for the web shop and stores.', stack: 'Python 3.12, FastAPI, SQLAlchemy 2, Alembic, PostgreSQL, pytest, uv, Ruff, mypy',
      install: 'uv sync', dev: 'uv run fastapi dev app/main.py', build: '', test: 'uv run pytest', lint: 'uv run ruff check .', typecheck: 'uv run mypy app', format: 'uv run ruff format .',
      structure: 'app/main.py: application entry point\napp/routers: API routes, one module per resource\napp/models: SQLAlchemy models\napp/schemas: Pydantic request and response models\nalembic/versions: migrations (generate, don’t hand-write)\ntests: pytest tests mirroring app/',
      conventions: 'Type hints everywhere; mypy must pass\nPydantic models for every request and response\nAsync database access through the session dependency\nRaise HTTPException with a clear detail message',
      dos: 'Write a test for every endpoint change\nCreate an Alembic migration for every model change\nKeep functions short and named for what they do',
      donts: 'Don’t use print for logging; use the logger\nDon’t catch bare Exception\nDon’t commit secrets or real customer data in fixtures',
      testing: 'pytest with the test database from conftest.py; use factories, not raw inserts', review: 'OpenAPI docs still render at /docs\nNo N+1 queries in list endpoints',
      git: 'Short-lived branches; squash-merge pull requests', security: 'Every endpoint needs authentication unless explicitly public\nUse parameterised queries only', docs: '',
    },
  },
  {
    key: 'terraform', label: 'Terraform (infrastructure)', spec: {
      ...BLANK, name: 'contoso-platform', summary: 'Terraform for Contoso’s Azure landing zone and shared services.', stack: 'Terraform 1.9, AzureRM provider 4.x, GitHub Actions, tflint, checkov',
      install: 'terraform init', dev: '', build: '', test: 'terraform validate && tflint && checkov -d .', lint: 'tflint --recursive', typecheck: '', format: 'terraform fmt -recursive',
      structure: 'modules: reusable modules, each with variables.tf, outputs.tf and README.md\nenvironments/dev, environments/prod: root modules per environment\n.github/workflows: plan on pull request, apply on merge',
      conventions: 'Follow the naming standard: <type>-<workload>-<env>-<region>-<nnn>\nTag every resource with owner, cost-centre and environment\nPin provider and module versions',
      dos: 'Run terraform fmt and validate before finishing\nShow the plan output for any change you propose\nPrefer modules over copy-pasted resources',
      donts: 'Never run terraform apply\nNever change state with terraform state commands\nDon’t hard-code secrets, subscription IDs or IP ranges; use variables',
      testing: 'checkov must pass with no new high findings', review: 'Destroy or replace actions in the plan are called out explicitly', git: '', security: 'Least-privilege RBAC; no Owner role assignments', docs: '',
    },
  },
]

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)
const bullets = (s: string) => lines(s).map((x) => `- ${x}`).join('\n')

function body(s: Spec, h: string, at = false): string {
  const out: string[] = []
  if (s.summary || s.stack) out.push(`${h} Project`, '', s.summary, ...(s.stack ? ['', `**Stack:** ${s.stack}`] : []), '')
  const cmds: [string, string][] = ([['Install', s.install], ['Run locally', s.dev], ['Build', s.build], ['Test', s.test], ['Lint', s.lint], ['Type check', s.typecheck], ['Format', s.format]] as [string, string][]).filter(([, c]) => c.trim())
  if (cmds.length) out.push(`${h} Commands`, '', ...cmds.map(([k, c]) => `- ${k}: \`${c}\``), '')
  if (s.structure.trim()) out.push(`${h} Project structure`, '', ...lines(s.structure).map((l) => { const i = l.indexOf(':'); return i > 0 ? `- \`${l.slice(0, i).trim()}\`: ${l.slice(i + 1).trim()}` : `- ${l}` }), '')
  if (s.conventions.trim()) out.push(`${h} Code conventions`, '', bullets(s.conventions), '')
  if (s.dos.trim() || s.donts.trim()) {
    out.push(`${h} Rules`, '')
    if (s.dos.trim()) out.push(bullets(s.dos))
    if (s.donts.trim()) out.push(bullets(s.donts))
    out.push('')
  }
  if (s.testing.trim()) out.push(`${h} Testing`, '', bullets(s.testing), '')
  if (s.security.trim()) out.push(`${h} Security`, '', bullets(s.security), '')
  if (s.git.trim()) out.push(`${h} Git`, '', bullets(s.git), '')
  if (s.review.trim()) out.push(`${h} Before you finish`, '', bullets(s.review), '')
  if (s.docs.trim()) out.push(`${h} More context`, '', ...lines(s.docs).map((l) => { const i = l.indexOf(':'); return i > 0 ? (at ? `- @${l.slice(0, i).trim()}: ${l.slice(i + 1).trim()}` : `- \`${l.slice(0, i).trim()}\`: ${l.slice(i + 1).trim()}`) : `- ${l}` }), '')
  return out.join('\n').trim() + '\n'
}

export type Target = 'claude' | 'agents' | 'copilot' | 'cursor'
export const TARGETS: Record<Target, { label: string; path: string; note: string }> = {
  claude: { label: 'CLAUDE.md', path: 'CLAUDE.md', note: 'Read by Claude Code at the start of every session. Put it in the repository root; nested CLAUDE.md files apply to their folder. @path imports other files.' },
  agents: { label: 'AGENTS.md', path: 'AGENTS.md', note: 'The open format read by OpenAI Codex, Jules, Grok Build (formerly Cursor), Aider and others. Repository root; nested files apply to subfolders.' },
  copilot: { label: 'Copilot', path: '.github/copilot-instructions.md', note: 'Repository custom instructions for GitHub Copilot chat, code review and the coding agent.' },
  cursor: { label: 'Grok Build rule (formerly Cursor)', path: '.cursor/rules/project.mdc', note: 'A project rule that always applies, read by the Grok Build desktop app. Its terminal app doesn’t read .mdc files, so put rules for both in AGENTS.md. Split large rule sets into several .mdc files with globs.' },
}

export function render(s: Spec, t: Target): string {
  const name = s.name || 'this project'
  switch (t) {
    case 'claude': return `# ${name}\n\n${body(s, '##', true)}`
    case 'agents': return `# AGENTS.md\n\nGuidance for AI coding agents working on ${name}.\n\n${body(s, '##')}`
    case 'copilot': return `# Copilot instructions for ${name}\n\n${body(s, '##')}`
    case 'cursor': return `---\ndescription: Project conventions for ${name}\nglobs:\nalwaysApply: true\n---\n\n${body(s, '#')}`
  }
}

const VAGUE = /\b(clean|good|best practices?|properly|nice|high[- ]quality|well[- ]written|as needed|appropriately)\b/i
const SECRET = /(AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|sk-[A-Za-z0-9-_]{20,}|xox[baprs]-[A-Za-z0-9-]+|-----BEGIN [A-Z ]*PRIVATE KEY-----|password\s*[:=]\s*\S{6,})/i

export function checks(s: Spec): { level: 'warn' | 'info'; msg: string }[] {
  const out: { level: 'warn' | 'info'; msg: string }[] = []
  const all = Object.values(s).join('\n')
  if (SECRET.test(all)) out.push({ level: 'warn', msg: 'This looks like it contains a secret (key, token or password). Instruction files are committed and read by tools; remove it.' })
  if (!s.test.trim()) out.push({ level: 'warn', msg: 'No test command. Agents check their work far more reliably when they know how to run the tests.' })
  if (!s.lint.trim() && !s.typecheck.trim()) out.push({ level: 'info', msg: 'Add a lint or type-check command so the agent can verify changes.' })
  const vague = [...lines(s.dos), ...lines(s.donts), ...lines(s.conventions)].filter((l) => VAGUE.test(l))
  if (vague.length) out.push({ level: 'info', msg: `Vague rules work poorly: “${vague[0]}”. Say exactly what to do, e.g. “functions under 40 lines” rather than “clean code”.` })
  const n = render(s, 'claude').split('\n').length
  if (n > 200) out.push({ level: 'warn', msg: `${n} lines. Every line costs context in every session; keep the main file short and move detail into linked docs.` })
  if (!s.donts.trim()) out.push({ level: 'info', msg: 'Add a few “don’t” rules for the mistakes you see most: editing generated files, adding dependencies, touching production config.' })
  return out
}
