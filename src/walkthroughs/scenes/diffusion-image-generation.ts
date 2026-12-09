import type { Scene } from '../types'

/**
 * No. 164 (handoff part 2 §3.10): how diffusion image generation works. Training by adding noise and learning to
 * predict it; generation from random noise in a latent space, steered by a text encoder, denoised step by step with
 * guidance, then decoded to pixels. Ho et al. (2020), Rombach et al. (2022), Ho and Salimans (2022). ArchiMate
 * application and data elements; the prompt is fictional.
 */
const B = { w: 210, h: 90 }
export const diffusionImageGeneration: Scene = {
  slug: 'diffusion-image-generation',
  title: 'How diffusion image generation works',
  summary: 'How text-to-image models make pictures from noise: learning to remove noise in training, starting from random noise, a text encoder steering each step, denoising over many steps with guidance, and decoding to pixels.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'timg', kind: 'archimate:data-object', label: 'Training image and caption', x: 20, y: 50, ...B },
    { id: 'noise', kind: 'archimate:application-function', label: 'Add noise (random amount)', x: 290, y: 50, ...B },
    { id: 'den', kind: 'archimate:application-component', label: 'Denoiser', sublabel: 'U-Net or transformer', x: 560, y: 250, w: 230, h: 100 },
    { id: 'prompt', kind: 'archimate:business-actor', label: '“A lighthouse at dusk, watercolour”', x: 20, y: 255, ...B, hidden: true },
    { id: 'enc', kind: 'archimate:application-component', label: 'Text encoder', sublabel: 'e.g. CLIP', x: 290, y: 255, ...B, hidden: true },
    { id: 'seed', kind: 'archimate:data-object', label: 'Random noise', sublabel: 'seed 42, in latent space', x: 290, y: 450, ...B, hidden: true },
    { id: 'lat', kind: 'archimate:data-object', label: 'Latent: pure noise', sublabel: 'step 0 of 30', x: 560, y: 450, w: 230, h: 90, hidden: true },
    { id: 'dec', kind: 'archimate:application-component', label: 'Decoder (VAE)', x: 860, y: 450, w: 140, h: 90, hidden: true },
    { id: 'img', kind: 'archimate:data-object', label: 'Image', sublabel: '1024 × 1024 pixels', x: 1040, y: 450, w: 140, h: 90, hidden: true },
  ],
  edges: [
    { id: 't-n', from: 'timg', to: 'noise', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'n-d', from: 'noise', to: 'den', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', text: 'noisy image' },
    { id: 'p-e', from: 'prompt', to: 'enc', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-d', from: 'enc', to: 'den', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'embeddings', hidden: true },
    { id: 's-l', from: 'seed', to: 'lat', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'l-d', from: 'lat', to: 'den', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: -40, route: 'straight', hidden: true },
    { id: 'd-l', from: 'den', to: 'lat', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', offset: 40, route: 'straight', hidden: true },
    { id: 'l-dec', from: 'lat', to: 'dec', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'dec-i', from: 'dec', to: 'img', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'train', title: 'Training: add noise',
      caption: 'Training takes an image with its caption and adds a random amount of noise, from a little grain to almost pure static.',
      actions: [{ do: 'packet', edge: 't-n', label: 'image' }, { do: 'packet', edge: 'n-d', label: 'noisy', at: 900 }],
    },
    {
      id: 'learn', title: 'Learn to predict the noise',
      caption: 'The denoiser is asked what noise was added, given the noisy image and the caption. Repeated over a vast number of images, it learns what images look like and how words relate to them.',
      actions: [{ do: 'highlight', target: 'den', colour: 'violet', pulse: true }, { do: 'badge', target: 'den', text: 'Predicts the noise', at: 900 }],
    },
    {
      id: 'start', title: 'Generation starts from noise',
      caption: 'To make a new image, start from pure random noise. Most current models work in a compressed latent space rather than on pixels, which makes each step much cheaper. The seed fixes which noise you start from.',
      actions: [{ do: 'hide', target: ['timg', 'noise', 't-n', 'n-d'] }, { do: 'show', target: ['seed', 'lat'], at: 300 }, { do: 'draw', edge: 's-l', at: 600 }, { do: 'packet', edge: 's-l', label: 'noise', at: 900 }],
    },
    {
      id: 'text', title: 'The prompt steers each step',
      caption: 'A text encoder turns the prompt into embeddings. The denoiser reads them at every step, usually through cross-attention, so the noise it removes pushes the image towards the description.',
      actions: [{ do: 'show', target: ['prompt', 'enc'] }, { do: 'draw', edge: 'p-e', at: 300 }, { do: 'draw', edge: 'e-d', at: 600 }, { do: 'packet', edge: 'p-e', label: 'prompt', at: 700 }, { do: 'packet', edge: 'e-d', label: 'embeddings', colour: 'violet', at: 1300 }],
    },
    {
      id: 'denoise', title: 'Remove noise, step by step',
      caption: 'Each step, the denoiser predicts the noise in the current latent and a little is removed. Shapes appear first, then detail. Typical settings use 20 to 50 steps; fewer is faster but rougher.',
      actions: [{ do: 'draw', edge: 'l-d' }, { do: 'draw', edge: 'd-l' }, { do: 'packet', edge: 'l-d', at: 300 }, { do: 'packet', edge: 'd-l', label: 'less noise', at: 900 }, { do: 'morph', target: 'lat', to: { label: 'Latent: rough shapes', sublabel: 'step 10 of 30' }, at: 1300 }, { do: 'packet', edge: 'l-d', at: 1700 }, { do: 'packet', edge: 'd-l', at: 2300 }, { do: 'morph', target: 'lat', to: { label: 'Latent: clear image', sublabel: 'step 30 of 30' }, at: 2700 }],
    },
    {
      id: 'guidance', title: 'Guidance strength',
      caption: 'Classifier-free guidance predicts the noise with and without the prompt and pushes further in the prompt’s direction. A higher guidance scale follows the prompt more closely, with less variety.',
      actions: [{ do: 'highlight', target: ['enc', 'den'], colour: 'cyan' }, { do: 'badge', target: 'den', text: 'Guidance scale 7', at: 700 }],
    },
    {
      id: 'decode', title: 'Decode to pixels',
      caption: 'The finished latent is small. A decoder (the VAE) turns it into the full-size image. The same seed, prompt, model and settings give the same picture again.',
      actions: [{ do: 'show', target: ['dec', 'img'] }, { do: 'draw', edge: 'l-dec', at: 300 }, { do: 'draw', edge: 'dec-i', at: 600 }, { do: 'packet', edge: 'l-dec', at: 700 }, { do: 'packet', edge: 'dec-i', colour: 'lime', at: 1200 }],
    },
  ],
  transcript: 'Denoising diffusion as described by Ho, Jain and Abbeel (“Denoising Diffusion Probabilistic Models”, 2020), latent diffusion with a VAE and text conditioning through cross-attention (Rombach et al., “High-Resolution Image Synthesis with Latent Diffusion Models”, 2022) and classifier-free guidance (Ho and Salimans, 2022), explained in our own words. The prompt, seed and settings are illustrative.',
  related: { tools: ['llm-vram-calculator', 'ai-model-selector'], articles: ['choosing-ai-model-hosting'], walkthroughs: ['transformer-attention', 'embeddings-vector-search', 'quantisation-webgpu'] },
}
