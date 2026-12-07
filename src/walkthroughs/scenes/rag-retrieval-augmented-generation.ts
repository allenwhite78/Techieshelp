import type { Scene } from '../types'

/**
 * Retrieval-augmented generation: offline indexing (chunk, embed, store with metadata and access labels) and
 * query time (embed the question with the same model, retrieve top-k, filter by the user's permissions,
 * optionally rerank, add the chunks to the prompt, generate an answer that cites its sources). Vendor-neutral.
 */
export const ragRetrievalAugmentedGeneration: Scene = {
  slug: 'rag-retrieval-augmented-generation',
  title: 'Retrieval-augmented generation (RAG)',
  summary: 'How a RAG assistant answers from your own documents: indexing them as embeddings, retrieving the most relevant passages for each question, and having the model answer from those with citations.',
  category: 'ai',
  notation: 'c4',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'docs', kind: 'c4:external', label: 'Policy documents', sublabel: 'intranet', x: 40, y: 40, w: 210, h: 110 },
    { id: 'indexer', kind: 'c4:container', label: 'Indexing pipeline', sublabel: 'split into chunks', x: 330, y: 40, w: 220, h: 110 },
    { id: 'embed', kind: 'c4:container', label: 'Embedding model', x: 620, y: 40, w: 220, h: 110 },
    { id: 'vdb', kind: 'c4:database', label: 'Vector index', sublabel: 'chunks + vectors + ACLs', x: 910, y: 30, w: 240, h: 130 },
    { id: 'user', kind: 'c4:person', label: 'Employee', x: 40, y: 380, w: 180, h: 150 },
    { id: 'app', kind: 'c4:container', label: 'Assistant app', sublabel: 'retrieve, then ask', x: 330, y: 400, w: 220, h: 110 },
    { id: 'llm', kind: 'c4:container', label: 'LLM', x: 910, y: 400, w: 240, h: 110 },
  ],
  edges: [
    { id: 'read', from: 'docs', to: 'indexer', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'emb1', from: 'indexer', to: 'embed', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'chunks' },
    { id: 'store', from: 'embed', to: 'vdb', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'vectors' },
    { id: 'ask', from: 'user', to: 'app', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'emb2', from: 'app', to: 'embed', kind: 'c4:rel', fromSide: 'top', toSide: 'bottom', offset: [-50, -30], route: [[390, 280], [700, 280]], hidden: true },
    { id: 'search', from: 'app', to: 'vdb', kind: 'c4:rel', fromSide: 'top', toSide: 'bottom', offset: [50, 0], route: [[490, 330], [1030, 330]], hidden: true },
    { id: 'gen', from: 'app', to: 'llm', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'why', title: 'Why RAG',
      caption: 'A language model only knows what it was trained on, which doesn’t include your company’s policies. Rather than retrain it, RAG looks up the relevant passages at question time and gives them to the model to answer from.',
      actions: [{ do: 'highlight', target: ['docs', 'llm'] }],
    },
    {
      id: 'chunk', title: 'Index: split documents into chunks',
      caption: 'Ahead of time, an indexing pipeline reads each document and splits it into chunks of a few hundred words, keeping the title, link and who is allowed to read it alongside each chunk.',
      actions: [{ do: 'packet', edge: 'read', label: 'documents' }, { do: 'badge', target: 'indexer', text: '1 doc → 18 chunks', tone: 'ok', at: 1200 }],
    },
    {
      id: 'embed', title: 'Index: embed and store',
      caption: 'Each chunk is turned into an embedding, a list of numbers that captures its meaning, and stored in a vector index with its text and metadata. Changed documents are re-indexed as they change.',
      actions: [{ do: 'packet', edge: 'emb1', label: 'chunks', count: 3 }, { do: 'packet', edge: 'store', label: 'vectors', count: 3, colour: 'violet', at: 1300 }],
    },
    {
      id: 'question', title: 'A question arrives',
      caption: 'An employee asks: “How many days can I carry over?” The app embeds the question with the same embedding model, so the question and the chunks can be compared.',
      actions: [{ do: 'packet', edge: 'ask', label: 'question' }, { do: 'draw', edge: 'emb2', at: 1000 }, { do: 'packet', edge: 'emb2', label: 'embed question', at: 1300 }],
    },
    {
      id: 'retrieve', title: 'Retrieve the closest passages',
      caption: 'The vector index returns the chunks closest in meaning, say the top five, filtered to documents this employee may read. Getting retrieval right matters more than anything else in RAG.',
      actions: [
        { do: 'draw', edge: 'search' }, { do: 'packet', edge: 'search', label: 'nearest 5, user’s ACL', at: 300 },
        { do: 'packet', edge: 'search', label: '5 chunks', reverse: true, colour: 'lime', at: 1800 },
      ],
    },
    {
      id: 'generate', title: 'Answer from the passages',
      caption: 'The app sends the model the question plus the retrieved chunks, with instructions to answer only from them and to say so if the answer isn’t there. The model writes an answer grounded in that text.',
      actions: [{ do: 'draw', edge: 'gen' }, { do: 'packet', edge: 'gen', label: 'question + 5 chunks', at: 300 }, { do: 'packet', edge: 'gen', label: 'answer', reverse: true, colour: 'lime', at: 1800 }],
    },
    {
      id: 'cite', title: 'Cite the sources',
      caption: 'The answer links to the policy sections it used, so the employee can check them. Citations make wrong answers easy to spot and build trust in right ones.',
      actions: [{ do: 'packet', edge: 'ask', label: '5 days, see Leave policy §4', reverse: true, colour: 'lime' }],
    },
    {
      id: 'pitfalls', title: 'Where RAG goes wrong',
      caption: 'Most failures are retrieval failures: chunks too big or too small, outdated documents, or permissions not applied so people see what they shouldn’t. Test with real questions and measure whether the right passages come back.',
      actions: [{ do: 'highlight', target: ['indexer', 'vdb'], colour: 'amber', pulse: true }],
    },
  ],
  related: { tools: ['token-counter'], articles: ['llm-tokens-context-window-explained'], walkthroughs: ['embeddings-vector-search', 'llm-request-flow'] },
}
