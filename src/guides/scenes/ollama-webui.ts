import type { Scene } from '../../walkthroughs/types'

/** Linux wave batch 2: Open WebUI and Ollama in one Compose project; Ollama is only on the Compose network, Open WebUI only on 127.0.0.1 behind a proxy or Tailscale. Network notation. */
export const ollamaWebuiScene: Scene = {
  slug: 'guide-ollama-webui',
  title: 'Ollama and Open WebUI on your own server',
  summary: 'Users reach Open WebUI through a reverse proxy or the tailnet. Open WebUI listens on 127.0.0.1 and talks to Ollama over the private Compose network; Ollama publishes no port, keeps its models in a volume and can use the server’s GPU. Prompts and chats stay on the server.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1150, h: 480 },
  groups: [
    { id: 'host', kind: 'trust-boundary', label: '{{serverName}}', x: 300, y: 30, w: 830, h: 420 },
    { id: 'compose', kind: 'trust-boundary', label: 'Compose network', x: 560, y: 120, w: 550, h: 220 },
  ],
  nodes: [
    { id: 'users', kind: 'net:user', label: 'Your team', sublabel: 'https://{{chatHost}}', x: 30, y: 180, w: 220, h: 104 },
    { id: 'proxy', kind: 'net:firewall', label: 'Caddy or Tailscale', sublabel: '→ 127.0.0.1:{{webPort}}', x: 330, y: 180, w: 190, h: 104 },
    { id: 'webui', kind: 'net:server', label: 'Open WebUI', sublabel: 'accounts · chats', x: 600, y: 180, w: 200, h: 104 },
    { id: 'ollama', kind: 'net:server', label: 'Ollama', sublabel: '{{model}} · no published port', x: 870, y: 180, w: 220, h: 104 },
    { id: 'gpu', kind: 'net:server', label: 'GPU (optional)', sublabel: 'NVIDIA Container Toolkit', x: 870, y: 330, w: 220, h: 104, hidden: true },
  ],
  edges: [
    { id: 'u-p', from: 'users', to: 'proxy', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'HTTPS' },
    { id: 'p-w', from: 'proxy', to: 'webui', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'w-o', from: 'webui', to: 'ollama', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: ':11434' },
    { id: 'o-g', from: 'ollama', to: 'gpu', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    { id: 'chat', title: 'A private chat', caption: 'Users sign in to Open WebUI through the proxy or tailnet; Open WebUI sends the prompt to Ollama over the Compose network.', actions: [{ do: 'packet', edge: 'u-p', label: 'prompt', at: 200 }, { do: 'packet', edge: 'p-w', label: 'prompt', at: 900 }, { do: 'packet', edge: 'w-o', label: 'prompt', at: 1600 }, { do: 'packet', edge: 'w-o', label: 'reply', reverse: true, colour: 'lime', at: 2600 }] },
    { id: 'gpu', title: 'Faster on a GPU', caption: 'With the GPU override, Ollama runs models on the server’s NVIDIA card.', actions: [{ do: 'show', target: ['gpu', 'o-g'] }] },
    { id: 'closed', title: 'Ollama stays private', caption: 'Ollama publishes no port and Open WebUI listens on 127.0.0.1, so neither is reachable from the network directly.', actions: [{ do: 'badge', target: 'ollama', text: 'no port', tone: 'ok', sticky: true }, { do: 'badge', target: 'webui', text: '127.0.0.1', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['llm-request-flow'] },
}
