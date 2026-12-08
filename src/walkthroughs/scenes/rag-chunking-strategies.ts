import type { Action, Node, Scene } from '../types'

/**
 * No. 153 (handoff part 2 §3.10): chunking strategies for RAG on one policy document: fixed-size chunks that cut an
 * answer in half, overlap, structure-aware chunks, semantic chunking, small-to-big retrieval and metadata, with the
 * size trade-off. ArchiMate Business Objects and Data Objects; the policy is fictional.
 */
const D = { x: 20, w: 330, h: 140 }
const C = { x: 720, w: 460 }
const doc: Node[] = [
  { id: 'd1', kind: 'archimate:business-object', label: '1. Who can use the VPN', sublabel: 'staff and approved contractors…', ...D, y: 70 },
  { id: 'd2', kind: 'archimate:business-object', label: '2. Multi-factor sign-in', sublabel: 'authenticator app required…', ...D, y: 230 },
  { id: 'd3', kind: 'archimate:business-object', label: '3. Lost or stolen devices', sublabel: 'call the service desk at once, any time zone…', ...D, y: 390 },
]
const fixed: Node[] = [
  { id: 'f1', kind: 'archimate:data-object', label: 'Chunk 1: characters 0–800', sublabel: 'section 1 and half of section 2', ...C, y: 90, h: 70, hidden: true },
  { id: 'f2', kind: 'archimate:data-object', label: 'Chunk 2: characters 800–1,600', sublabel: 'rest of 2 and start of 3: “Lost or stolen devi…”', ...C, y: 250, h: 70, hidden: true },
  { id: 'f3', kind: 'archimate:data-object', label: 'Chunk 3: characters 1,600–2,400', sublabel: '“…ces: call the service desk at once”', ...C, y: 410, h: 70, hidden: true },
]
const struct: Node[] = doc.map((d, i): Node => ({ id: `s${i + 1}`, kind: 'archimate:data-object', label: `Chunk: ${d.label}`, sublabel: 'Remote access policy › section ' + (i + 1), ...C, y: d.y + 35, h: 70, hidden: true }))
const nodes: Node[] = [
  ...doc, ...fixed, ...struct,
  { id: 'q', kind: 'archimate:business-actor', label: '“What do I do if I lose my laptop abroad?”', x: 380, y: 20, w: 320, h: 70 },
]
const showOnly = (show: string[], hide: string[]): Action[] => [{ do: 'hide', target: hide }, { do: 'show', target: show, at: 300 }]

export const ragChunkingStrategies: Scene = {
  slug: 'rag-chunking-strategies',
  title: 'Chunking strategies for RAG',
  summary: 'How you split documents decides what a RAG system can find: fixed-size chunks that cut answers in half, overlap, chunks that follow headings, semantic chunking, small-to-big retrieval, metadata, and choosing a chunk size.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  nodes,
  edges: [
    { id: 'hit-f', from: 'q', to: 'f2', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', hidden: true, text: 'best match' },
    { id: 'hit-s', from: 'q', to: 's3', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', offset: [0, 0], hidden: true, text: 'best match' },
  ],
  steps: [
    {
      id: 'why', title: 'Documents are too big to search whole',
      caption: 'A RAG system searches pieces of documents, called chunks, and puts the best matches into the prompt. How a document is chunked decides whether the piece that answers a question can be found and is complete.',
      actions: [{ do: 'highlight', target: ['d1', 'd2', 'd3'] }],
    },
    {
      id: 'fixed', title: 'Fixed-size chunks',
      caption: 'The simplest approach cuts every 800 characters, wherever that falls. It is easy and predictable, but cuts ignore meaning: here the section on lost devices is split across two chunks, mid-word.',
      actions: [{ do: 'show', target: fixed.map((n) => n.id) }, { do: 'highlight', target: ['f2', 'f3'], colour: 'amber', at: 600 }],
    },
    {
      id: 'miss', title: 'Half an answer',
      caption: 'The question about a lost laptop matches chunk 2, which has the heading but not the instructions. The model gets half the answer and may fill the gap with a guess.',
      actions: [{ do: 'draw', edge: 'hit-f' }, { do: 'packet', edge: 'hit-f', label: 'retrieve', at: 400 }, { do: 'badge', target: 'f2', text: 'Missing the steps', tone: 'fail', at: 1400 }],
    },
    {
      id: 'overlap', title: 'Overlap helps a little',
      caption: 'Overlapping chunks, each repeating the last 100 to 200 characters of the one before, make it less likely that a sentence is cut in two. They still don’t know where sections start and end, and they store more text.',
      actions: [{ do: 'badge', target: 'f3', text: '+ 200 characters overlap', tone: 'warn' }],
    },
    {
      id: 'structure', title: 'Follow the document’s structure',
      caption: 'Structure-aware chunking splits on headings, then paragraphs, then sentences, only as far as needed to stay under the size limit. Each section becomes a chunk, so the lost-device instructions stay together.',
      actions: [...showOnly(struct.map((n) => n.id), [...fixed.map((n) => n.id), 'hit-f']), { do: 'draw', edge: 'hit-s', at: 900 }, { do: 'packet', edge: 'hit-s', label: 'retrieve', at: 1200 }, { do: 'badge', target: 's3', text: 'Complete answer', tone: 'ok', at: 2200 }],
    },
    {
      id: 'metadata', title: 'Add context to every chunk',
      caption: 'A chunk saying “call the service desk at once” means little on its own. Adding the document title and section path to each chunk, and storing metadata such as date and owner, improves matching and lets results be filtered.',
      actions: [{ do: 'highlight', target: ['s1', 's2', 's3'], colour: 'violet' }],
    },
    {
      id: 'semantic', title: 'Semantic and small-to-big',
      caption: 'Semantic chunking splits where the meaning changes, measured with embeddings, which helps documents without clear headings. Small-to-big retrieval matches small chunks such as sentences, then passes the whole parent section to the model.',
      actions: [{ do: 'highlight', target: 'd3', colour: 'lime', pulse: true }, { do: 'highlight', target: 's3', colour: 'lime', at: 500 }],
    },
    {
      id: 'size', title: 'Choosing a size',
      caption: 'Small chunks match precisely but lose context; large chunks keep context but blur the match and use more of the context window. There is no universal best size: test several against real questions from your users.',
      actions: [{ do: 'highlight', target: ['s1', 's2', 's3'], colour: 'cyan' }],
    },
  ],
  transcript: 'Fixed-size, overlapping, structure-aware (recursive) and semantic chunking, small-to-big (parent document) retrieval and chunk metadata, as used in retrieval-augmented generation, explained in our own words. The policy document and sizes are fictional examples.',
  related: { tools: ['token-counter'], walkthroughs: ['rag-retrieval-augmented-generation', 'embeddings-vector-search', 'hybrid-search-reranking'] },
}
