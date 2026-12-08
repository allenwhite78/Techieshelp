import type { Action, Node, Scene } from '../types'

/**
 * No. 152 (handoff part 2 §3.10): tokenisation (subword tokens, as with byte-pair encoding) and the context window
 * as a fixed budget shared by system prompt, history, documents, the question and the answer. The token splits and
 * sizes are illustrative; every tokenizer differs. ArchiMate Data Objects and an Assessment.
 */
const TOK = ['Un', 'believ', 'ably', ',', ' the', ' VPN', ' dropped', ' again', '!']
const tokens: Node[] = TOK.map((t, i) => ({ id: `k${i}`, kind: 'archimate:data-object', label: `“${t.replace(' ', '␣')}”`, x: 40 + i * 125, y: 170, w: 112, h: 56, hidden: true }))
/** Segment widths are roughly proportional, with a minimum so small parts stay readable. */
const SEG: [string, string, number, number][] = [['sys', 'System prompt', 1500, 140], ['hist', 'Conversation so far', 9000, 330], ['docs', 'Retrieved documents', 12000, 380], ['q', 'Question', 500, 110], ['ans', 'Room for the answer', 4000, 160]]
let x = 40
const segs: Node[] = SEG.map(([id, label, n, w]) => {
  const node: Node = { id, kind: 'archimate:data-object', label, sublabel: `${n.toLocaleString('en-GB')} tokens`, x, y: 380, w, h: 80, hidden: true }
  x += w + 6
  return node
})

export const tokenisationContextWindow: Scene = {
  slug: 'tokenisation-context-window',
  title: 'Tokenisation and the context window',
  summary: 'How a language model reads text as tokens, why some text costs more tokens than others, and how the context window is a fixed budget shared by the system prompt, history, documents, your question and the answer.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  groups: [{ id: 'g-ctx', kind: 'zone', label: 'Context window: 27,000 tokens in this example', x: 20, y: 330, w: 1160, h: 160, hidden: true }],
  nodes: [
    { id: 'text', kind: 'archimate:business-object', label: '“Unbelievably, the VPN dropped again!”', x: 300, y: 40, w: 600, h: 70 },
    ...tokens, ...segs,
    { id: 'over', kind: 'archimate:assessment', label: 'Over budget: something must be cut', x: 760, y: 500, w: 420, h: 50, hidden: true },
  ],
  edges: [],
  steps: [
    {
      id: 'text', title: 'Models don’t read words',
      caption: 'A language model doesn’t see letters or words. Before anything else, text is split into tokens from a fixed vocabulary, and each token becomes a number the model can work with.',
      actions: [{ do: 'highlight', target: 'text' }],
    },
    {
      id: 'split', title: 'Common pieces, rare pieces',
      caption: 'Tokenizers such as byte-pair encoding learn common chunks from huge amounts of text. Frequent words are one token; rare words split into pieces; spaces and punctuation usually join or form tokens. The exact split depends on the tokenizer.',
      actions: [{ do: 'show', target: tokens.map((t) => t.id) }, ...tokens.map((t, i): Action => ({ do: 'highlight', target: t.id, colour: i < 3 ? 'amber' : 'cyan', at: 300 + i * 120 }))],
    },
    {
      id: 'counts', title: 'Why token counts vary',
      caption: 'English averages roughly four characters per token, so 1,000 words is about 1,300 tokens. Code, numbers, unusual words and many other languages use more tokens for the same meaning, which matters because limits and prices are in tokens.',
      actions: [{ do: 'badge', target: 'text', text: '9 tokens, 37 characters', tone: 'ok' }],
    },
    {
      id: 'window', title: 'The context window is a budget',
      caption: 'Each request has a context window: a maximum number of tokens the model can consider at once, input and output together. Everything the model should know for this answer has to fit inside it.',
      actions: [{ do: 'show', target: 'g-ctx' }, { do: 'highlight', target: 'g-ctx', colour: 'violet', at: 300 }],
    },
    {
      id: 'fill', title: 'What fills it',
      caption: 'The budget is shared: the system prompt, the conversation so far, any documents retrieved for RAG, the new question, and room left for the answer, which is generated token by token in the same window.',
      actions: SEG.map(([id], i): Action => ({ do: 'show', target: id, at: i * 300 })),
    },
    {
      id: 'overflow', title: 'When it doesn’t fit',
      caption: 'A long chat or a big document eventually overflows. Applications then drop or summarise the oldest messages, retrieve fewer or smaller chunks, or fail with an error. Anything cut is simply invisible to the model.',
      actions: [{ do: 'show', target: 'over' }, { do: 'highlight', target: ['hist', 'docs'], colour: 'amber', pulse: true, at: 300 }],
    },
    {
      id: 'tips', title: 'Spending tokens well',
      caption: 'Keep system prompts tight, send only the relevant parts of documents, summarise old history and cap the answer length. Bigger windows help, but cost and response time rise with every token sent.',
      actions: [{ do: 'highlight', target: ['sys', 'q', 'ans'], colour: 'lime' }],
    },
  ],
  transcript: 'Tokenisation (for example byte-pair encoding) and context windows as used by large language models, explained in our own words. The token split, counts and window size are illustrative; real tokenizers and limits vary by model.',
  related: { tools: ['token-counter', 'llm-cost-estimator'], walkthroughs: ['transformer-attention', 'llm-request-flow', 'rag-retrieval-augmented-generation'] },
}
