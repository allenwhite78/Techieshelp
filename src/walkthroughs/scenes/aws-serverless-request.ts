import type { Scene } from '../types'

/**
 * No. 78 (handoff part 2 §3.3): an AWS serverless request through Amazon API Gateway, AWS Lambda and Amazon DynamoDB,
 * including a cold start (new execution environment, init phase), a warm start, the execution role, concurrency,
 * provisioned concurrency and SnapStart, and CloudWatch logs. Official AWS Architecture Icons; the shop is fictional.
 */
const N = { w: 160, h: 110 }
export const awsServerlessRequest: Scene = {
  slug: 'aws-serverless-request',
  title: 'AWS serverless request: API Gateway, Lambda, DynamoDB',
  summary: 'Follow one API call through Amazon API Gateway, AWS Lambda and Amazon DynamoDB: authorisation and throttling, a cold start and a warm one, the function’s IAM role, how Lambda scales, and ways to cut cold starts.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'cloud', kind: 'aws:grp-cloud', label: 'AWS Cloud · eu-west-2', x: 220, y: 30, w: 960, h: 570 }],
  nodes: [
    { id: 'client', kind: 'aws:client', label: 'Shop app', sublabel: 'GET /orders/42', x: 30, y: 200, ...N },
    { id: 'api', kind: 'aws:api-gateway', label: 'HTTP API', x: 290, y: 200, ...N },
    { id: 'fn', kind: 'aws:lambda', label: 'getOrder function', sublabel: 'no environment yet', x: 590, y: 200, w: 180, h: 110 },
    { id: 'db', kind: 'aws:dynamodb', label: 'Orders table', x: 950, y: 200, ...N },
    { id: 'role', kind: 'aws:role', label: 'Execution role', sublabel: 'dynamodb:GetItem on Orders', x: 590, y: 430, w: 180, h: 110, hidden: true },
    { id: 'cw', kind: 'aws:cloudwatch', label: 'Logs and metrics', x: 950, y: 430, ...N, hidden: true },
  ],
  edges: [
    { id: 'c-a', from: 'client', to: 'api', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'a-f', from: 'api', to: 'fn', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'invoke' },
    { id: 'f-d', from: 'fn', to: 'db', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'r-f', from: 'role', to: 'fn', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'f-cw', from: 'fn', to: 'cw', kind: 'net:flow', fromSide: 'bottom', toSide: 'left', offset: [50, 0], hidden: true },
  ],
  steps: [
    {
      id: 'request', title: 'The request arrives',
      caption: 'The shop app calls GET /orders/42 with a sign-in token. Amazon API Gateway receives it: there is no server of yours waiting, only configuration.',
      actions: [{ do: 'packet', edge: 'c-a', label: 'GET + token' }],
    },
    {
      id: 'gateway', title: 'API Gateway checks it first',
      caption: 'A JWT authoriser checks the token’s signature, issuer and audience, and throttling limits protect the backend. Only then does API Gateway invoke the Lambda function with the request as an event.',
      actions: [{ do: 'highlight', target: 'api', colour: 'cyan', pulse: true }, { do: 'badge', target: 'api', text: 'Token valid', tone: 'ok', at: 700 }, { do: 'packet', edge: 'a-f', label: 'event', at: 1300 }],
    },
    {
      id: 'cold', title: 'A cold start',
      caption: 'No execution environment is free, so Lambda creates one: it fetches the code, starts the runtime and runs the code outside the handler, such as creating the DynamoDB client. This init phase adds a delay to this request only.',
      actions: [{ do: 'morph', target: 'fn', to: { sublabel: 'cold start: init…' } }, { do: 'highlight', target: 'fn', colour: 'amber', pulse: true, at: 300 }, { do: 'badge', target: 'fn', text: 'Init phase', tone: 'warn', at: 900 }],
    },
    {
      id: 'role', title: 'The function’s own permissions',
      caption: 'The function runs with its execution role. It holds no stored keys: Lambda gives it short-lived credentials for the role, which only allows GetItem on the Orders table.',
      actions: [{ do: 'show', target: 'role' }, { do: 'draw', edge: 'r-f', at: 300 }, { do: 'packet', edge: 'r-f', label: 'temporary credentials', colour: 'violet', at: 600 }],
    },
    {
      id: 'query', title: 'Read the order',
      caption: 'The handler calls GetItem for order 42. DynamoDB answers in milliseconds whatever the table size, because it looks the item up by its key.',
      actions: [{ do: 'morph', target: 'fn', to: { sublabel: 'handler running' } }, { do: 'draw', edge: 'f-d', at: 200 }, { do: 'packet', edge: 'f-d', label: 'GetItem', at: 400 }, { do: 'packet', edge: 'f-d', label: 'order 42', reverse: true, colour: 'lime', at: 1200 }],
    },
    {
      id: 'respond', title: 'The response goes back',
      caption: 'The function returns, and API Gateway sends the JSON to the app. Its logs and metrics go to Amazon CloudWatch, including how long the init phase took.',
      actions: [{ do: 'packet', edge: 'a-f', label: '200 OK', reverse: true, colour: 'lime' }, { do: 'packet', edge: 'c-a', label: 'order', reverse: true, colour: 'lime', at: 800 }, { do: 'show', target: 'cw', at: 800 }, { do: 'draw', edge: 'f-cw', at: 1100 }, { do: 'packet', edge: 'f-cw', label: 'logs', at: 1300 }],
    },
    {
      id: 'warm', title: 'The next request is warm',
      caption: 'Lambda keeps the environment for a while. The next request reuses it, skips the init phase and goes straight to the handler, reusing the DynamoDB client created before.',
      actions: [{ do: 'morph', target: 'fn', to: { sublabel: 'warm: handler only' } }, { do: 'packet', edge: 'c-a', label: 'GET' }, { do: 'packet', edge: 'a-f', label: 'event', at: 700 }, { do: 'badge', target: 'fn', text: 'No init', tone: 'ok', at: 1300 }],
    },
    {
      id: 'scale', title: 'Scaling and cold starts',
      caption: 'Each environment handles one request at a time, so a burst creates more environments, each with a cold start. Provisioned concurrency keeps some ready in advance; SnapStart (Java, Python, .NET) restores them from a snapshot.',
      actions: [{ do: 'packet', edge: 'a-f', label: 'burst', count: 3 }, { do: 'highlight', target: 'fn', colour: 'violet', at: 1000 }],
    },
  ],
  transcript: 'Amazon API Gateway HTTP APIs with JWT authorisers and throttling, the AWS Lambda execution environment lifecycle (init and invoke phases, environment reuse, one request per environment at a time, provisioned concurrency and SnapStart), Lambda execution roles and Amazon DynamoDB GetItem, as documented by AWS. Explained in our own words with official AWS Architecture Icons; the shop is fictional.',
  related: { tools: ['iam-blueprint-generator', 'jwt-decoder', 'cloud-service-selector'], articles: ['decode-jwt-entra-id-claims', 'choosing-cloud-compute-aws-azure-gcp'], walkthroughs: ['cloud-serverless-request', 'api-gateway-lifecycle', 'aws-eventbridge-step-functions'] },
}
