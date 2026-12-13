import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 5: Open WebUI retrieves chunks from a Knowledge base embedded with Ollama's nomic-embed-text and puts them before the question for the local chat model. Network notation. */
export const privateRagScene: Scene = {
  slug: 'guide-private-rag',
  title: 'Private RAG with Open WebUI and Ollama',
  summary: 'Documents uploaded to a Knowledge base are split into chunks and embedded locally by nomic-embed-text through Ollama. When a user asks a question with #, Open WebUI finds the closest chunks, puts them before the question, and the local chat model answers with citations. Nothing leaves the server.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [{ id: 'host', kind: 'trust-boundary', label: '{{serverName}}', x: 300, y: 30, w: 820, h: 420 }],
  nodes: [
    { id: 'user', kind: 'net:user', label: 'Team member', sublabel: '# {{kbName}}', x: 30, y: 180, w: 220, h: 104 },
    { id: 'webui', kind: 'net:server', label: 'Open WebUI', sublabel: 'retrieval · citations', x: 360, y: 180, w: 220, h: 104 },
    { id: 'kb', kind: 'net:database', label: 'Knowledge base', sublabel: 'chunks + embeddings', x: 640, y: 320, w: 220, h: 104 },
    { id: 'ollama', kind: 'net:server', label: 'Ollama', sublabel: '{{model}} · nomic-embed-text', x: 860, y: 70, w: 240, h: 104 },
  ],
  edges: [
    { id: 'user-webui', from: 'user', to: 'webui', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'question' },
    { id: 'webui-kb', from: 'webui', to: 'kb', kind: 'net:flow', fromSide: 'bottom', toSide: 'left', route: [[470, 372]], text: 'find chunks' },
    { id: 'webui-ollama', from: 'webui', to: 'ollama', kind: 'net:flow', fromSide: 'top', toSide: 'left', route: [[470, 122]], text: 'chunks + question' },
  ],
  steps: [
    { id: 'retrieve', title: 'Find the relevant chunks', caption: 'Open WebUI embeds the question and finds the closest chunks in the Knowledge base.', actions: [{ do: 'packet', edge: 'user-webui', label: 'question', at: 200 }, { do: 'packet', edge: 'webui-kb', label: 'search', at: 900 }] },
    { id: 'answer', title: 'Answer from them, with citations', caption: 'The chunks go in front of the question to the local chat model, and the answer shows which documents it used.', actions: [{ do: 'packet', edge: 'webui-ollama', label: 'prompt', at: 300 }, { do: 'badge', target: 'webui', text: 'cited', tone: 'ok', at: 1300 }] },
  ],
  related: { walkthroughs: ['rag-retrieval-augmented-generation'] },
}
