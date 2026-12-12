import type { Scene } from '../types'

/**
 * Container supply chain in C4 container notation: commit → CI build (layer cache) → test, vulnerability
 * scan and SBOM → sign and push to an OCI registry (tag + immutable digest) → deploy by digest (GitOps or
 * pipeline) → admission policy verifies the signature → rolling update. Build once, promote the same digest.
 */
export const containerBuildDeploy: Scene = {
  slug: 'container-build-deploy',
  title: 'Container build → registry → deploy',
  summary: 'How code becomes a running container: the CI pipeline builds, tests, scans and signs an image, pushes it to a registry, and the cluster pulls exactly that image by digest.',
  category: 'cloud-infrastructure',
  notation: 'c4',
  canvas: { w: 1200, h: 640 },
  groups: [{ id: 'platform', kind: 'zone', label: 'Delivery platform', x: 270, y: 20, w: 910, h: 280 }],
  nodes: [
    { id: 'dev', kind: 'c4:person', label: 'Developer', x: 40, y: 60, w: 180, h: 150 },
    { id: 'repo', kind: 'c4:container', label: 'Git repository', sublabel: 'source + Dockerfile', x: 300, y: 100, w: 200, h: 110 },
    { id: 'ci', kind: 'c4:container', label: 'CI pipeline', sublabel: 'build, test, scan, sign', x: 620, y: 100, w: 220, h: 110 },
    { id: 'registry', kind: 'c4:database', label: 'Container registry', sublabel: 'OCI images', x: 950, y: 90, w: 200, h: 130 },
    { id: 'gitops', kind: 'c4:component', label: 'Deploy (GitOps)', sublabel: 'desired image digest', x: 620, y: 420, w: 220, h: 110 },
    { id: 'cluster', kind: 'c4:system', label: 'Kubernetes cluster', sublabel: 'production', x: 950, y: 420, w: 200, h: 110 },
    { id: 'users', kind: 'c4:person', label: 'Users', x: 300, y: 400, w: 180, h: 150 },
  ],
  edges: [
    { id: 'push', from: 'dev', to: 'repo', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [20, 0], route: 'straight', text: 'git push' },
    { id: 'trigger', from: 'repo', to: 'ci', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'triggers' },
    { id: 'publish', from: 'ci', to: 'registry', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'push' },
    { id: 'promote', from: 'ci', to: 'gitops', kind: 'c4:rel', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'new digest' },
    { id: 'apply', from: 'gitops', to: 'cluster', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'apply' },
    { id: 'pull', from: 'cluster', to: 'registry', kind: 'c4:rel', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'pull by digest' },
    { id: 'use', from: 'users', to: 'cluster', kind: 'c4:rel', fromSide: 'right', toSide: 'bottom', offset: [25, 0], route: [[560, 500], [560, 590], [1050, 590]], hidden: true },
  ],
  steps: [
    {
      id: 'commit', title: 'A developer pushes a change',
      caption: 'A developer pushes a commit to the Git repository. The repository holds the app’s source and its Dockerfile, the recipe for building the container image. The push starts the pipeline.',
      actions: [{ do: 'packet', edge: 'push', label: 'commit 3f9a2c' }, { do: 'packet', edge: 'trigger', label: 'webhook', at: 1200 }],
    },
    {
      id: 'build', title: 'Build the image',
      caption: 'The CI pipeline runs the Dockerfile. Each instruction creates a layer, and unchanged layers come from cache, so rebuilds are quick. The image is tagged with the commit, such as web:3f9a2c, not just latest.',
      actions: [{ do: 'highlight', target: 'ci', pulse: true }, { do: 'badge', target: 'ci', text: 'web:3f9a2c built', tone: 'ok', at: 600 }],
    },
    {
      id: 'test', title: 'Test and scan',
      caption: 'The pipeline runs the tests, scans the image for known vulnerabilities in its packages and records a software bill of materials (SBOM). A critical finding fails the build before anything is published.',
      actions: [{ do: 'highlight', target: 'ci', pulse: true }, { do: 'badge', target: 'ci', text: 'Tests + scan passed', tone: 'ok', at: 600 }],
    },
    {
      id: 'publish', title: 'Sign and push to the registry',
      caption: 'The image is signed and pushed to the registry. The registry gives it a content digest, sha256:…, which identifies those exact bytes forever. A tag can be moved to another image later; a digest can’t.',
      actions: [{ do: 'packet', edge: 'publish', label: 'image + signature', colour: 'violet' }, { do: 'badge', target: 'registry', text: 'sha256:9b1e…', tone: 'ok', sticky: true, at: 1300 }],
    },
    {
      id: 'deploy', title: 'Declare the new version',
      caption: 'The pipeline updates the deployment config with the new digest. With GitOps, a tool in the cluster such as Argo CD or Flux notices the change in Git and applies it, so Git always shows what is running.',
      actions: [{ do: 'packet', edge: 'promote', label: 'sha256:9b1e…' }, { do: 'packet', edge: 'apply', label: 'apply', at: 1200 }],
    },
    {
      id: 'pull', title: 'The cluster pulls by digest',
      caption: 'Each node pulls the image from the registry by digest, so every node runs identical bytes. An admission policy can check the signature first and refuse any image the pipeline didn’t sign.',
      actions: [{ do: 'packet', edge: 'pull', label: 'GET sha256:9b1e…', reverse: true }, { do: 'packet', edge: 'pull', label: 'layers', colour: 'lime', at: 1300 }, { do: 'badge', target: 'cluster', text: 'Signature verified', tone: 'ok', at: 2500 }],
    },
    {
      id: 'rollout', title: 'Rolling update',
      caption: 'New pods start alongside the old ones and only take traffic once they pass readiness checks. Then the old pods stop. If something is wrong, rolling back means deploying the previous digest.',
      actions: [{ do: 'draw', edge: 'use' }, { do: 'packet', edge: 'use', label: 'requests', colour: 'lime', count: 3, at: 400 }, { do: 'badge', target: 'cluster', text: 'web:3f9a2c live', tone: 'ok', sticky: true, at: 1800 }],
    },
    {
      id: 'promote', title: 'Build once, promote everywhere',
      caption: 'The same digest moves from test to staging to production. Settings that differ per environment come from config and secrets at deploy time, never from rebuilding the image, so what you tested is what you run.',
      actions: [{ do: 'highlight', target: ['registry', 'gitops', 'cluster'], colour: 'lime' }],
    },
  ],
  related: { tools: ['docker-compose-builder'], articles: [], walkthroughs: ['kubernetes-service-request', 'blue-green-vs-canary', 'cicd-pipeline-stages'] },
}
