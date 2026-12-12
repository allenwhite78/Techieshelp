import type { Scene } from '../types'

/**
 * A typical CI/CD pipeline: commit, build, unit tests, static analysis and dependency scanning, versioned
 * artifact, deploy to staging, integration and end-to-end tests, approval or automated gate, progressive
 * production deploy, monitoring feedback. The four DORA metrics measure delivery performance.
 */
const R1 = 60, R2 = 330
const X = [30, 260, 490, 720, 950]
export const cicdPipelineStages: Scene = {
  slug: 'cicd-pipeline-stages',
  title: 'CI/CD pipeline stages',
  summary: 'The stages a change passes through on its way to production, what each one catches, and how fast feedback and small releases make delivery both quicker and safer.',
  category: 'developer',
  notation: 'c4',
  canvas: { w: 1200, h: 520 },
  nodes: [
    { id: 'commit', kind: 'c4:component', label: 'Commit + pull request', x: X[0], y: R1, w: 200, h: 110 },
    { id: 'build', kind: 'c4:container', label: 'Build', x: X[1], y: R1, w: 200, h: 110 },
    { id: 'unit', kind: 'c4:container', label: 'Unit tests', x: X[2], y: R1, w: 200, h: 110 },
    { id: 'scan', kind: 'c4:container', label: 'Static analysis + scans', x: X[3], y: R1, w: 200, h: 110 },
    { id: 'artifact', kind: 'c4:database', label: 'Versioned artifact', x: X[4], y: R1 - 10, w: 200, h: 130 },
    { id: 'staging', kind: 'c4:container', label: 'Deploy to staging', x: X[4], y: R2, w: 200, h: 110 },
    { id: 'e2e', kind: 'c4:container', label: 'Integration + end-to-end tests', x: X[3], y: R2, w: 200, h: 110 },
    { id: 'gate', kind: 'c4:component', label: 'Release gate', x: X[2], y: R2, w: 200, h: 110 },
    { id: 'prod', kind: 'c4:container', label: 'Deploy to production', sublabel: 'canary, then all', x: X[1], y: R2, w: 200, h: 110 },
    { id: 'monitor', kind: 'c4:container', label: 'Monitor', x: X[0], y: R2, w: 200, h: 110 },
  ],
  edges: [
    { id: 'e1', from: 'commit', to: 'build', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e2', from: 'build', to: 'unit', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e3', from: 'unit', to: 'scan', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e4', from: 'scan', to: 'artifact', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'e5', from: 'artifact', to: 'staging', kind: 'c4:rel', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'e6', from: 'staging', to: 'e2e', kind: 'c4:rel', fromSide: 'left', toSide: 'right', route: 'straight' },
    { id: 'e7', from: 'e2e', to: 'gate', kind: 'c4:rel', fromSide: 'left', toSide: 'right', route: 'straight' },
    { id: 'e8', from: 'gate', to: 'prod', kind: 'c4:rel', fromSide: 'left', toSide: 'right', route: 'straight' },
    { id: 'e9', from: 'prod', to: 'monitor', kind: 'c4:rel', fromSide: 'left', toSide: 'right', route: 'straight' },
    { id: 'fb', from: 'monitor', to: 'commit', kind: 'c4:rel', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'feedback' },
  ],
  steps: [
    {
      id: 'commit', title: 'It starts with a small commit',
      caption: 'A developer opens a pull request with a small change. Everything after this is automated: continuous integration checks every change, and continuous delivery keeps the result ready to release.',
      actions: [{ do: 'highlight', target: 'commit' }, { do: 'packet', edge: 'e1', label: 'PR #318' }],
    },
    {
      id: 'build-test', title: 'Build and unit tests',
      caption: 'The pipeline compiles the code and runs fast unit tests within minutes. Most bugs are caught here, while the change is still fresh in the developer’s mind and cheap to fix.',
      actions: [{ do: 'packet', edge: 'e2', label: 'build OK' }, { do: 'badge', target: 'unit', text: '1,327 passed', tone: 'ok', at: 1200 }],
    },
    {
      id: 'scan', title: 'Static analysis and security scans',
      caption: 'Linters and static analysis check code quality and common bugs. Security scans look for vulnerable dependencies, exposed secrets and risky code patterns. Serious findings fail the build.',
      actions: [{ do: 'packet', edge: 'e3' }, { do: 'badge', target: 'scan', text: 'No critical findings', tone: 'ok', at: 1200 }],
    },
    {
      id: 'artifact', title: 'Build once: a versioned artifact',
      caption: 'The pipeline packages a single versioned artifact, such as a container image, and stores it. That exact artifact is what every later stage deploys, so what was tested is what ships.',
      actions: [{ do: 'packet', edge: 'e4', label: 'v2.15.0' }, { do: 'badge', target: 'artifact', text: 'v2.15.0', tone: 'ok', sticky: true, at: 1300 }],
    },
    {
      id: 'staging', title: 'Staging and slower tests',
      caption: 'The artifact is deployed to a production-like staging environment, where integration and end-to-end tests check the pieces work together. These are slower, so they run after the fast checks pass.',
      actions: [{ do: 'packet', edge: 'e5', label: 'deploy' }, { do: 'packet', edge: 'e6', label: 'tests', at: 1200 }, { do: 'badge', target: 'e2e', text: 'Passed', tone: 'ok', at: 2300 }],
    },
    {
      id: 'gate', title: 'The release gate',
      caption: 'A gate decides whether to release: automated checks, a manual approval, or both. The more trustworthy the earlier stages, the more teams can let the pipeline decide on its own.',
      actions: [{ do: 'packet', edge: 'e7' }, { do: 'badge', target: 'gate', text: 'Approved', tone: 'ok', at: 1200 }],
    },
    {
      id: 'deploy', title: 'Progressive production deploy',
      caption: 'Production gets the release gradually: a canary first, then everyone if the metrics stay healthy. Monitoring watches errors and latency, ready to roll back automatically if they climb.',
      actions: [{ do: 'packet', edge: 'e8', label: 'v2.15.0' }, { do: 'packet', edge: 'e9', label: 'metrics', at: 1200 }, { do: 'badge', target: 'prod', text: 'Canary 5% → 100%', tone: 'ok', at: 1200 }],
    },
    {
      id: 'feedback', title: 'Fast feedback, measured',
      caption: 'What production shows feeds the next change. Four DORA metrics track how well this works: deployment frequency, lead time for changes, change failure rate and time to restore service.',
      actions: [{ do: 'packet', edge: 'fb', label: 'learnings', colour: 'violet' }, { do: 'highlight', target: ['commit', 'monitor'], colour: 'lime', at: 1200 }],
    },
  ],
  related: { tools: ['cicd-pipeline-generator'], articles: [], walkthroughs: ['container-build-deploy', 'blue-green-vs-canary', 'git-branching-strategies'] },
}
