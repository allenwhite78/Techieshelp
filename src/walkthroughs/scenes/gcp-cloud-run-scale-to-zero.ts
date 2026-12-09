import type { Scene } from '../types'

/**
 * No. 98 (handoff part 2 §3.5): Cloud Run, request to scale to zero. A request to a service with no instances, a cold
 * start, concurrency (80 requests per instance by default), scaling out, revisions and traffic splitting, scaling
 * to zero, minimum instances, and billing. ArchiMate (no vendor icons); the service is fictional.
 */
const I = { x: 700, w: 220, h: 80 }
export const gcpCloudRunScaleToZero: Scene = {
  slug: 'gcp-cloud-run-scale-to-zero',
  title: 'Cloud Run: request and scale to zero',
  summary: 'How Google Cloud Run runs a container only when requests arrive: a cold start from zero, many requests per instance, scaling out under load, revisions and traffic splits, scaling back to zero, and minimum instances.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'svc', kind: 'archimate:grouping', label: 'Cloud Run service: invoice-api (revision 7)', x: 660, y: 20, w: 520, h: 580 }],
  nodes: [
    { id: 'client', kind: 'archimate:business-actor', label: 'Finance app', x: 20, y: 260, w: 180, h: 80 },
    { id: 'gfe', kind: 'archimate:technology-service', label: 'Google front end and Cloud Run router', x: 290, y: 255, w: 250, h: 90 },
    { id: 'i1', kind: 'archimate:node', label: 'Instance 1', sublabel: 'no instances yet', ...I, y: 90, hidden: true },
    { id: 'i2', kind: 'archimate:node', label: 'Instance 2', ...I, y: 260, hidden: true },
    { id: 'i3', kind: 'archimate:node', label: 'Instance 3', ...I, y: 430, hidden: true },
    { id: 'img', kind: 'archimate:artifact', label: 'Container image', sublabel: 'Artifact Registry', x: 960, y: 90, w: 200, h: 80, hidden: true },
  ],
  edges: [
    { id: 'c-g', from: 'client', to: 'gfe', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'g-1', from: 'gfe', to: 'i1', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 'g-2', from: 'gfe', to: 'i2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'g-3', from: 'gfe', to: 'i3', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'img-1', from: 'img', to: 'i1', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'pull', hidden: true },
  ],
  steps: [
    {
      id: 'zero', title: 'Nothing running',
      caption: 'The invoice API is a container deployed to Cloud Run. Overnight nobody uses it, so no instances are running and nothing is being charged for compute.',
      actions: [{ do: 'highlight', target: 'svc', colour: 'violet' }],
    },
    {
      id: 'cold', title: 'A request starts an instance',
      caption: 'A request arrives at the service’s HTTPS URL. With no instance free, Cloud Run starts one from the container image and the container begins listening on the port in the PORT variable. This cold start delays the first request.',
      actions: [{ do: 'packet', edge: 'c-g', label: 'POST /invoices' }, { do: 'show', target: ['i1', 'img'], at: 700 }, { do: 'draw', edge: 'img-1', at: 900 }, { do: 'packet', edge: 'img-1', label: 'image', colour: 'violet', at: 1100 }, { do: 'badge', target: 'i1', text: 'Cold start', tone: 'warn', at: 1500 }],
    },
    {
      id: 'serve', title: 'One instance, many requests',
      caption: 'Unlike a function that handles one request at a time, each Cloud Run instance can handle many at once: 80 concurrent requests by default, configurable up to 1,000, or set to 1 for code that isn’t thread-safe.',
      actions: [{ do: 'morph', target: 'i1', to: { sublabel: 'serving, concurrency 80' } }, { do: 'draw', edge: 'g-1' }, { do: 'packet', edge: 'g-1', label: 'requests', count: 3, at: 300 }],
    },
    {
      id: 'scale', title: 'Scale out under load',
      caption: 'Month-end brings a burst of requests. Cloud Run adds instances as concurrency and CPU use rise, up to the service’s maximum, and the router spreads requests across them.',
      actions: [{ do: 'show', target: ['i2', 'i3'] }, { do: 'draw', edge: 'g-2', at: 300 }, { do: 'draw', edge: 'g-3', at: 300 }, { do: 'packet', edge: 'g-2', at: 600 }, { do: 'packet', edge: 'g-3', at: 600 }, { do: 'packet', edge: 'g-1', at: 600 }],
    },
    {
      id: 'revision', title: 'Revisions and traffic splits',
      caption: 'Each deployment creates an immutable revision. You can send, say, 10% of traffic to a new revision and the rest to the current one, then move it all across or roll back instantly.',
      actions: [{ do: 'badge', target: 'i3', text: 'Revision 8: 10%', at: 0 }, { do: 'badge', target: 'i2', text: 'Revision 7: 90%', at: 400 }],
    },
    {
      id: 'down', title: 'Back to zero',
      caption: 'When the burst ends, idle instances are shut down, and with no traffic the service returns to zero instances. That makes Cloud Run cheap for spiky or occasional work.',
      actions: [{ do: 'hide', target: ['i3', 'g-3'] }, { do: 'hide', target: ['i2', 'g-2'], at: 600 }, { do: 'hide', target: ['i1', 'g-1', 'img', 'img-1'], at: 1200 }],
    },
    {
      id: 'min', title: 'Minimum instances and billing',
      caption: 'If cold starts matter, set minimum instances to keep some warm, at a cost. By default you pay for CPU and memory only while an instance is handling requests; instance-based billing charges for its whole life.',
      actions: [{ do: 'show', target: ['i1', 'g-1'] }, { do: 'morph', target: 'i1', to: { sublabel: 'min instances: 1 (always warm)' } }],
    },
  ],
  transcript: 'Google Cloud Run services as documented by Google Cloud: instances started on demand with the PORT environment variable, cold starts, per-instance concurrency (default 80, maximum 1,000), autoscaling, immutable revisions and traffic splitting, scaling to zero, minimum instances, and request-based vs instance-based billing. Drawn in ArchiMate rather than vendor icons; the invoice API is fictional.',
  related: { tools: ['cloud-service-selector', 'dockerfile-generator'], articles: ['choosing-cloud-compute-aws-azure-gcp', 'dockerfile-best-practices'], walkthroughs: ['cloud-serverless-request', 'aws-serverless-request', 'vms-containers-serverless'] },
}
