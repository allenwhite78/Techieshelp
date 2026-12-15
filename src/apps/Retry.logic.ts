import type { Source } from './kit/sources'
/**
 * Integration retry and error-handling builder: one retry policy, shown as a
 * timeline and written out for Step Functions, Azure Functions, Logic Apps,
 * Python (tenacity), .NET (Polly v8), TypeScript, SQS, Service Bus and SnapLogic.
 */
export const LAST_CHECKED = 'December 2026'

/** Official sources for the dated facts (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Handling errors in Step Functions workflows (AWS)', url: 'https://docs.aws.amazon.com/step-functions/latest/dg/concepts-error-handling.html' },
  { label: 'Azure Functions error handling and retries (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/azure-functions/functions-bindings-error-pages' },
  { label: 'Handle errors and exceptions in Azure Logic Apps (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/logic-apps/error-exception-handling' },
  { label: 'tenacity API reference', url: 'https://tenacity.readthedocs.io/en/stable/api.html' },
  { label: 'Retry resilience strategy (Polly v8 docs)', url: 'https://www.pollydocs.org/strategies/retry' },
  { label: 'Amazon SQS dead-letter queues (AWS)', url: 'https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html' },
  { label: 'Service Bus dead-letter queues (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-dead-letter-queues' },
]

export type Jitter = 'none' | 'full' | 'equal' | 'decorrelated'
export type Policy = {
  name: string
  attempts: number // total, including the first call
  initial: number // seconds before the first retry
  multiplier: number
  maxDelay: number // seconds, cap on any one wait
  jitter: Jitter
  timeout: number // seconds per attempt; 0 = none
  budget: number // seconds the caller will wait in total; 0 = no limit (async)
  retryAfter: boolean
  idempotent: boolean
  idemKey: boolean
  codes: { timeout: boolean; network: boolean; s408: boolean; s429: boolean; s500: boolean; s502: boolean; s503: boolean; s504: boolean }
  layers: number // how many layers retry the same call (client, gateway, SDK…)
  clients: number // callers that would fail at once in an outage
  dlq: boolean
  breaker: boolean
}

export const DEFAULTS: Policy = {
  name: 'call-orders-api', attempts: 5, initial: 1, multiplier: 2, maxDelay: 30, jitter: 'full', timeout: 10, budget: 0,
  retryAfter: true, idempotent: true, idemKey: false,
  codes: { timeout: true, network: true, s408: true, s429: true, s500: false, s502: true, s503: true, s504: true },
  layers: 1, clients: 50, dlq: true, breaker: false,
}

export const SAMPLE: Policy = { ...DEFAULTS, name: 'post-payment', attempts: 4, initial: 2, multiplier: 3, maxDelay: 20, jitter: 'none', timeout: 15, budget: 29, idempotent: false, idemKey: false, layers: 2, clients: 200, breaker: false }

export const JITTERS: Record<Jitter, string> = { none: 'None', full: 'Full', equal: 'Equal', decorrelated: 'Decorrelated' }

/** Base (un-jittered) wait before retry n (1-based). */
export function base(p: Policy, n: number): number {
  return Math.min(p.maxDelay, p.initial * p.multiplier ** (n - 1))
}

/** Range of wait before retry n under the jitter strategy. */
export function range(p: Policy, n: number): { min: number; max: number; mid: number } {
  const b = base(p, n)
  switch (p.jitter) {
    case 'none': return { min: b, max: b, mid: b }
    case 'full': return { min: 0, max: b, mid: b / 2 }
    case 'equal': return { min: b / 2, max: b, mid: (3 * b) / 4 }
    case 'decorrelated': {
      // sleep = min(cap, random(initial, prev * 3)); bound by the un-jittered growth at ×3.
      const hi = Math.min(p.maxDelay, p.initial * 3 ** n)
      return { min: Math.min(p.initial, p.maxDelay), max: hi, mid: (Math.min(p.initial, p.maxDelay) + hi) / 2 }
    }
  }
}

export type Step = { attempt: number; waitMin: number; waitMax: number; startMin: number; startMax: number; endMax: number }

export function timeline(p: Policy): Step[] {
  const out: Step[] = []
  let sMin = 0, sMax = 0
  for (let a = 1; a <= Math.max(1, p.attempts); a++) {
    const w = a === 1 ? { min: 0, max: 0 } : range(p, a - 1)
    sMin += w.min; sMax += w.max
    out.push({ attempt: a, waitMin: w.min, waitMax: w.max, startMin: sMin, startMax: sMax, endMax: sMax + p.timeout })
    sMin += 0; sMax += p.timeout
  }
  return out
}

