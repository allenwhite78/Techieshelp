/**
 * Models used by the local AI tools. All run in the browser with Transformers.js
 * (WebGPU where available, otherwise WebAssembly). Sizes are the download for the
 * chosen precision, checked December 2026; licences allow this use.
 */
export type Task = 'text-generation' | 'automatic-speech-recognition' | 'feature-extraction' | 'token-classification'
export type ModelSpec = {
  id: string; name: string; task: Task; repo: string; licence: string; licenceUrl: string
  webgpu: { dtype: string | Record<string, string>; mb: number }
  wasm: { dtype: string | Record<string, string>; mb: number }
  note: string
}

export const LIBRARY = { name: 'Transformers.js', version: '4.3.2', licence: 'Apache-2.0', url: 'https://github.com/huggingface/transformers.js' }

export const MODELS: Record<string, ModelSpec> = {
  'smollm2-360m': {
    id: 'smollm2-360m', name: 'SmolLM2 360M Instruct', task: 'text-generation', repo: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    licence: 'Apache-2.0', licenceUrl: 'https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct',
    webgpu: { dtype: 'q4f16', mb: 273 }, wasm: { dtype: 'q8', mb: 365 }, note: 'Smallest and fastest; fine for short summaries.',
  },
  'qwen2.5-0.5b': {
    id: 'qwen2.5-0.5b', name: 'Qwen2.5 0.5B Instruct', task: 'text-generation', repo: 'onnx-community/Qwen2.5-0.5B-Instruct',
    licence: 'Apache-2.0', licenceUrl: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct',
    webgpu: { dtype: 'q4f16', mb: 483 }, wasm: { dtype: 'q8', mb: 512 }, note: 'Better at technical text and following instructions; a larger download.',
  },
  'whisper-tiny.en': {
    id: 'whisper-tiny.en', name: 'Whisper tiny (English)', task: 'automatic-speech-recognition', repo: 'onnx-community/whisper-tiny.en',
    licence: 'Apache-2.0', licenceUrl: 'https://huggingface.co/onnx-community/whisper-tiny.en',
    webgpu: { dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' }, mb: 120 }, wasm: { dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, mb: 41 }, note: 'Fast, English only.',
  },
  'whisper-base': {
    id: 'whisper-base', name: 'Whisper base (multilingual)', task: 'automatic-speech-recognition', repo: 'onnx-community/whisper-base',
    licence: 'Apache-2.0', licenceUrl: 'https://huggingface.co/onnx-community/whisper-base',
    webgpu: { dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' }, mb: 207 }, wasm: { dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, mb: 77 }, note: 'More accurate, 99 languages.',
  },
  'minilm': {
    id: 'minilm', name: 'all-MiniLM-L6-v2', task: 'feature-extraction', repo: 'Xenova/all-MiniLM-L6-v2',
    licence: 'Apache-2.0', licenceUrl: 'https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2',
    webgpu: { dtype: 'fp32', mb: 90 }, wasm: { dtype: 'q8', mb: 23 }, note: '384-dimension sentence embeddings, English.',
  },
  'bert-ner': {
    id: 'bert-ner', name: 'BERT base NER', task: 'token-classification', repo: 'Xenova/bert-base-NER',
    licence: 'MIT', licenceUrl: 'https://huggingface.co/dslim/bert-base-NER',
    webgpu: { dtype: 'fp32', mb: 431 }, wasm: { dtype: 'q8', mb: 108 }, note: 'Finds people, organisations, locations and miscellaneous names (English).',
  },
}

export const sizeFor = (m: ModelSpec, device: 'webgpu' | 'wasm') => m[device].mb
