import { comparisonScene, type PaneDef } from '../comparison'
import type { Action, CloudId } from '../types'

/**
 * X6 (handoff part 2 §3.1): one HTTP request to a serverless function in four clouds: AWS Lambda, Azure Functions,
 * Cloud Run functions and OCI Functions, including the cold start. ArchiMate with real names: the caller is an
 * Application Component, the HTTP front door an Application Interface, the platform and data store System Software,
 * function instances Nodes. Checked against each vendor's documentation (see the transcript).
 */
const B = { w: 170, h: 56 }
type P = { entry: string; svc: string; inst: string; db: string }
const pane = (o: P): PaneDef => ({
  nodes: [
    { id: 'client', kind: 'archimate:application-component', label: 'Client app', x: 10, y: 30, ...B },
    { id: 'entry', kind: 'archimate:application-interface', label: o.entry, x: 215, y: 30, ...B, hidden: true },
    { id: 'svc', kind: 'archimate:system-software', label: o.svc, x: 420, y: 30, ...B, hidden: true },
    { id: 'inst', kind: 'archimate:node', label: o.inst, x: 420, y: 160, ...B, hidden: true },
    { id: 'inst2', kind: 'archimate:node', label: `${o.inst} 2`, x: 215, y: 160, ...B, hidden: true },
    { id: 'db', kind: 'archimate:system-software', label: o.db, x: 420, y: 280, ...B, hidden: true },
  ],
  edges: [
    { id: 'e-entry', from: 'client', to: 'entry', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-svc', from: 'entry', to: 'svc', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-inst', from: 'svc', to: 'inst', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'e-inst2', from: 'svc', to: 'inst2', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [-60, 0], route: [[445, 118], [300, 118]], hidden: true },
    { id: 'e-db', from: 'inst', to: 'db', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
})

const request: Action[] = [{ do: 'show', target: 'entry' }, { do: 'draw', edge: 'e-entry', at: 300 }, { do: 'packet', edge: 'e-entry', label: 'POST /orders', at: 800 }]
const route: Action[] = [{ do: 'show', target: 'svc' }, { do: 'draw', edge: 'e-svc', at: 300 }, { do: 'packet', edge: 'e-svc', label: 'invoke', at: 800 }]
const cold: Action[] = [{ do: 'show', target: 'inst' }, { do: 'draw', edge: 'e-inst', at: 300 }, { do: 'badge', target: 'inst', text: 'Cold start', tone: 'warn', at: 700 }, { do: 'highlight', target: 'inst', colour: 'amber', pulse: true, at: 700 }, { do: 'packet', edge: 'e-inst', label: 'event', at: 2000 }]
const run = (identity: string): Action[] => [
  { do: 'show', target: 'db' }, { do: 'draw', edge: 'e-db', at: 300 },
  { do: 'badge', target: 'inst', text: identity, tone: 'ok', at: 600 },
  { do: 'packet', edge: 'e-db', label: 'write order', at: 1100 },
  { do: 'packet', edge: 'e-db', label: 'OK', colour: 'lime', reverse: true, at: 2200 },
]
const reply: Action[] = [
  { do: 'packet', edge: 'e-inst', label: '201', colour: 'lime', reverse: true },
  { do: 'packet', edge: 'e-svc', label: '201', colour: 'lime', reverse: true, at: 900 },
  { do: 'packet', edge: 'e-entry', label: '201 Created', colour: 'lime', reverse: true, at: 1800 },
]
const warm: Action[] = [
  { do: 'packet', edge: 'e-entry', label: 'next request', count: 2 },
  { do: 'packet', edge: 'e-svc', label: 'invoke', count: 2, at: 900 },
  { do: 'packet', edge: 'e-inst', label: 'warm', colour: 'lime', at: 1800 },
  { do: 'show', target: 'inst2', at: 1800 }, { do: 'draw', edge: 'e-inst2', at: 1800 }, { do: 'packet', edge: 'e-inst2', label: 'scale out', colour: 'violet', at: 2300 },
]
const tune: Action[] = [{ do: 'highlight', target: ['inst', 'inst2'], colour: 'lime', pulse: true }]
const all = <T,>(a: T) => ({ aws: a, azure: a, gcp: a, oci: a })
const ID: Record<CloudId, string> = { aws: 'Execution role', azure: 'Managed identity', gcp: 'Service account', oci: 'Resource principal' }

export const cloudServerlessRequest = comparisonScene({
  slug: 'cloud-serverless-request',
  title: 'A serverless request: AWS, Azure, Google Cloud and OCI compared',
  summary: 'What happens when an HTTP request reaches a serverless function in each of the four big clouds: the front door, the cold start, the function’s identity, the reply, warm instances and scaling out, and how to avoid cold starts.',
  category: 'cloud-infrastructure',
  panes: {
    aws: pane({ entry: 'Amazon API Gateway', svc: 'AWS Lambda', inst: 'Execution environment', db: 'Amazon DynamoDB' }),
    azure: pane({ entry: 'HTTP trigger', svc: 'Azure Functions (Flex Consumption)', inst: 'Function app instance', db: 'Azure Cosmos DB' }),
    gcp: pane({ entry: 'Function HTTPS URL', svc: 'Cloud Run functions', inst: 'Container instance', db: 'Firestore' }),
    oci: pane({ entry: 'OCI API Gateway', svc: 'OCI Functions', inst: 'Function container', db: 'OCI NoSQL Database' }),
  },
  steps: [
    {
      id: 'request', title: 'A request arrives',
      caption: 'A client app sends an HTTPS request to create an order. There is no server of yours waiting for it: the cloud runs your function only when there is work to do, and charges mostly for the time it runs.',
      lines: { aws: 'API Gateway receives the request and checks auth and throttling.', azure: 'The function app’s HTTP trigger has its own endpoint; API Management can sit in front.', gcp: 'Each function gets an HTTPS URL; a load balancer or API Gateway can sit in front.', oci: 'An API Gateway deployment routes the path to a function back end.' },
      actions: all(request),
    },
    {
      id: 'route', title: 'The platform takes the request',
      caption: 'The front door hands the request to the serverless platform, which decides where the function will run. Your code hasn’t started yet.',
      lines: { aws: 'API Gateway invokes the Lambda function, passing the request as an event.', azure: 'The platform routes the request to an instance of the function app.', gcp: 'Cloud Run routes the request to a container instance of the function.', oci: 'OCI Functions finds or starts a container for the function.' },
      actions: all(route),
    },
    {
      id: 'cold', title: 'Cold start',
      caption: 'If no instance is ready, the platform must start one first: fetch the code, start the runtime and run your start-up code. That delay is the cold start, and it is paid only by requests that arrive when nothing is warm.',
      lines: { aws: 'Lambda creates an execution environment, loads the code and runs the init code.', azure: 'The platform allocates an instance and starts the Functions host.', gcp: 'Cloud Run starts a container from the image built from your source.', oci: 'The function’s image is pulled from OCI Registry and a container starts.' },
      actions: all(cold),
    },
    {
      id: 'run', title: 'The function runs with its own identity',
      caption: 'Your handler runs and writes the order to a database. It signs in as the function itself, not with a stored password or key: the platform gives it short-lived credentials for an identity you control.',
      lines: { aws: 'An execution role grants the function its DynamoDB permissions.', azure: 'A managed identity, granted a role on the Cosmos DB account.', gcp: 'A service account, granted a role on the Firestore database.', oci: 'A resource principal: the function is in a dynamic group named in a policy.' },
      actions: { aws: run(ID.aws), azure: run(ID.azure), gcp: run(ID.gcp), oci: run(ID.oci) },
    },
    {
      id: 'reply', title: 'The reply goes back',
      caption: 'The handler returns, and the response goes back through the platform and the front door to the client. The instance stays warm for a while in case another request comes.',
      lines: { aws: 'Lambda returns the result; API Gateway maps it to an HTTP response.', azure: 'The HTTP trigger returns the response directly.', gcp: 'The container returns the HTTP response.', oci: 'The function’s output becomes the API Gateway response.' },
      actions: all(reply),
    },
    {
      id: 'warm', title: 'Warm instances, and scaling out',
      caption: 'The next request is handled by the warm instance, with no cold start. When more requests arrive at once than the warm instances can handle, the platform starts more instances, each with its own cold start.',
      lines: { aws: 'One request per execution environment at a time; more environments start as needed.', azure: 'An instance handles several requests at once; more instances start as needed.', gcp: 'An instance can take several requests at once if concurrency allows; more start as needed.', oci: 'Warm containers are reused; more start as calls increase.' },
      actions: all(warm),
    },
    {
      id: 'tune', title: 'Avoiding cold starts',
      caption: 'If start-up time matters, each platform lets you keep instances ready, for a cost. Small packages and less start-up code help everywhere.',
      lines: { aws: 'Provisioned Concurrency keeps environments initialised; SnapStart speeds some runtimes.', azure: 'Always-ready instances on Flex Consumption, or the Premium plan.', gcp: 'Set minimum instances so some stay warm.', oci: 'Provisioned concurrency keeps capacity ready.' },
      actions: all(tune),
    },
  ],
  transcript: 'Checked against the AWS Lambda Developer Guide (execution environment lifecycle, concurrency, Provisioned Concurrency), Microsoft “Azure Functions Flex Consumption plan” and “Azure Functions scale and hosting”, Google Cloud “Cloud Run functions” and Cloud Run concurrency and minimum instances documentation, and Oracle “OCI Functions” documentation, December 2026.',
  related: { walkthroughs: ['api-gateway-lifecycle', 'event-driven-pub-sub', 'autoscaling-under-load', 'cloud-policy-evaluation-overview'] },
})
