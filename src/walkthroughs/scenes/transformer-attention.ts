import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 150 (handoff part 2 §3.10): self-attention in a transformer, on one short sentence: tokens become vectors, each
 * token's query is compared with every key, softmax turns scores into weights, and the weighted values give "bank" a
 * meaning shaped by "river". Then causal masking, multiple heads, stacked layers and quadratic cost. Weights are
 * illustrative, not from a real model. ArchiMate Data Objects and Flows.
 */
const TOK: [string, string, number][] = [['t0', 'The', 0.04], ['t1', 'river', 0.58], ['t2', 'flooded', 0.22], ['t3', 'the', 0.04], ['t4', 'bank', 0.12]]
const X = (i: number) => 40 + i * 230
const nodes: Node[] = [
  ...TOK.map(([id, label], i): Node => ({ id, kind: 'archimate:data-object', label: `“${label}”`, sublabel: 'token → vector', x: X(i), y: 60, w: 190, h: 80 })),
  { id: 'qkv', kind: 'archimate:application-component', label: 'Query, key and value for every token', x: 820, y: 330, w: 360, h: 60, hidden: true },
  { id: 'out', kind: 'archimate:data-object', label: '“bank” in context', sublabel: 'now close to riverbank, far from money', x: 420, y: 440, w: 360, h: 90, hidden: true },
  { id: 'next', kind: 'archimate:assessment', label: 'Next token: “burst” 31% · “was” 18% · …', x: 820, y: 450, w: 360, h: 70, hidden: true },
]
const edges: Edge[] = [
  ...TOK.map(([id, , w], i): Edge => ({ id: `a-${id}`, from: id, to: 'out', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: [0, (i - 2) * 60], text: w.toFixed(2), hidden: true })),
  { id: 'o-n', from: 'out', to: 'next', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
]
const weights: Action[] = TOK.map(([id], i) => ({ do: 'draw', edge: `a-${id}`, at: i * 200 }))

export const transformerAttention: Scene = {
  slug: 'transformer-attention',
  title: 'Transformer attention, visualised',
  summary: 'How self-attention lets a language model work out what a word means from its context: tokens as vectors, queries and keys, softmax weights, weighted values, causal masking, multiple heads, stacked layers and why long contexts are costly.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  nodes,
  edges,
  steps: [
    {
      id: 'tokens', title: 'Words become vectors',
      caption: 'The model splits “The river flooded the bank” into tokens and turns each into a vector: a long list of numbers representing its meaning. At this point “bank” has the same vector whether it is beside a river or on a high street.',
      actions: [{ do: 'highlight', target: 't4', colour: 'amber', pulse: true }],
    },
    {
      id: 'qkv', title: 'Queries, keys and values',
      caption: 'Each token’s vector is multiplied by three learned matrices to give a query (what am I looking for?), a key (what do I offer?) and a value (what do I pass on?).',
      actions: [{ do: 'show', target: 'qkv' }, { do: 'highlight', target: 'qkv', colour: 'violet', at: 300 }],
    },
    {
      id: 'scores', title: 'Compare the query with every key',
      caption: 'To update “bank”, its query is compared with every token’s key using a dot product. Tokens whose keys match well score high. Softmax turns the scores into weights that add up to 1. Here “river” gets most of the attention.',
      actions: [{ do: 'show', target: 'out' }, ...weights, { do: 'highlight', target: 't1', colour: 'lime', pulse: true, at: 1200 }],
    },
    {
      id: 'mix', title: 'Mix the values',
      caption: 'The new vector for “bank” is the weighted sum of all the value vectors: mostly river, some flooded. Its meaning has moved towards riverbank. Every token is updated this way at the same time.',
      actions: TOK.map(([id], i): Action => ({ do: 'packet', edge: `a-${id}`, label: 'value', colour: 'cyan', at: i * 250 })),
    },
    {
      id: 'mask', title: 'Only looking back',
      caption: 'Models that generate text, such as GPT-style models, use a causal mask: a token can attend only to itself and earlier tokens, never later ones, because when generating, later tokens don’t exist yet.',
      actions: [{ do: 'highlight', target: ['t0', 't1', 't2', 't3', 't4'], colour: 'cyan' }],
    },
    {
      id: 'heads', title: 'Many heads, many layers',
      caption: 'A layer runs many attention heads in parallel, each with its own matrices, so different heads can learn different relationships. Layers are stacked dozens of times, with feed-forward networks between them, building richer meaning each time.',
      actions: [{ do: 'highlight', target: 'qkv', colour: 'violet', pulse: true }, { do: 'badge', target: 'qkv', text: '× many heads, × many layers', tone: 'ok', at: 400 }],
    },
    {
      id: 'predict', title: 'Predicting the next token',
      caption: 'After the last layer, the final token’s vector is turned into a probability for every token in the vocabulary. The model picks one, adds it to the text and repeats the whole process for the next.',
      actions: [{ do: 'show', target: 'next' }, { do: 'draw', edge: 'o-n', at: 300 }, { do: 'packet', edge: 'o-n', label: 'probabilities', at: 600 }],
    },
    {
      id: 'cost', title: 'Why long contexts cost more',
      caption: 'Every token is compared with every other, so the work grows with the square of the context length: twice the tokens, about four times the attention work. That is why long prompts are slower and pricier.',
      actions: [{ do: 'badge', target: 'out', text: '2× tokens ≈ 4× work', tone: 'warn' }],
    },
  ],
  transcript: 'Self-attention, queries, keys and values, softmax, multi-head attention and causal masking as introduced in “Attention Is All You Need” (Vaswani et al., 2017) and used in today’s large language models, explained in our own words. The attention weights and next-token probabilities shown are illustrative, not from a real model.',
  related: { tools: ['token-counter', 'llm-vram-calculator'], walkthroughs: ['llm-request-flow', 'embeddings-vector-search', 'rag-retrieval-augmented-generation'] },
}