export function summary(p: Policy) {
  const t = timeline(p)
  const worst = t[t.length - 1].endMax
  const waits = t.slice(1).reduce((s, x) => s + x.waitMax, 0)
  const callsPerRequest = Math.max(1, p.attempts) ** Math.max(1, p.layers)
  // Peak arrival rate at the first retry if `clients` fail together.
  const first = p.attempts > 1 ? range(p, 1) : null
  const spread = first ? Math.max(0.001, first.max - first.min) : 0
  const peak = first ? (p.jitter === 'none' ? p.clients : Math.ceil(p.clients / Math.max(1, spread))) : 0
  const withinBudget = p.budget > 0 ? t.filter((x) => x.endMax <= p.budget).length : t.length
  return { worst, waits, callsPerRequest, peak, peakIsBurst: p.jitter === 'none', withinBudget, retries: Math.max(0, p.attempts - 1) }
}

export const fmtS = (s: number) => (s >= 3600 ? `${(s / 3600).toFixed(1)} h` : s >= 120 ? `${(s / 60).toFixed(1)} min` : `${Number(s.toFixed(1))} s`)

export function retriedCodes(p: Policy): number[] {
  const c = p.codes
  return [c.s408 && 408, c.s429 && 429, c.s500 && 500, c.s502 && 502, c.s503 && 503, c.s504 && 504].filter((x): x is number => !!x)
}

// ---------- Advice ----------

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function advice(p: Policy): Advice[] {
  const out: Advice[] = []
  const s = summary(p)
  if (p.attempts <= 1) return [{ level: 'info', text: 'One attempt means no retries. Set attempts to 3 to 5 for calls that can fail transiently.' }]
  if (!p.idempotent && !p.idemKey) out.push({ level: 'warn', text: 'The operation isn’t idempotent and has no idempotency key. A timeout doesn’t mean it failed: retrying can charge, ship or create twice. Send a unique key the server de-duplicates on, or don’t retry timeouts.' })
  if (!p.idempotent && p.idemKey) out.push({ level: 'ok', text: 'Idempotency key makes retries safe: generate it once per logical request and reuse it on every attempt.' })
  if (p.jitter === 'none' && p.clients > 1) out.push({ level: 'warn', text: `No jitter: if ${p.clients} callers fail together they all retry at the same instant, ${s.peak} requests in a burst on a service that’s already struggling. Use full jitter.` })
  if (p.layers > 1) out.push({ level: s.callsPerRequest > 10 ? 'warn' : 'info', text: `${p.layers} layers each making ${p.attempts} attempts means up to ${s.callsPerRequest} calls for one request. Retry at one layer (usually the outermost) and fail fast in the others.` })
  if (p.budget > 0 && s.worst > p.budget) out.push({ level: 'warn', text: `Worst case takes ${fmtS(s.worst)} but the caller gives up after ${fmtS(p.budget)}. Only ${s.withinBudget} of ${p.attempts} attempts fit. Lower the attempts or timeout, or make the work asynchronous.` })
  if (p.timeout === 0) out.push({ level: 'warn', text: 'No per-attempt timeout. One hung call can use the whole budget; set a timeout a bit above the normal p99 latency.' })
  if (p.maxDelay < p.initial) out.push({ level: 'warn', text: `Maximum wait (${p.maxDelay}s) is below the first wait (${p.initial}s), so every wait is capped at ${p.maxDelay}s.` })
  if (p.multiplier < 1) out.push({ level: 'warn', text: 'A multiplier below 1 makes waits shrink. Use 2 for standard exponential backoff, or 1 for a fixed interval.' })
  if (p.codes.s429 && !p.retryAfter) out.push({ level: 'warn', text: '429 is retried but Retry-After is ignored. The server is telling you when to come back; honour it (capped at your maximum).' })
  if (!p.codes.s429) out.push({ level: 'info', text: '429 Too Many Requests isn’t retried. It’s usually the most retryable error there is, as long as you wait.' })
  if (p.codes.s500) out.push({ level: 'info', text: '500 is retried. It’s often a bug rather than a blip; retrying is fine, but alert if it persists.' })
  if (!p.codes.timeout && !p.codes.network) out.push({ level: 'info', text: 'Timeouts and connection errors aren’t retried. They’re the commonest transient faults.' })
  if (p.attempts > 6 && p.budget > 0) out.push({ level: 'info', text: `${p.attempts} attempts on a call someone is waiting for is a lot. Above 3 to 5, move it to a queue.` })
  if (p.clients >= 100 && !p.breaker) out.push({ level: 'warn', text: `With ${p.clients} callers, add a circuit breaker so that during an outage they stop calling and the downstream can recover.` })
  if (!p.dlq && p.budget === 0) out.push({ level: 'warn', text: 'Asynchronous work with no dead-letter queue: once retries run out the message is lost. Send failures to a DLQ and alert on its depth.' })
  if (p.jitter === 'decorrelated' || p.jitter === 'equal') out.push({ level: 'info', text: 'Step Functions only offers FULL or NONE jitter, and Logic Apps randomises within its own range; those outputs use the nearest equivalent.' })
  out.push({ level: 'info', text: 'Never retry 400, 401, 403, 404, 409 or 422: they fail the same way every time. Send them straight to the error path.' })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `Up to ${p.attempts} attempts over at most ${fmtS(s.worst)}, jittered, with a safe retry set.` })
  return out
}

