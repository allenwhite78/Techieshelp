import type { Scene } from '../../walkthroughs/types'

/** G3 Cloud Run: a caller with an identity token reaches a private service running as its own service account; traffic moves between revisions. Generic notation. */
export const gcpCloudRunScene: Scene = {
  slug: 'guide-gcp-cloud-run',
  title: 'Cloud Run, private with its own service account',
  summary: 'A caller with Cloud Run Invoker sends an identity token to the private service. The service runs as its own service account. New revisions arrive with no traffic and a tag, then take traffic once tested; rolling back sends traffic to the previous revision.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'user', kind: 'net:user', label: 'Caller', sublabel: 'Cloud Run Invoker', x: 40, y: 200, w: 230, h: 104 },
    { id: 'run', kind: 'net:server', label: 'Cloud Run: {{service}}', sublabel: '{{region}} · revisions', x: 440, y: 200, w: 270, h: 104 },
    { id: 'sa', kind: 'net:server', label: 'Service account', sublabel: '{{service}}-run', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'call', from: 'user', to: 'run', kind: 'net:flow', route: 'straight', text: 'identity token' },
    { id: 'as', from: 'run', to: 'sa', kind: 'net:link', route: 'straight', text: 'runs as' },
  ],
  steps: [
    { id: 'call', title: 'Only invokers get in', caption: 'Deployed with --no-allow-unauthenticated, the service accepts only callers with an identity token and Cloud Run Invoker.', actions: [{ do: 'packet', edge: 'call', label: 'Bearer token' }, { do: 'badge', target: 'run', text: 'private', tone: 'ok', sticky: true, at: 800 }] },
    { id: 'identity', title: 'Its own service account', caption: 'The service runs as a dedicated service account with only the roles its code needs, not the Compute Engine default.', actions: [{ do: 'badge', target: 'sa', text: 'least privilege', tone: 'ok' }] },
    { id: 'traffic', title: 'Revisions and rollback', caption: 'New revisions deploy with no traffic and a tag; traffic moves when ready, and back to the previous revision in one command.', actions: [{ do: 'badge', target: 'run', text: 'green tag: 0%', tone: 'warn' }] },
  ],
  related: { walkthroughs: ['gcp-cloud-run-scale-to-zero'] },
}
