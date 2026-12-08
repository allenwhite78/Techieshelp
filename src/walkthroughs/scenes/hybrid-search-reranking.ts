import type { Scene } from '../types'

/**
 * No. 154 (handoff part 2 §3.10): hybrid search for RAG: keyword (BM25) and vector search run side by side, their
 * rankings are fused (reciprocal rank fusion), and a cross-encoder reranker reorders the shortlist before the best
 * few go to the model. ArchiMate Application Components and Data Objects; the knowledge base is fictional.
 */
const B = { w: 220, h: 80 }
export const hybridSearchReranking: Scene = {
  slug: 'hybrid-search-reranking',
  title: 'Hybrid search and reranking',
  summary: 'Why RAG systems combine keyword and vector search: each finds what the other misses. See BM25 and embeddings run side by side, reciprocal rank fusion merge the lists, and a reranker pick the best few for the model.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'q', kind: 'archimate:business-actor', label: '“Windows Update fails with 0x80070005”', x: 20, y: 240, w: 230, h: 90 },
    { id: 'kw', kind: 'archimate:application-component', label: 'Keyword search (BM25)', x: 300, y: 80, ...B, hidden: true },
    { id: 'vec', kind: 'archimate:application-component', label: 'Vector search (embeddings)', x: 300, y: 410, ...B, hidden: true },
    { id: 'kwr', kind: 'archimate:data-object', label: 'Keyword top results', sublabel: '1. KB-221 “0x80070005” · 2. KB-090 …', x: 560, y: 80, w: 260, h: 80, hidden: true },
    { id: 'vr', kind: 'archimate:data-object', label: 'Vector top results', sublabel: '1. KB-118 “access denied when patching” · 2. KB-221', x: 560, y: 410, w: 260, h: 80, hidden: true },
    { id: 'fuse', kind: 'archimate:application-component', label: 'Fuse rankings (RRF)', x: 560, y: 245, w: 260, h: 80, hidden: true },
    { id: 'rr', kind: 'archimate:application-component', label: 'Reranker (cross-encoder)', x: 880, y: 245, w: 280, h: 80, hidden: true },
    { id: 'llm', kind: 'archimate:application-component', label: 'LLM: top 3 chunks in the prompt', x: 880, y: 440, w: 280, h: 80, hidden: true },
  ],
  edges: [
    { id: 'q-kw', from: 'q', to: 'kw', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 'q-vec', from: 'q', to: 'vec', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'kw-r', from: 'kw', to: 'kwr', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'vec-r', from: 'vec', to: 'vr', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'kwr-f', from: 'kwr', to: 'fuse', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'vr-f', from: 'vr', to: 'fuse', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'f-rr', from: 'fuse', to: 'rr', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'top 50', hidden: true },
    { id: 'rr-llm', from: 'rr', to: 'llm', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'top 3', hidden: true },
  ],
  steps: [
    {
      id: 'question', title: 'A question with an exact code',
      caption: 'A user asks why Windows Update fails with error 0x80070005. The knowledge base has an article quoting that exact code, and another, worded differently, about access-denied errors when patching.',
      actions: [{ do: 'highlight', target: 'q' }],
    },
    {
      id: 'keyword', title: 'Keyword search finds exact terms',
      caption: 'Keyword search, typically BM25, scores documents by the words they share with the query, weighting rare words higher. It is excellent at exact codes, product names and part numbers, but misses different wording.',
      actions: [{ do: 'show', target: ['kw', 'kwr'] }, { do: 'draw', edge: 'q-kw', at: 300 }, { do: 'draw', edge: 'kw-r', at: 600 }, { do: 'packet', edge: 'q-kw', label: 'terms', at: 900 }, { do: 'badge', target: 'kwr', text: 'Finds the exact code', tone: 'ok', at: 2000 }],
    },
    {
      id: 'vector', title: 'Vector search finds meaning',
      caption: 'Vector search compares embeddings, so it matches meaning: “access denied when patching” is close to the question even without the code. But embeddings blur exact strings, so it can rank the code article lower.',
      actions: [{ do: 'show', target: ['vec', 'vr'] }, { do: 'draw', edge: 'q-vec', at: 300 }, { do: 'draw', edge: 'vec-r', at: 600 }, { do: 'packet', edge: 'q-vec', label: 'embedding', colour: 'violet', at: 900 }, { do: 'badge', target: 'vr', text: 'Finds the meaning', tone: 'ok', at: 2000 }],
    },
    {
      id: 'fuse', title: 'Fuse the two rankings',
      caption: 'Their scores aren’t comparable, so hybrid search usually merges ranks instead. Reciprocal rank fusion gives each document 1 ÷ (k + rank) from each list and adds them up, so documents near the top of both lists win.',
      actions: [{ do: 'show', target: 'fuse' }, { do: 'draw', edge: 'kwr-f', at: 300 }, { do: 'draw', edge: 'vr-f', at: 300 }, { do: 'packet', edge: 'kwr-f', label: 'ranks', at: 700 }, { do: 'packet', edge: 'vr-f', label: 'ranks', at: 700 }, { do: 'badge', target: 'fuse', text: 'KB-221 first: high in both', tone: 'ok', at: 1700 }],
    },
    {
      id: 'rerank', title: 'Rerank the shortlist',
      caption: 'Fast retrieval is approximate. A reranker, often a cross-encoder model, reads the query and each shortlisted chunk together and scores how well the chunk answers it. That is slower, so it only reorders the top 50 or so.',
      actions: [{ do: 'show', target: 'rr' }, { do: 'draw', edge: 'f-rr', at: 300 }, { do: 'packet', edge: 'f-rr', label: 'top 50', at: 600 }, { do: 'highlight', target: 'rr', colour: 'violet', pulse: true, at: 1500 }],
    },
    {
      id: 'prompt', title: 'Only the best go to the model',
      caption: 'The top few chunks after reranking go into the prompt. Fewer, better chunks mean a shorter prompt, lower cost and less irrelevant text to distract the model.',
      actions: [{ do: 'show', target: 'llm' }, { do: 'draw', edge: 'rr-llm', at: 300 }, { do: 'packet', edge: 'rr-llm', label: 'top 3', colour: 'lime', at: 600 }],
    },
    {
      id: 'measure', title: 'Measure, don’t assume',
      caption: 'Check retrieval with a test set of real questions and known good answers, measuring whether the right chunk appears in the top results. Hybrid search and reranking usually help, but by how much depends on your content.',
      actions: [{ do: 'highlight', target: ['kw', 'vec', 'fuse', 'rr'], colour: 'cyan' }],
    },
  ],
  transcript: 'BM25 keyword search, embedding-based vector search, reciprocal rank fusion (Cormack, Clarke and Büttcher, 2009) and cross-encoder reranking, as used in hybrid retrieval for RAG, explained in our own words. 0x80070005 is the Windows “access denied” error code; the knowledge base articles are fictional.',
  related: { tools: ['token-counter'], walkthroughs: ['rag-chunking-strategies', 'embeddings-vector-search', 'rag-retrieval-augmented-generation'] },
}