// ---------- Outputs ----------

const hms = (s: number) => { const t = Math.max(0, Math.round(s)); return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map((x) => String(x).padStart(2, '0')).join(':') }
const iso = (s: number) => { const t = Math.max(0, Math.round(s)); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60; return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${x || (!h && !m) ? `${x}S` : ''}` }
const ident = (s: string) => s.replace(/[^A-Za-z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : '')).replace(/^./, (c) => c.toUpperCase()) || 'Call'
const snake = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'call'

export function stepFunctions(p: Policy): string {
  const errs = ['Lambda.ServiceException', 'Lambda.AWSLambdaException', 'Lambda.SdkClientException', 'Lambda.TooManyRequestsException', 'TransientError', ...(p.codes.timeout ? ['States.Timeout'] : [])]
  const retry: Record<string, unknown> = { ErrorEquals: errs, IntervalSeconds: Math.max(1, Math.round(p.initial)), MaxAttempts: Math.max(0, p.attempts - 1), BackoffRate: Math.max(1, p.multiplier) }
  if (p.maxDelay > 0) retry.MaxDelaySeconds = Math.max(1, Math.round(p.maxDelay))
  retry.JitterStrategy = p.jitter === 'none' ? 'NONE' : 'FULL'
  const state: Record<string, unknown> = {
    Type: 'Task', Resource: 'arn:aws:states:::lambda:invoke',
    Parameters: { FunctionName: `arn:aws:lambda:eu-west-2:111122223333:function:${p.name}`, 'Payload.$': '$' },
    ...(p.timeout > 0 ? { TimeoutSeconds: Math.round(p.timeout) } : {}),
    Retry: [retry],
    Catch: [{ ErrorEquals: ['States.ALL'], ResultPath: '$.error', Next: p.dlq ? 'SendToDeadLetter' : 'Failed' }],
    Next: 'Done',
  }
  const states: Record<string, unknown> = { [ident(p.name)]: state, Done: { Type: 'Succeed' } }
  if (p.dlq) states.SendToDeadLetter = { Type: 'Task', Resource: 'arn:aws:states:::sqs:sendMessage', Parameters: { QueueUrl: `https://sqs.eu-west-2.amazonaws.com/111122223333/${p.name}-dlq`, 'MessageBody.$': '$' }, Next: 'Failed' }
  states.Failed = { Type: 'Fail', Error: 'RetriesExhausted', Cause: `${p.name} failed after ${p.attempts} attempts` }
  return JSON.stringify({ Comment: `${p.name}: ${p.attempts} attempts, exponential backoff`, StartAt: ident(p.name), States: states }, null, 2) + '\n'
}

