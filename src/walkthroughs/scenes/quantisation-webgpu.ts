import type { Scene } from '../types'

/**
 * No. 162 (handoff part 2 §3.10): quantisation and running models in the browser with WebGPU. Weight size by
 * precision, the quality trade-off, a one-off download into the browser cache, a WebGPU runtime, data staying on the
 * device, and the limits; links to the site's own on-device AI tools. ArchiMate application, technology and data
 * elements; sizes are approximate.
 */
const B = { w: 220, h: 90 }
export const quantisationWebgpu: Scene = {
  slug: 'quantisation-webgpu',
  title: 'Quantisation and models in the browser with WebGPU',
  summary: 'How a language model shrinks enough to run in a web page: storing weights in fewer bits, what that costs in quality, downloading and caching the model once, running it on the GPU through WebGPU, and keeping your data on your device.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  groups: [{ id: 'browser', kind: 'archimate:grouping', label: 'Your browser tab', x: 540, y: 20, w: 640, h: 540, hidden: true }],
  nodes: [
    { id: 'model', kind: 'archimate:artifact', label: '7B model at 32-bit', sublabel: '7 billion × 4 bytes ≈ 28 GB', x: 20, y: 60, ...B },
    { id: 'host', kind: 'archimate:node', label: 'Model host or CDN', x: 290, y: 60, w: 200, h: 90, hidden: true },
    { id: 'cache', kind: 'archimate:data-object', label: 'Browser cache', sublabel: 'downloaded once', x: 570, y: 60, ...B, hidden: true },
    { id: 'rt', kind: 'archimate:application-component', label: 'In-browser runtime', sublabel: 'e.g. WebLLM, Transformers.js', x: 570, y: 250, ...B, hidden: true },
    { id: 'gpuapi', kind: 'archimate:system-software', label: 'WebGPU', x: 900, y: 250, w: 250, h: 90, hidden: true },
    { id: 'gpu', kind: 'archimate:device', label: 'Your laptop’s GPU', x: 900, y: 440, w: 250, h: 90, hidden: true },
    { id: 'input', kind: 'archimate:business-object', label: 'Your pasted log', x: 570, y: 440, ...B, hidden: true },
  ],
  edges: [
    { id: 'm-h', from: 'model', to: 'host', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'h-c', from: 'host', to: 'cache', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'c-r', from: 'cache', to: 'rt', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'r-g', from: 'rt', to: 'gpuapi', kind: 'archimate:serving', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'g-d', from: 'gpuapi', to: 'gpu', kind: 'archimate:realization', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'i-r', from: 'input', to: 'rt', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'size', title: 'Models are mostly numbers',
      caption: 'A model’s weights are billions of numbers. At 32 bits (4 bytes) each, a 7-billion-parameter model needs about 28 GB, and the GPU must hold it all, plus working memory for the conversation.',
      actions: [{ do: 'highlight', target: 'model', colour: 'amber' }, { do: 'badge', target: 'model', text: 'Too big for a laptop', tone: 'fail', at: 800 }],
    },
    {
      id: 'fp16', title: 'Fewer bits per weight',
      caption: 'Quantisation stores each weight in fewer bits. Most models are already shared at 16-bit, halving the size to about 14 GB. 8-bit halves it again to about 7 GB.',
      actions: [{ do: 'morph', target: 'model', to: { label: '7B model at 16-bit', sublabel: '7 billion × 2 bytes ≈ 14 GB' } }, { do: 'morph', target: 'model', to: { label: '7B model at 8-bit', sublabel: '7 billion × 1 byte ≈ 7 GB' }, at: 1500 }],
    },
    {
      id: 'q4', title: '4-bit, and the trade-off',
      caption: 'At 4 bits the weights take about 3.5 GB. Each step down loses some precision: usually little at 8-bit, more at 4-bit and below. Check answers on your own tasks; a smaller model may beat a heavily squeezed bigger one.',
      actions: [{ do: 'morph', target: 'model', to: { label: '7B model at 4-bit', sublabel: '7 billion × ½ byte ≈ 3.5 GB' } }, { do: 'badge', target: 'model', text: 'Some quality loss', tone: 'warn', at: 900 }],
    },
    {
      id: 'download', title: 'Download once, then cache',
      caption: 'Browser AI tools usually use small models, often 0.5 to 3 billion parameters at 4-bit, so under 2 GB. The page downloads the weights once and the browser keeps them, so the next visit starts quickly.',
      actions: [{ do: 'morph', target: 'model', to: { label: '1.5B model at 4-bit', sublabel: '≈ 1 GB' } }, { do: 'show', target: ['browser', 'host', 'cache'], at: 300 }, { do: 'draw', edge: 'm-h', at: 600 }, { do: 'draw', edge: 'h-c', at: 900 }, { do: 'packet', edge: 'h-c', label: 'weights', at: 1200 }],
    },
    {
      id: 'webgpu', title: 'WebGPU runs it on the GPU',
      caption: 'WebGPU is a browser API that lets a page run compute work on the device’s graphics chip. A runtime such as WebLLM or Transformers.js loads the weights and does the maths there.',
      actions: [{ do: 'show', target: ['rt', 'gpuapi', 'gpu'] }, { do: 'draw', edge: 'c-r', at: 300 }, { do: 'draw', edge: 'r-g', at: 600 }, { do: 'draw', edge: 'g-d', at: 900 }, { do: 'packet', edge: 'c-r', at: 1000 }, { do: 'packet', edge: 'g-d', label: 'compute', colour: 'violet', at: 1500 }],
    },
    {
      id: 'private', title: 'Your data stays on your device',
      caption: 'You paste a log and the model reads it in the browser tab. The text is never sent to a server, which is the point of on-device tools for logs, configs and recordings you shouldn’t upload.',
      actions: [{ do: 'show', target: 'input' }, { do: 'draw', edge: 'i-r', at: 300 }, { do: 'packet', edge: 'i-r', label: 'log', colour: 'lime', at: 600 }, { do: 'badge', target: 'input', text: 'Never uploaded', tone: 'ok', sticky: true, at: 1400 }],
    },
    {
      id: 'limits', title: 'The limits',
      caption: 'The first download is large, speed depends on your GPU, and older browsers and devices may lack WebGPU. Small models are good at summarising and explaining, but not as capable as large hosted ones.',
      actions: [{ do: 'highlight', target: ['cache', 'gpu'], colour: 'amber' }],
    },
  ],
  transcript: 'Weight sizes are parameters × bytes per weight (4 bytes at 32-bit, 2 at 16-bit, 1 at 8-bit, ½ at 4-bit), before overhead and the memory used for the context. WebGPU is the W3C GPU API for the web; WebLLM (MLC) and Transformers.js (Hugging Face) are open-source runtimes that can use it. Explained in our own words; sizes are approximate.',
  related: { tools: ['local-log-explainer', 'local-speech-to-text', 'llm-vram-calculator'], articles: ['llm-vram-requirements-local-models', 'small-local-ai-models-for-log-analysis'], walkthroughs: ['lora-fine-tuning', 'tokenisation-context-window', 'llm-request-flow'] },
}
