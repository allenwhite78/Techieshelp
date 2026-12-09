import type { Scene } from '../types'

/**
 * No. 156 (handoff part 2 §3.10): GraphRAG. Indexing (chunks → LLM-extracted entities and relationships → knowledge
 * graph → communities → community summaries), then a global question answered by map-reduce over the summaries, and a
 * local question answered from an entity's neighbourhood. ArchiMate application and data elements; the documents are
 * fictional Contoso incident reports.
 */
const B = { w: 200, h: 80 }
export const graphrag: Scene = {
  slug: 'graphrag',
  title: 'GraphRAG',
  summary: 'Plain RAG struggles with questions about a whole collection. GraphRAG has a model build a knowledge graph of entities and relationships, groups it into communities, summarises each, and answers big-picture questions from the summaries.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 540 },
  nodes: [
    { id: 'docs', kind: 'archimate:business-object', label: '400 incident reports', sublabel: 'Contoso, 2024–2026', x: 20, y: 60, ...B },
    { id: 'chunks', kind: 'archimate:data-object', label: 'Text chunks', x: 250, y: 60, ...B, hidden: true },
    { id: 'extract', kind: 'archimate:application-function', label: 'LLM extracts entities and relationships', x: 480, y: 60, ...B, hidden: true },
    { id: 'graph', kind: 'archimate:data-object', label: 'Knowledge graph', sublabel: 'VPN gateway —affects→ Leeds office', x: 710, y: 60, ...B, hidden: true },
    { id: 'comm', kind: 'archimate:application-function', label: 'Community detection (Leiden)', x: 940, y: 60, ...B, hidden: true },
    { id: 'sums', kind: 'archimate:data-object', label: 'Community summaries', sublabel: '“Network outages cluster…”', x: 940, y: 230, ...B, hidden: true },
    { id: 'q', kind: 'archimate:business-actor', label: '“What are the main themes in our incidents?”', x: 20, y: 420, w: 200, h: 90 },
    { id: 'map', kind: 'archimate:application-process', label: 'Map: a partial answer per summary', x: 480, y: 425, ...B, hidden: true },
    { id: 'reduce', kind: 'archimate:application-process', label: 'Reduce: combine the best points', x: 710, y: 425, ...B, hidden: true },
    { id: 'ans', kind: 'archimate:data-object', label: 'Answer: themes, with sources', x: 940, y: 425, ...B, hidden: true },
  ],
  edges: [
    { id: 'd-c', from: 'docs', to: 'chunks', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'c-x', from: 'chunks', to: 'extract', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'x-g', from: 'extract', to: 'graph', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'g-m', from: 'graph', to: 'comm', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'm-s', from: 'comm', to: 'sums', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'q-map', from: 'q', to: 'map', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 's-map', from: 'sums', to: 'map', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', hidden: true },
    { id: 'map-r', from: 'map', to: 'reduce', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'r-a', from: 'reduce', to: 'ans', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'q-g', from: 'q', to: 'graph', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', text: 'local question', hidden: true },
  ],
  steps: [
    {
      id: 'gap', title: 'Where plain RAG falls short',
      caption: 'Plain RAG retrieves the few chunks most similar to a question. That works for “how do I reset the VPN?” but not for “what are the main themes across all our incidents?”: no single chunk holds the answer.',
      actions: [{ do: 'highlight', target: ['docs', 'q'], colour: 'amber' }],
    },
    {
      id: 'extract', title: 'Extract entities and relationships',
      caption: 'At indexing time a language model reads every chunk and lists the entities (systems, sites, teams, suppliers) and how they relate, with a short description of each.',
      actions: [{ do: 'show', target: ['chunks', 'extract'] }, { do: 'draw', edge: 'd-c', at: 300 }, { do: 'draw', edge: 'c-x', at: 600 }, { do: 'packet', edge: 'c-x', label: 'chunk', at: 900 }],
    },
    {
      id: 'graph', title: 'Build a knowledge graph',
      caption: 'The extractions are merged into one graph: the same VPN gateway named in 30 reports becomes one node, linked to the offices, changes and suppliers it was involved with.',
      actions: [{ do: 'show', target: 'graph' }, { do: 'draw', edge: 'x-g', at: 300 }, { do: 'packet', edge: 'x-g', label: 'entities', colour: 'violet', at: 600 }],
    },
    {
      id: 'communities', title: 'Find communities',
      caption: 'A community detection algorithm (the original work uses Leiden) groups closely connected entities, at several levels of detail: for example everything around remote access, or around the payroll system.',
      actions: [{ do: 'show', target: 'comm' }, { do: 'draw', edge: 'g-m', at: 300 }, { do: 'packet', edge: 'g-m', at: 600 }],
    },
    {
      id: 'summaries', title: 'Summarise each community',
      caption: 'The model writes a summary report for each community. This is the expensive part: indexing makes many model calls, so it costs far more than embedding chunks for plain RAG.',
      actions: [{ do: 'show', target: 'sums' }, { do: 'draw', edge: 'm-s', at: 300 }, { do: 'packet', edge: 'm-s', label: 'summaries', at: 600 }, { do: 'badge', target: 'sums', text: 'Costly to build', tone: 'warn', at: 1600 }],
    },
    {
      id: 'map', title: 'Global question: map',
      caption: 'For a whole-collection question, each community summary is given to the model with the question, and it writes a partial answer with a helpfulness score.',
      actions: [{ do: 'show', target: 'map' }, { do: 'draw', edge: 'q-map', at: 300 }, { do: 'draw', edge: 's-map', at: 300 }, { do: 'packet', edge: 's-map', label: 'summaries', at: 700 }, { do: 'packet', edge: 'q-map', label: 'question', colour: 'violet', at: 700 }],
    },
    {
      id: 'reduce', title: 'Global question: reduce',
      caption: 'The most helpful partial answers are combined into one answer: here, recurring themes such as remote-access outages after changes, with the communities and reports behind each.',
      actions: [{ do: 'show', target: ['reduce', 'ans'] }, { do: 'draw', edge: 'map-r', at: 300 }, { do: 'draw', edge: 'r-a', at: 600 }, { do: 'packet', edge: 'map-r', at: 700 }, { do: 'packet', edge: 'r-a', label: 'answer', colour: 'lime', at: 1300 }],
    },
    {
      id: 'local', title: 'Local questions use the graph',
      caption: 'A question about one thing, such as “what has the Leeds VPN gateway been involved in?”, starts from that entity and gathers its neighbours, relationships and source chunks instead.',
      actions: [{ do: 'morph', target: 'q', to: { label: '“What has the Leeds VPN gateway been involved in?”' } }, { do: 'draw', edge: 'q-g', at: 300 }, { do: 'packet', edge: 'q-g', label: 'entity', colour: 'violet', at: 600 }],
    },
    {
      id: 'when', title: 'When it’s worth it',
      caption: 'GraphRAG suits big-picture questions over a large, connected collection. For look-up questions plain or hybrid RAG is cheaper and often as good. Try both on real questions before paying for graph indexing.',
      actions: [{ do: 'highlight', target: ['graph', 'sums'], colour: 'cyan' }],
    },
  ],
  transcript: 'GraphRAG as described by Microsoft Research in “From Local to Global: A Graph RAG Approach to Query-Focused Summarization” (Edge et al., 2024): LLM-extracted entity and relationship graph, Leiden community detection, community summaries, and map-reduce global search, plus local search from entities, explained in our own words. Contoso and its incident reports are fictional.',
  related: { tools: ['rag-planner', 'semantic-search-playground'], articles: ['how-rag-retrieval-works'], walkthroughs: ['rag-retrieval-augmented-generation', 'hybrid-search-reranking', 'rag-chunking-strategies'] },
}
