import type { Scene } from '../../walkthroughs/types'

/** G1 #10 Pull-only deploy: GitHub Actions builds and pushes to a private GHCR package; the server pulls. ArchiMate. */
export const githubPullOnlyDeployScene: Scene = {
  slug: 'guide-github-pull-only-deploy',
  title: 'Build in GitHub Actions, deploy by pull',
  summary: 'A push to main triggers a workflow that builds the image and pushes it with an attestation to a private GHCR package; the server, holding only a read-only token, pulls and runs it.',
  category: 'developer',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  groups: [
    { id: 'github', kind: 'archimate:grouping', label: 'GitHub', x: 20, y: 40, w: 760, h: 300 },
    { id: 'host', kind: 'archimate:grouping', label: 'Your server {{appDir}}', x: 820, y: 40, w: 360, h: 480 },
  ],
  nodes: [
    { id: 'repo', kind: 'archimate:artifact', label: '{{ghOwner}}/{{repo}}', sublabel: 'push to main', x: 50, y: 120, w: 180, h: 90 },
    { id: 'gha', kind: 'archimate:application-process', label: 'Publish image', sublabel: 'GITHUB_TOKEN · packages: write', x: 290, y: 120, w: 190, h: 90 },
    { id: 'ghcr', kind: 'archimate:artifact', label: 'ghcr.io/{{ghOwner}}/{{repo}}', sublabel: 'private · main · sha-', x: 550, y: 120, w: 200, h: 90 },
    { id: 'att', kind: 'archimate:data-object', label: 'Attestation', sublabel: 'signed provenance', x: 550, y: 240, w: 200, h: 80, hidden: true },
    { id: 'server', kind: 'archimate:node', label: 'Docker + Compose', sublabel: 'read:packages token', x: 900, y: 120, w: 220, h: 100 },
    { id: 'app', kind: 'archimate:system-software', label: 'app container', sublabel: '{{appPort}}', x: 900, y: 360, w: 220, h: 100, hidden: true },
  ],
  edges: [
    { id: 'repo-gha', from: 'repo', to: 'gha', kind: 'archimate:triggering', route: 'straight' },
    { id: 'gha-ghcr', from: 'gha', to: 'ghcr', kind: 'archimate:flow', route: 'straight', text: 'push' },
    { id: 'gha-att', from: 'gha', to: 'att', kind: 'archimate:flow', route: 'straight', hidden: true },
    { id: 'server-ghcr', from: 'server', to: 'ghcr', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'pull', hidden: true },
    { id: 'server-app', from: 'server', to: 'app', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'build', title: 'Push to main builds the image', caption: 'The workflow runs with read-only defaults plus packages: write, using pinned actions and the short-lived GITHUB_TOKEN.', actions: [{ do: 'packet', edge: 'repo-gha', label: 'push' }, { do: 'packet', edge: 'gha-ghcr', label: 'image', at: 1200 }] },
    { id: 'attest', title: 'Signed and private', caption: 'An attestation records that this digest came from your workflow; the package stays private with main and sha- tags.', actions: [{ do: 'show', target: ['att', 'gha-att'] }, { do: 'badge', target: 'ghcr', text: 'private', tone: 'ok', sticky: true, at: 600 }] },
    { id: 'pull', title: 'The server pulls', caption: 'With a read:packages token, the server runs docker compose pull. GitHub never holds credentials for the server.', actions: [{ do: 'show', target: 'server-ghcr' }, { do: 'packet', edge: 'server-ghcr', label: 'pull', colour: 'lime' }] },
    { id: 'run', title: 'Run and roll back by tag', caption: 'docker compose up -d starts the new image; pinning an earlier sha- tag rolls back.', actions: [{ do: 'show', target: ['app', 'server-app'] }, { do: 'badge', target: 'app', text: 'running', tone: 'ok', sticky: true, at: 600 }] },
  ],
  related: { walkthroughs: ['container-build-deploy'] },
}
