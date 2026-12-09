import type { Edge, Node, Scene } from '../types'

/**
 * No. 155 (handoff part 2 §3.10): searching an HNSW (Hierarchical Navigable Small World) vector index. Greedy hops on
 * sparse upper layers, a drop to each layer below, a wider search on the bottom layer, then insertion and the tuning
 * knobs. ArchiMate Data Objects in Groupings, one per layer; the vectors are fictional knowledge base articles.
 */
const XS = { A: 240, B: 358, C: 476, D: 594, E: 712, F: 830, G: 948, H: 1066 } as const
type K = keyof typeof XS
const LAYERS: { n: number; y: number; keys: K[] }[] = [
  { n: 2, y: 75, keys: ['A', 'F'] },
  { n: 1, y: 235, keys: ['A', 'C', 'F', 'H'] },
  { n: 0, y: 395, keys: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] },
]
const nodes: Node[] = [
  { id: 'q', kind: 'archimate:data-object', label: 'Query embedding', sublabel: '“VPN drops every hour”', x: 20, y: 225, w: 180, h: 100 },
  ...LAYERS.flatMap((l) => l.keys.map((k): Node => ({ id: `${k.toLowerCase()}${l.n}`, kind: 'archimate:data-object', label: k, x: XS[k], y: l.y, w: 96, h: 50 }))),
]
const link = (a: string, b: string): Edge => ({ id: `${a}-${b}`, from: a, to: b, kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight' })
const edges: Edge[] = [
  link('a2', 'f2'),
  link('a1', 'c1'), link('c1', 'f1'), link('f1', 'h1'),
  link('a0', 'b0'), link('b0', 'c0'), link('c0', 'd0'), link('d0', 'e0'), link('e0', 'f0'), link('f0', 'g0'), link('g0', 'h0'),
  { id: 'q-a2', from: 'q', to: 'a2', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', text: 'entry point', hidden: true },
  { id: 'f2-f1', from: 'f2', to: 'f1', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  { id: 'h1-h0', from: 'h1', to: 'h0', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
]

export const hnswVectorIndex: Scene = {
  slug: 'hnsw-vector-index',
  title: 'Vector index (HNSW) search',
  summary: 'How a vector database finds the nearest embeddings without comparing every one: HNSW’s layered graph, greedy hops from the sparse top layer down, a wider search at the bottom, and the settings that trade speed for recall.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 500 },
  groups: [
    { id: 'l2', kind: 'archimate:grouping', label: 'Layer 2: a few long-range links', x: 220, y: 30, w: 960, h: 120 },
    { id: 'l1', kind: 'archimate:grouping', label: 'Layer 1', x: 220, y: 190, w: 960, h: 120 },
    { id: 'l0', kind: 'archimate:grouping', label: 'Layer 0: every vector, short links', x: 220, y: 350, w: 960, h: 120 },
  ],
  nodes,
  edges,
  steps: [
    {
      id: 'problem', title: 'Comparing everything is too slow',
      caption: 'A knowledge base of millions of chunks has millions of embeddings. Comparing the query with every one (exact search) gets slow and costly. An approximate nearest neighbour index such as HNSW visits only a small fraction.',
      actions: [{ do: 'highlight', target: 'q', colour: 'violet' }],
    },
    {
      id: 'layers', title: 'A graph in layers',
      caption: 'HNSW links each vector to a few near neighbours. Every vector is on layer 0; each layer above holds a random, smaller subset with longer links, like an express road network over local streets.',
      actions: [{ do: 'highlight', target: ['a2', 'f2'], colour: 'cyan' }, { do: 'highlight', target: ['a1', 'c1', 'f1', 'h1'], colour: 'blue', at: 800 }],
    },
    {
      id: 'top', title: 'Start at the top, hop greedily',
      caption: 'Search starts at a fixed entry point on the top layer. It moves to whichever neighbour is closer to the query and stops when no neighbour is closer. Here F beats A in one long hop.',
      actions: [{ do: 'draw', edge: 'q-a2' }, { do: 'packet', edge: 'q-a2', label: 'query', colour: 'violet', at: 300 }, { do: 'packet', edge: 'a2-f2', label: 'closer', at: 1300 }, { do: 'highlight', target: 'f2', colour: 'lime', at: 2100 }],
    },
    {
      id: 'down', title: 'Drop a layer and repeat',
      caption: 'The best node becomes the starting point one layer down, where links are shorter. From F, H is closer to the query, so the search moves there, then drops again.',
      actions: [{ do: 'draw', edge: 'f2-f1' }, { do: 'packet', edge: 'f2-f1', at: 300 }, { do: 'packet', edge: 'f1-h1', label: 'closer', at: 1100 }, { do: 'draw', edge: 'h1-h0', at: 1900 }, { do: 'packet', edge: 'h1-h0', at: 2100 }],
    },
    {
      id: 'bottom', title: 'Search wider on the bottom layer',
      caption: 'On layer 0 the search keeps a list of the best candidates (its size is efSearch) and explores their neighbours, so one wrong turn doesn’t lose the answer. G turns out to be the nearest.',
      actions: [{ do: 'packet', edge: 'g0-h0', label: 'check', reverse: true }, { do: 'highlight', target: ['f0', 'g0', 'h0'], colour: 'lime', at: 900 }, { do: 'badge', target: 'g0', text: 'Nearest match', tone: 'ok', sticky: true, at: 1600 }],
    },
    {
      id: 'result', title: 'Return the top k',
      caption: 'The best k candidates go back to the application, here G, H and F, for a RAG prompt or a “related articles” list. It only had to look at a few vectors; in a large index it is a tiny share of the total.',
      actions: [{ do: 'dim', except: ['q', 'f0', 'g0', 'h0'] }],
    },
    {
      id: 'insert', title: 'How vectors get in',
      caption: 'Each new vector is given a random top layer, with each higher layer less likely. It is linked to its nearest neighbours on every layer it reaches, found with the same search. That is why building an index takes time and memory.',
      actions: [{ do: 'highlight', target: ['c1', 'c0'], colour: 'amber', pulse: true }, { do: 'badge', target: 'c1', text: 'Also on layer 1', at: 900 }],
    },
    {
      id: 'tune', title: 'Speed, recall and memory',
      caption: 'M sets links per vector, efConstruction the effort while building, efSearch the effort per query. Higher values find the true nearest more often (recall) but cost memory and time. Measure recall on your data.',
      actions: [{ do: 'highlight', target: ['l0', 'l1', 'l2'], colour: 'cyan' }],
    },
  ],
  transcript: 'Hierarchical Navigable Small World graphs as described by Malkov and Yashunin (“Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs”, arXiv 2016, IEEE TPAMI 2020), with the parameter names M, efConstruction and efSearch used by common libraries, explained in our own words. Distances are illustrative.',
  related: { tools: ['semantic-search-playground', 'rag-planner'], articles: ['how-rag-retrieval-works', 'rag-chunk-size-embeddings-cost'], walkthroughs: ['embeddings-vector-search', 'hybrid-search-reranking', 'rag-retrieval-augmented-generation'] },
}