export function azureFunctions(p: Policy): string {
  const exp = p.multiplier > 1
  const json = exp
    ? { strategy: 'exponentialBackoff', maxRetryCount: Math.max(0, p.attempts - 1), minimumInterval: hms(Math.max(1, p.initial)), maximumInterval: hms(Math.max(p.initial, p.maxDelay)) }
    : { strategy: 'fixedDelay', maxRetryCount: Math.max(0, p.attempts - 1), delayInterval: hms(Math.max(1, p.initial)) }
  const attr = exp
    ? `[ExponentialBackoffRetry(${Math.max(0, p.attempts - 1)}, "${hms(Math.max(1, p.initial))}", "${hms(Math.max(p.initial, p.maxDelay))}")]`
    : `[FixedDelayRetry(${Math.max(0, p.attempts - 1)}, "${hms(Math.max(1, p.initial))}")]`
  return `// function.json (or the same settings on the trigger in code)
"retry": ${JSON.stringify(json, null, 2).replace(/\n/g, '\n')}

// C# isolated worker
[Function("${ident(p.name)}")]
${attr}
public async Task Run([EventHubTrigger("orders", Connection = "EventHubConnection")] string[] events) { /* … */ }

// Function-level retry policies apply to Timer, Event Hubs, Kafka and Cosmos DB triggers.
// Service Bus, Storage queues, Blob and Event Grid use their own retry settings:
// - Service Bus: maxDeliveryCount on the queue (then the dead-letter queue)
// - Storage queues: maxDequeueCount in host.json (then the -poison queue)
// For outbound HTTP calls inside the function, use the Polly or TypeScript output.
`
}

export function logicApps(p: Policy): string {
  const count = Math.min(90, Math.max(1, p.attempts - 1))
  const policy = p.multiplier > 1
    ? { type: 'exponential', count, interval: iso(Math.max(5, p.initial)), minimumInterval: iso(Math.max(5, p.initial)), maximumInterval: iso(Math.min(86400, Math.max(5, p.maxDelay))) }
    : { type: 'fixed', count, interval: iso(Math.max(5, p.initial)) }
  const action = {
    [ident(p.name)]: {
      type: 'Http',
      inputs: { method: 'POST', uri: 'https://api.contoso.example/orders', ...(p.idemKey ? { headers: { 'Idempotency-Key': "@{workflow()?['run']?['name']}" } } : {}), retryPolicy: policy },
      ...(p.timeout > 0 ? { limit: { timeout: iso(p.timeout) } } : {}),
      runAfter: {},
    },
    [`${ident(p.name)}_failed`]: {
      type: 'Scope', actions: {}, runAfter: { [ident(p.name)]: ['Failed', 'TimedOut'] },
    },
  }
  const notes = ['// Logic Apps: count is 1 to 90 and intervals 5 seconds to 1 day; exponential picks a random wait within a growing range.', '// Put dead-letter or alert actions inside the _failed scope.']
  if (p.initial < 5) notes.push(`// Your first wait (${p.initial}s) was raised to the 5-second minimum.`)
  return `${notes.join('\n')}\n${JSON.stringify(action, null, 2)}\n`
}

export function python(p: Policy): string {
  const codes = retriedCodes(p)
  const waitExpr = p.jitter === 'none'
    ? `wait_exponential(multiplier=${p.initial}, exp_base=${p.multiplier}, max=${p.maxDelay})`
    : p.jitter === 'full' ? `wait_random_exponential(multiplier=${p.initial}, exp_base=${p.multiplier}, max=${p.maxDelay})`
      : `wait_exponential_jitter(initial=${p.initial}, exp_base=${p.multiplier}, max=${p.maxDelay}, jitter=${Math.max(1, p.initial)})`
  return `# pip install tenacity httpx
import httpx
${p.idemKey ? 'import uuid\n' : ''}from tenacity import (retry, retry_if_exception, stop_after_attempt${p.budget > 0 ? ', stop_after_delay' : ''},
                      ${p.jitter === 'none' ? 'wait_exponential' : p.jitter === 'full' ? 'wait_random_exponential' : 'wait_exponential_jitter'})

RETRY_STATUS = {${codes.join(', ')}}


def is_transient(exc: BaseException) -> bool:
    if isinstance(exc, httpx.HTTPStatusError):
        return exc.response.status_code in RETRY_STATUS
${p.codes.timeout ? '    if isinstance(exc, httpx.TimeoutException):\n        return True\n' : ''}${p.codes.network ? '    if isinstance(exc, httpx.TransportError):\n        return True\n' : ''}    return False
${p.retryAfter ? `

def wait_with_retry_after(retry_state):
    """Honour Retry-After (seconds) on 429/503, else fall back to backoff."""
    exc = retry_state.outcome.exception()
    if isinstance(exc, httpx.HTTPStatusError):
        ra = exc.response.headers.get("Retry-After", "")
        if ra.isdigit():
            return min(float(ra), ${p.maxDelay})
    return _backoff(retry_state)


_backoff = ${waitExpr}
` : ''}

@retry(
    retry=retry_if_exception(is_transient),
    stop=stop_after_attempt(${p.attempts})${p.budget > 0 ? ` | stop_after_delay(${p.budget})` : ''},
    wait=${p.retryAfter ? 'wait_with_retry_after' : waitExpr},
    reraise=True,
)
def ${snake(p.name)}(client: httpx.Client, payload: dict${p.idemKey ? ', idempotency_key: str' : ''}) -> dict:
    r = client.post("https://api.contoso.example/orders", json=payload${p.idemKey ? ', headers={"Idempotency-Key": idempotency_key}' : ''}${p.timeout ? `, timeout=${p.timeout}` : ''})
    r.raise_for_status()
    return r.json()
${p.idemKey ? `

# Create the key once per logical request and reuse it on every retry:
# ${snake(p.name)}(client, payload, idempotency_key=str(uuid.uuid4()))
` : ''}`
}

