import type { Scene } from '../types'

/**
 * Generic hosted LLM request: the app assembles system prompt, history and user message; the API checks auth,
 * quotas and safety; text is tokenised; prefill processes the prompt in parallel (time to first token);
 * decode generates one token at a time with sampling; tokens stream back (server-sent events); usage is
 * counted in input and output tokens; repeated prompt prefixes can be cached. Vendor-neutral.
 */
export const llmRequestFlow: Scene = {
  slug: 'llm-request-flow',
  title: 'How an LLM request flows',
  summary: 'What happens between pressing Send in a chat app and words appearing: building the prompt, tokens, the context window, prefill, generating one token at a time and streaming.',
  category: 'ai',
  notation: 'c4',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'user', kind: 'c4:person', label: 'User', x: 40, y: 220, w: 160, h: 140 },
    { id: 'app', kind: 'c4:container', label: 'Chat app', sublabel: 'builds the prompt', x: 270, y: 240, w: 210, h: 110 },
    { id: 'api', kind: 'c4:container', label: 'Model API', sublabel: 'auth, limits, safety', x: 560, y: 240, w: 210, h: 110 },
    { id: 'tok', kind: 'c4:component', label: 'Tokenizer', x: 860, y: 60, w: 300, h: 100 },
    { id: 'model', kind: 'c4:component', label: 'Model on GPUs', sublabel: 'prefill, then decode', x: 860, y: 245, w: 300, h: 100 },
    { id: 'meter', kind: 'c4:database', label: 'Usage meter', sublabel: 'tokens in / out', x: 560, y: 440, w: 210, h: 130 },
  ],
  edges: [
    { id: 'send', from: 'user', to: 'app', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [5, 0], route: 'straight' },
    { id: 'call', from: 'app', to: 'api', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'HTTPS' },
    { id: 'to-tok', from: 'api', to: 'tok', kind: 'c4:rel', fromSide: 'top', toSide: 'left', route: [[665, 110]] },
    { id: 'tok-model', from: 'tok', to: 'model', kind: 'c4:rel', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'token IDs' },
    { id: 'stream', from: 'model', to: 'api', kind: 'c4:rel', fromSide: 'left', toSide: 'right', route: 'straight', text: 'tokens' },
    { id: 'usage', from: 'api', to: 'meter', kind: 'c4:rel', fromSide: 'bottom', toSide: 'top', route: 'straight' },
  ],
  steps: [
    {
      id: 'send', title: 'The user presses Send',
      caption: 'A user asks a question in a chat app. To the user it’s one message, but the app must send the model everything it needs, because the model itself remembers nothing between requests.',
      actions: [{ do: 'packet', edge: 'send', label: 'question' }],
    },
    {
      id: 'prompt', title: 'The app builds the prompt',
      caption: 'The app combines a system prompt with instructions, the earlier conversation and the new message, plus settings such as the maximum length of the reply. All of it is sent on every turn.',
      actions: [{ do: 'badge', target: 'app', text: 'system + history + message', tone: 'ok' }, { do: 'packet', edge: 'call', label: 'prompt + settings', at: 600 }],
    },
    {
      id: 'gate', title: 'Checks at the API',
      caption: 'The model API checks the API key, the account’s rate limits and the size of the request, and may run safety checks on the input. Problems are rejected here before any expensive computing starts.',
      actions: [{ do: 'highlight', target: 'api', pulse: true }, { do: 'badge', target: 'api', text: 'Key OK · within limits', tone: 'ok', at: 500 }],
    },
    {
      id: 'tokens', title: 'Text becomes tokens',
      caption: 'A tokenizer splits text into tokens, pieces of words. English averages roughly four characters per token. Every model has a context window, a maximum number of tokens for prompt and reply together.',
      actions: [{ do: 'packet', edge: 'to-tok', label: 'text' }, { do: 'badge', target: 'tok', text: '“Hello world” → 2 tokens', tone: 'ok', at: 1300 }, { do: 'packet', edge: 'tok-model', label: 'token IDs', at: 1500 }],
    },
    {
      id: 'prefill', title: 'Prefill: read the whole prompt',
      caption: 'The model processes all prompt tokens at once in parallel, building an internal cache of what it has read. Long prompts take longer here, which is the wait before the first word appears.',
      actions: [{ do: 'highlight', target: 'model', pulse: true }, { do: 'badge', target: 'model', text: 'Prefill', tone: 'ok', at: 400 }],
    },
    {
      id: 'decode', title: 'Decode: one token at a time',
      caption: 'The model then predicts the next token, adds it, and predicts again, one token per step. Settings like temperature control how adventurous each choice is. It stops at an end token or the length limit.',
      actions: [{ do: 'badge', target: 'model', text: 'Decode: token by token', tone: 'ok' }, { do: 'packet', edge: 'stream', label: 'The', at: 300 }, { do: 'packet', edge: 'stream', label: 'answer', at: 900 }, { do: 'packet', edge: 'stream', label: 'is…', at: 1500 }],
    },
    {
      id: 'stream', title: 'Streaming back to the user',
      caption: 'Tokens are streamed to the app as they are generated, usually as server-sent events, so the reply appears word by word instead of after a long silence.',
      actions: [
        { do: 'packet', edge: 'stream', label: 'tokens', count: 3 }, { do: 'packet', edge: 'call', label: 'stream', reverse: true, count: 3, colour: 'lime', at: 1000 },
        { do: 'packet', edge: 'send', label: 'reply', reverse: true, colour: 'lime', at: 2100 },
      ],
    },
    {
      id: 'cost', title: 'Paying by the token',
      caption: 'Usage is counted as input and output tokens, with output usually costing more. Long histories get expensive, so apps trim or summarise them, and many APIs discount a repeated prompt start through caching.',
      actions: [{ do: 'packet', edge: 'usage', label: 'in 1,850 · out 320', colour: 'violet' }],
    },
  ],
  related: { tools: ['token-counter'], articles: ['llm-tokens-context-window-explained', 'llm-api-cost-estimate-tokens-caching-batch'], walkthroughs: ['rag-retrieval-augmented-generation', 'ai-agent-tool-calls'] },
}
