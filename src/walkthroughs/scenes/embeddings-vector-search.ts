import type { Scene } from '../types'

/**
 * Text embeddings and approximate nearest-neighbour search (for example an HNSW graph index), cosine
 * similarity, hybrid retrieval with BM25 keyword search fused by reciprocal rank fusion, and metadata filters.
 * Similarity scores are illustrative.
 */
export const embeddingsVectorSearch: Scene = {
  slug: 'embeddings-vector-search',
  title: 'Embeddings and vector search',
  summary: 'How embeddings turn text into numbers that capture meaning, how a vector index finds the closest matches to a query, and why hybrid search adds keywords back in.',
  category: 'ai',
  notation: 'c4',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'docs', kind: 'c4:external', label: 'Help articles', x: 40, y: 50, w: 220, h: 110 },
    { id: 'embed', kind: 'c4:container', label: 'Embedding model', sublabel: 'text → vector', x: 420, y: 50, w: 240, h: 110 },
    { id: 'index', kind: 'c4:database', label: 'Vector index', sublabel: 'approximate nearest neighbour', x: 860, y: 40, w: 280, h: 130 },
    { id: 'query', kind: 'c4:person', label: 'User query', x: 60, y: 370, w: 180, h: 150 },
    { id: 'kw', kind: 'c4:database', label: 'Keyword index', sublabel: 'BM25', x: 430, y: 440, w: 220, h: 130, hidden: true },
    { id: 'results', kind: 'c4:container', label: 'Ranked results', x: 880, y: 445, w: 240, h: 120 },
  ],
  edges: [
    { id: 'd-e', from: 'docs', to: 'embed', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'article text' },
    { id: 'e-i', from: 'embed', to: 'index', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'vectors' },
    { id: 'q-e', from: 'query', to: 'embed', kind: 'c4:rel', fromSide: 'right', toSide: 'bottom', offset: [-20, 0], route: [[540, 425]], hidden: true },
    { id: 'i-r', from: 'index', to: 'results', kind: 'c4:rel', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'top 3', hidden: true },
    { id: 'q-k', from: 'query', to: 'kw', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [20, 0], route: [[330, 465], [330, 505]], hidden: true },
    { id: 'k-r', from: 'kw', to: 'results', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'Keywords miss meaning',
      caption: 'A user types “can’t get into my account”. The article that helps is titled “Reset your password”. They share no words, so keyword search finds nothing useful. Embeddings search by meaning instead.',
      actions: [{ do: 'highlight', target: ['query', 'docs'] }],
    },
    {
      id: 'embedding', title: 'What an embedding is',
      caption: 'An embedding model turns a piece of text into a list of hundreds or thousands of numbers, a point in a space where texts with similar meaning land close together, even when they use different words.',
      actions: [{ do: 'highlight', target: 'embed', pulse: true }, { do: 'badge', target: 'embed', text: '[0.12, −0.48, 0.91, …]', tone: 'ok', at: 500 }],
    },
    {
      id: 'index', title: 'Embed and index every article',
      caption: 'Each article, or each chunk of a long one, is embedded and stored in a vector index with its ID and metadata. This happens once up front, then again whenever an article changes.',
      actions: [{ do: 'packet', edge: 'd-e', label: 'text', count: 3 }, { do: 'packet', edge: 'e-i', label: 'vectors', count: 3, colour: 'violet', at: 1400 }],
    },
    {
      id: 'query', title: 'Embed the query the same way',
      caption: 'At search time the query is embedded with the same model. Vectors from different models live in different spaces and can’t be compared, so changing models means re-embedding everything.',
      actions: [{ do: 'draw', edge: 'q-e' }, { do: 'packet', edge: 'q-e', label: '“can’t get into my account”', at: 300 }, { do: 'packet', edge: 'e-i', label: 'query vector', colour: 'cyan', at: 1600 }],
    },
    {
      id: 'nearest', title: 'Find the nearest neighbours',
      caption: 'The index finds the stored vectors closest to the query, usually by cosine similarity. Checking every vector would be slow, so indexes such as HNSW search approximately: much faster, very occasionally missing a match.',
      actions: [{ do: 'highlight', target: 'index', pulse: true }, { do: 'draw', edge: 'i-r', at: 600 }, { do: 'packet', edge: 'i-r', label: 'nearest', colour: 'lime', at: 900 }],
    },
    {
      id: 'ranked', title: 'Ranked by similarity',
      caption: 'Results come back ranked: “Reset your password” 0.82, “Unlock a locked account” 0.79, “Set up MFA” 0.64. The top match shares no words with the query, which is exactly the point.',
      actions: [{ do: 'badge', target: 'results', text: '1. Reset your password 0.82', tone: 'ok', sticky: true }],
    },
    {
      id: 'hybrid', title: 'Hybrid search: add keywords back',
      caption: 'Embeddings are weak on exact strings such as error codes and product names, like 0x80070005. Hybrid search runs a keyword search too and merges both ranked lists, for example with reciprocal rank fusion.',
      actions: [
        { do: 'show', target: 'kw' }, { do: 'draw', edge: 'q-k', at: 300 }, { do: 'packet', edge: 'q-k', label: '0x80070005', colour: 'amber', at: 600 },
        { do: 'draw', edge: 'k-r', at: 1700 }, { do: 'packet', edge: 'k-r', label: 'keyword hits', colour: 'amber', at: 2000 },
      ],
    },
    {
      id: 'practical', title: 'In practice',
      caption: 'Filter by metadata such as language, product or permissions before ranking. Measure quality with real queries. Embeddings power semantic search, recommendations, duplicate detection and the retrieval step of RAG.',
      actions: [{ do: 'highlight', target: ['index', 'kw', 'results'], colour: 'lime' }],
    },
  ],
  related: { tools: ['token-counter'], articles: [], walkthroughs: ['rag-retrieval-augmented-generation', 'llm-request-flow'] },
}