export function polly(p: Policy): string {
  const codes = retriedCodes(p)
  return `// dotnet add package Polly.Core   (Polly v8)
using System.Net;
using Polly;
using Polly.Retry;
${p.breaker ? 'using Polly.CircuitBreaker;\n' : ''}${p.timeout ? 'using Polly.Timeout;\n' : ''}
var retryOn = new HashSet<HttpStatusCode> { ${codes.map((c) => `(HttpStatusCode)${c}`).join(', ')} };

var pipeline = new ResiliencePipelineBuilder<HttpResponseMessage>()
    .AddRetry(new RetryStrategyOptions<HttpResponseMessage>
    {
        MaxRetryAttempts = ${Math.max(0, p.attempts - 1)},
        Delay = TimeSpan.FromSeconds(${p.initial}),
        BackoffType = ${p.multiplier > 1 ? 'DelayBackoffType.Exponential' : 'DelayBackoffType.Constant'},${p.multiplier > 1 && p.multiplier !== 2 ? ' // Polly doubles each time; use DelayGenerator for other multipliers' : ''}
        UseJitter = ${p.jitter !== 'none'},
        MaxDelay = TimeSpan.FromSeconds(${p.maxDelay}),
        ShouldHandle = new PredicateBuilder<HttpResponseMessage>()
            ${[p.codes.network && '.Handle<HttpRequestException>()', p.codes.timeout && '.Handle<TimeoutRejectedException>()', '.HandleResult(r => retryOn.Contains(r.StatusCode))'].filter(Boolean).join('\n            ')},${p.retryAfter ? `
        DelayGenerator = args =>
        {
            // Honour Retry-After when the server sends it
            var ra = args.Outcome.Result?.Headers.RetryAfter?.Delta;
            return ValueTask.FromResult(ra is { } d ? (TimeSpan?)TimeSpan.FromSeconds(Math.Min(d.TotalSeconds, ${p.maxDelay})) : null);
        },` : ''}
    })${p.breaker ? `
    .AddCircuitBreaker(new CircuitBreakerStrategyOptions<HttpResponseMessage>
    {
        FailureRatio = 0.5,
        MinimumThroughput = 20,
        SamplingDuration = TimeSpan.FromSeconds(30),
        BreakDuration = TimeSpan.FromSeconds(30),
        ShouldHandle = new PredicateBuilder<HttpResponseMessage>().HandleResult(r => (int)r.StatusCode >= 500),
    })` : ''}${p.timeout ? `
    .AddTimeout(TimeSpan.FromSeconds(${p.timeout})) // per attempt: added after retry, so it sits inside it` : ''}
    .Build();

var response = await pipeline.ExecuteAsync(async ct =>
{
    using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.contoso.example/orders");${p.idemKey ? '\n    request.Headers.Add("Idempotency-Key", idempotencyKey); // created once, outside the pipeline' : ''}
    return await http.SendAsync(request, ct);
}, cancellationToken);

// With IHttpClientFactory, Microsoft.Extensions.Http.Resilience gives the same
// through builder.Services.AddHttpClient("orders").AddResilienceHandler(...).
`
}

export function typescript(p: Policy): string {
  const codes = retriedCodes(p)
  const jit = p.jitter === 'none' ? 'base' : p.jitter === 'full' ? 'Math.random() * base' : p.jitter === 'equal' ? 'base / 2 + Math.random() * (base / 2)' : `Math.min(MAX_DELAY, INITIAL + Math.random() * (prev * 3 - INITIAL))`
  return `const RETRY_STATUS = new Set([${codes.join(', ')}])
const ATTEMPTS = ${p.attempts}
const INITIAL = ${p.initial * 1000}
const MULTIPLIER = ${p.multiplier}
const MAX_DELAY = ${p.maxDelay * 1000}
const TIMEOUT = ${p.timeout * 1000}${p.budget > 0 ? `\nconst BUDGET = ${p.budget * 1000}` : ''}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function ${ident(p.name).replace(/^./, (c) => c.toLowerCase())}(body: unknown): Promise<Response> {${p.budget > 0 ? '\n  const deadline = Date.now() + BUDGET' : ''}${p.idemKey ? '\n  const idempotencyKey = crypto.randomUUID() // same key on every attempt' : ''}
  let prev = INITIAL
  for (let attempt = 1; ; attempt++) {
    let retryAfter: number | null = null
    try {
      const res = await fetch('https://api.contoso.example/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json'${p.idemKey ? ", 'idempotency-key': idempotencyKey" : ''} },
        body: JSON.stringify(body),${p.timeout ? '\n        signal: AbortSignal.timeout(TIMEOUT),' : ''}
      })
      if (res.ok || !RETRY_STATUS.has(res.status) || attempt >= ATTEMPTS) return res${p.retryAfter ? `
      const ra = Number(res.headers.get('retry-after'))
      if (Number.isFinite(ra) && ra > 0) retryAfter = Math.min(ra * 1000, MAX_DELAY)` : ''}
    } catch (err) {
      const transient = ${[p.codes.timeout && "(err as Error).name === 'TimeoutError'", p.codes.network && 'err instanceof TypeError'].filter(Boolean).join(' || ') || 'false'}
      if (!transient || attempt >= ATTEMPTS) throw err
    }
    const base = Math.min(MAX_DELAY, INITIAL * MULTIPLIER ** (attempt - 1))
    const wait = retryAfter ?? ${jit}
    prev = wait${p.budget > 0 ? `
    if (Date.now() + wait + TIMEOUT > deadline) throw new Error('Retry budget exhausted')` : ''}
    await sleep(wait)
  }
}
`
}

export function queues(p: Policy): string {
  const receives = Math.max(1, p.attempts)
  return `# Queue-based retries: the broker redelivers until the count runs out, then dead-letters.

