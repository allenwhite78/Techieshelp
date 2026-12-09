import type { Scene } from '../types'

/**
 * No. 161 (handoff part 2 §3.10): LoRA fine-tuning. The pre-trained weight matrix is frozen; two small low-rank
 * matrices learn the change; only they are trained, and they can be swapped per task or merged for inference; QLoRA
 * keeps the base in 4-bit. Hu et al. (2021) and Dettmers et al. (2023). ArchiMate application and data elements; the
 * training data is fictional.
 */
export const loraFineTuning: Scene = {
  slug: 'lora-fine-tuning',
  title: 'LoRA fine-tuning',
  summary: 'How LoRA fine-tunes a large model cheaply: freeze the original weights, train two small low-rank matrices that learn the change, keep them as a small adapter file per task, merge them for speed, and QLoRA’s 4-bit trick.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'x', kind: 'archimate:data-object', label: 'Input x', sublabel: 'from the layer before', x: 20, y: 240, w: 180, h: 80 },
    { id: 'w', kind: 'archimate:data-object', label: 'Pre-trained weights W', sublabel: '4,096 × 4,096 = 16.8 million values', x: 300, y: 70, w: 300, h: 110 },
    { id: 'a', kind: 'archimate:data-object', label: 'A', sublabel: '8 × 4,096', x: 300, y: 380, w: 130, h: 80, hidden: true },
    { id: 'b', kind: 'archimate:data-object', label: 'B', sublabel: '4,096 × 8', x: 470, y: 380, w: 130, h: 80, hidden: true },
    { id: 'sum', kind: 'archimate:application-function', label: 'Add: Wx + BAx', x: 680, y: 240, w: 180, h: 80 },
    { id: 'h', kind: 'archimate:data-object', label: 'Output h', sublabel: 'to the next layer', x: 960, y: 240, w: 200, h: 80 },
    { id: 'data', kind: 'archimate:business-object', label: 'Training examples', sublabel: '2,000 tickets → good replies', x: 680, y: 450, w: 200, h: 90, hidden: true },
    { id: 'file', kind: 'archimate:artifact', label: 'Adapter file: helpdesk', sublabel: 'megabytes, not gigabytes', x: 960, y: 450, w: 200, h: 90, hidden: true },
  ],
  edges: [
    { id: 'x-w', from: 'x', to: 'w', kind: 'archimate:flow', fromSide: 'top', toSide: 'left' },
    { id: 'w-sum', from: 'w', to: 'sum', kind: 'archimate:flow', fromSide: 'right', toSide: 'top' },
    { id: 'sum-h', from: 'sum', to: 'h', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'x-a', from: 'x', to: 'a', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 'a-b', from: 'a', to: 'b', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'b-sum', from: 'b', to: 'sum', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', hidden: true },
    { id: 'd-b', from: 'data', to: 'b', kind: 'archimate:influence', fromSide: 'left', toSide: 'bottom', text: 'updates', hidden: true },
  ],
  steps: [
    {
      id: 'full', title: 'Full fine-tuning is heavy',
      caption: 'Each layer of a model multiplies its input by large weight matrices. Full fine-tuning updates every value in every matrix: billions of numbers, plus optimiser state, which needs a lot of GPU memory.',
      actions: [{ do: 'packet', edge: 'x-w', label: 'x' }, { do: 'packet', edge: 'w-sum', label: 'Wx', at: 900 }, { do: 'packet', edge: 'sum-h', at: 1700 }],
    },
    {
      id: 'freeze', title: 'Freeze the original weights',
      caption: 'LoRA (low-rank adaptation) leaves the pre-trained weights exactly as they are. Instead it learns a change to add on top, on the bet that the change a task needs is simple enough to describe compactly.',
      actions: [{ do: 'highlight', target: 'w', colour: 'blue' }, { do: 'badge', target: 'w', text: 'Frozen', at: 600 }],
    },
    {
      id: 'lowrank', title: 'Two small matrices',
      caption: 'The change is written as B × A with a small rank r, here 8. A and B together hold 65,536 values, about 0.4% of W’s 16.8 million, yet their product has W’s full shape.',
      actions: [{ do: 'show', target: ['a', 'b'] }, { do: 'draw', edge: 'x-a', at: 300 }, { do: 'draw', edge: 'a-b', at: 500 }, { do: 'draw', edge: 'b-sum', at: 700 }, { do: 'badge', target: 'b', text: '0.4% of the values', at: 1500 }],
    },
    {
      id: 'train', title: 'Train only A and B',
      caption: 'B starts at zero, so the model begins exactly as it was. Training on examples updates only A and B. Far fewer values to train means far less memory, so a single GPU can often do the job.',
      actions: [{ do: 'show', target: 'data' }, { do: 'draw', edge: 'd-b', at: 300 }, { do: 'packet', edge: 'd-b', label: 'gradients', colour: 'violet', at: 600 }, { do: 'highlight', target: ['a', 'b'], colour: 'lime', pulse: true, at: 1300 }],
    },
    {
      id: 'forward', title: 'Both paths add up',
      caption: 'At run time the input goes through W and through A then B, and the results are added. The original knowledge stays; the adapter nudges the output towards the new task, here replying like the service desk.',
      actions: [{ do: 'packet', edge: 'x-w', label: 'x' }, { do: 'packet', edge: 'x-a', label: 'x', at: 0 }, { do: 'packet', edge: 'a-b', at: 800 }, { do: 'packet', edge: 'b-sum', label: 'BAx', at: 1200 }, { do: 'packet', edge: 'w-sum', label: 'Wx', at: 800 }, { do: 'packet', edge: 'sum-h', colour: 'lime', at: 2000 }],
    },
    {
      id: 'adapter', title: 'A small file per task',
      caption: 'The trained A and B matrices for all layers are saved as an adapter: megabytes rather than the gigabytes of the model. One base model can serve several adapters, swapped per task.',
      actions: [{ do: 'show', target: 'file' }, { do: 'highlight', target: 'file', colour: 'cyan', at: 300 }],
    },
    {
      id: 'merge', title: 'Merge for no extra delay',
      caption: 'For one fixed task, B × A can be added into W once. The merged model has the original size and runs at the original speed, with no extra step at run time.',
      actions: [{ do: 'morph', target: 'w', to: { label: 'Merged weights W + BA', sublabel: 'same size, same speed' } }, { do: 'hide', target: ['a', 'b', 'x-a', 'a-b', 'b-sum', 'd-b'], at: 600 }],
    },
    {
      id: 'qlora', title: 'QLoRA: a 4-bit base',
      caption: 'QLoRA stores the frozen base model in 4-bit precision and trains LoRA adapters on top, so much larger models fit on one GPU. Good, task-specific training examples still matter more than any setting.',
      actions: [{ do: 'morph', target: 'w', to: { label: 'Base weights in 4-bit (frozen)', sublabel: 'QLoRA' } }, { do: 'show', target: ['a', 'b', 'x-a', 'a-b', 'b-sum'], at: 300 }, { do: 'highlight', target: 'data', colour: 'amber', at: 1000 }],
    },
  ],
  transcript: 'Low-rank adaptation as described in “LoRA: Low-Rank Adaptation of Large Language Models” (Hu et al., 2021): frozen pre-trained weights, a trainable low-rank update BA with B initialised to zero, and merging for inference; and QLoRA (Dettmers et al., 2023), which fine-tunes adapters on a 4-bit quantised base. The 4,096 × 4,096 layer and rank 8 are an illustrative example; explained in our own words.',
  related: { tools: ['llm-vram-calculator', 'ai-model-selector'], articles: ['llm-vram-requirements-local-models', 'choosing-ai-model-hosting'], walkthroughs: ['prompting-rag-fine-tuning', 'quantisation-webgpu', 'transformer-attention'] },
}