## Amazon SQS (with Lambda)
RedrivePolicy on the source queue:
${JSON.stringify({ deadLetterTargetArn: `arn:aws:sqs:eu-west-2:111122223333:${p.name}-dlq`, maxReceiveCount: receives }, null, 2)}

- VisibilityTimeout: at least 6 x the Lambda timeout${p.timeout ? ` (${Math.ceil(p.timeout * 6)} s for a ${p.timeout} s function)` : ''}.
- SQS has no backoff between receives; for spaced retries set the visibility timeout per message
  (ChangeMessageVisibility) using the waits from the timeline, or retry inside the function.
- Turn on ReportBatchItemFailures so one bad message doesn't retry the whole batch.
- Keep the DLQ's retention longer than the source queue's (up to 14 days), and alarm on
  ApproximateNumberOfMessagesVisible > 0.

## Azure Service Bus
- MaxDeliveryCount: ${receives} (default 10). After that the message moves to <queue>/$deadletterqueue.
- LockDuration: longer than the processing time${p.timeout ? ` (more than ${p.timeout} s)` : ''}, max 5 minutes; renew for longer work.
- For delayed retries, complete the message and resend with ScheduledEnqueueTime = now + the next wait.
- Alert on the dead-letter count (DeadletteredMessages metric).

## SnapLogic
- On REST and HTTP Client Snaps set Number of retries = ${Math.max(0, p.attempts - 1)} and Retry interval (seconds) = ${Math.round(p.initial)}.
  The interval is fixed, so it won't back off; for long outages prefer a Pipeline Execute loop or a queue.
- Turn on the Snap's error view and route failed documents to a dead-letter target
  (S3, a table or a queue) with the error reason, rather than stopping the pipeline.
- Check which HTTP status codes your Snap version retries; usually only connection errors and 5xx.
`
}
