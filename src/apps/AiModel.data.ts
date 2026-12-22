import type { Candidate, Question } from './kit/advisor'
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'Microsoft: AI services on Azure and AWS', url: 'https://learn.microsoft.com/azure/architecture/aws-professional/data-ai' },
  { label: 'AWS: Amazon Bedrock', url: 'https://aws.amazon.com/bedrock/' },
  { label: 'Google Cloud: Vertex AI naming changes', url: 'https://docs.cloud.google.com/gemini-enterprise-agent-platform/release-notes' },
  { label: 'OpenAI: API pricing', url: 'https://developers.openai.com/api/docs/pricing' },
  { label: 'Anthropic: Claude pricing', url: 'https://platform.claude.com/docs/en/about-claude/pricing' },
  { label: 'Google: Gemini API pricing', url: 'https://aistudio.google.com/docs/pricing' },
  { label: 'Hugging Face: Text Generation Inference status', url: 'https://huggingface.co/docs/text-generation-inference/index' },
]
const NO = -Infinity

export const CANDIDATES: Candidate[] = [
  { id: 'buy', name: 'Buy an assistant, don’t build', summary: 'An off-the-shelf workplace assistant with enterprise data terms, admin controls and integration with your documents and email.', examples: { Products: 'Microsoft 365 Copilot, ChatGPT Business or Enterprise, Gemini for Google Workspace, Claude Team or Enterprise' }, watch: ['Per-user licences add up; measure adoption before scaling', 'Fix oversharing of files first: assistants surface anything users can open'] },
  { id: 'frontier', name: 'Frontier model through the vendor’s API', summary: 'The most capable general models for reasoning, coding, writing and agents, billed per token with no infrastructure to run.', examples: { Families: 'OpenAI GPT, Anthropic Claude, Google Gemini (largest tiers)' }, watch: ['Highest cost per token', 'Data leaves your cloud; use business terms with no training on your data'] },
  { id: 'cloud', name: 'Model hosted in your cloud tenancy', summary: 'The same families through your own cloud provider, with regional hosting, private networking, your existing contract and billing, and cloud identity and logging.', examples: { Azure: 'Microsoft Foundry (OpenAI and other models)', AWS: 'Amazon Bedrock (Anthropic, Meta, Mistral, Amazon Nova…)', GCP: 'Google’s Gemini platform, formerly Vertex AI (Gemini, Claude, open models)' }, watch: ['New models can arrive later than on the vendor’s own API', 'Quotas and regional availability vary by model'] },
  { id: 'small', name: 'Small, fast hosted model', summary: 'The cheaper, lower-latency tiers of the main families: good enough for classification, extraction, summaries and routing at high volume.', examples: { Families: 'GPT Luna, Claude Haiku and Gemini Flash-Lite tiers; small open models on managed hosting' }, watch: ['Weaker at multi-step reasoning; test on your own examples', 'Pair with a larger model for hard cases (routing)'] },
  { id: 'selfhost', name: 'Open-weight model on your own GPUs', summary: 'Run an open model (Llama, Mistral, Qwen, Gemma and others) with vLLM, SGLang or Ollama in your data centre or cloud: data never leaves your control.', examples: { Serving: 'vLLM, SGLang, Ollama, llama.cpp', Hardware: 'Size it with the LLM VRAM calculator' }, watch: ['You run, patch, scale and monitor it', 'Check the model licence for commercial use', 'GPU costs are fixed whether you use them or not'] },
  { id: 'device', name: 'Small model on the device', summary: 'A compact model running in the browser (WebGPU) or on laptops and phones: offline, private and free per use.', examples: { Runtimes: 'WebLLM, Transformers.js, ONNX Runtime, Apple and Windows on-device AI' }, watch: ['Limited capability and context length', 'Depends on users’ hardware'] },
  { id: 'finetune', name: 'Fine-tuned smaller model', summary: 'Train a small model on your own examples for one narrow, repeated task: consistent format, lower cost and latency than prompting a large model.', examples: { Options: 'Provider fine-tuning APIs, or LoRA on an open model' }, watch: ['Needs hundreds to thousands of good examples and evaluation', 'Retrain when the task changes; try prompting and RAG first'] },
  { id: 'rag', name: 'Any model plus retrieval (RAG) over your documents', summary: 'Keep your knowledge in a search index and give the model the relevant passages per question, so answers are current and cite sources.', examples: { Stack: 'Vector or hybrid search (Azure AI Search, OpenSearch, pgvector) plus any model above' }, watch: ['Answer quality depends on retrieval quality: chunking, permissions and freshness', 'Plan it with the RAG sizing planner'] },
  { id: 'classic', name: 'Not an LLM: classic ML or rules', summary: 'For numeric prediction, forecasting, anomaly detection or strict rules, traditional models and code are cheaper, faster, explainable and testable.', examples: { Tools: 'scikit-learn, XGBoost, Prophet, SQL, regular expressions' }, watch: ['Needs labelled historical data for ML'] },
]

export const QUESTIONS: Question[] = [
  { id: 'task', text: 'What is the main job?', choices: [
    { v: 'staff', label: 'Help staff write, summarise and search their own work', effects: [{ c: 'buy', w: 6, why: 'Off-the-shelf assistants already do this inside Office or Workspace' }, { c: 'frontier', w: 1 }, { c: 'classic', w: NO }] },
    { v: 'docs', label: 'Answer questions from our documents or knowledge base', effects: [{ c: 'rag', w: 9, why: 'Retrieval keeps answers grounded in current documents, whichever model you use' }, { c: 'buy', w: 2, why: 'Workplace assistants can search your files' }, { c: 'classic', w: NO }] },
    { v: 'product', label: 'An AI feature in our own product or workflow', effects: [{ c: 'cloud', w: 3 }, { c: 'frontier', w: 3 }, { c: 'small', w: 2 }, { c: 'buy', w: NO, why: 'Workplace assistants can’t be embedded in your product' }] },
    { v: 'extract', label: 'Classify, extract or route lots of text', effects: [{ c: 'small', w: 5, why: 'Small models handle structured extraction cheaply' }, { c: 'finetune', w: 3, why: 'A fine-tune gives consistent output for one narrow task' }, { c: 'classic', w: 1 }, { c: 'buy', w: -3 }] },
    { v: 'reason', label: 'Complex reasoning, coding or multi-step agents', effects: [{ c: 'frontier', w: 6, why: 'The strongest models matter most for hard, multi-step work' }, { c: 'cloud', w: 4 }, { c: 'small', w: -3, why: 'Small models struggle with long reasoning chains' }, { c: 'device', w: -4 }, { c: 'classic', w: NO }] },
    { v: 'numbers', label: 'Predict numbers, forecast or spot anomalies', effects: [{ c: 'classic', w: 7, why: 'Statistical models beat LLMs at numeric prediction' }, { c: 'buy', w: NO }, { c: 'rag', w: -3 }] },
  ] },
  { id: 'data', text: 'How sensitive is the data?', choices: [
    { v: 'public', label: 'Public or low sensitivity', effects: [{ c: 'frontier', w: 1 }] },
    { v: 'internal', label: 'Internal or personal data, under business terms', effects: [{ c: 'cloud', w: 2, why: 'Stays within your cloud agreement and region' }, { c: 'buy', w: 1 }] },
    { v: 'regulated', label: 'Regulated: must stay in our tenancy or region', effects: [{ c: 'cloud', w: 4, why: 'Regional hosting, private endpoints and your own logging' }, { c: 'selfhost', w: 3 }, { c: 'frontier', w: -3, why: 'Data goes to the vendor’s own infrastructure' }] },
    { v: 'airgap', label: 'Must never leave our own infrastructure', effects: [{ c: 'selfhost', w: 6, why: 'Nothing leaves your network' }, { c: 'device', w: 4 }, { c: 'classic', w: 2 }, { c: 'frontier', w: NO }, { c: 'cloud', w: -2 }, { c: 'buy', w: NO }, { c: 'small', w: -3 }] },
  ] },
  { id: 'latency', text: 'How fast must it respond?', choices: [
    { v: 'instant', label: 'Instantly, as people type (under a second)', effects: [{ c: 'small', w: 3, why: 'Small models answer fastest' }, { c: 'device', w: 2, why: 'No network round trip' }, { c: 'classic', w: 2 }, { c: 'frontier', w: -2 }] },
    { v: 'chat', label: 'Conversational (a few seconds)', effects: [] },
    { v: 'batch', label: 'Batch or background jobs', effects: [{ c: 'frontier', w: 1, why: 'Batch APIs often halve the price' }, { c: 'selfhost', w: 1 }] },
  ] },
  { id: 'volume', text: 'How much use, and how cost-sensitive?', choices: [
    { v: 'low', label: 'Light use; quality matters more than cost', effects: [{ c: 'frontier', w: 2 }, { c: 'selfhost', w: -2, why: 'Idle GPUs are expensive at low volume' }] },
    { v: 'medium', label: 'Steady use with a budget', effects: [{ c: 'cloud', w: 1 }, { c: 'small', w: 1 }] },
    { v: 'high', label: 'Millions of calls; cost per call is critical', effects: [{ c: 'small', w: 4, why: 'A fraction of the cost per token' }, { c: 'finetune', w: 3 }, { c: 'selfhost', w: 3, why: 'Fixed GPU cost spreads over high volume' }, { c: 'classic', w: 2 }, { c: 'frontier', w: -3 }] },
  ] },
  { id: 'hosting', text: 'Where should it run?', choices: [
    { v: 'any', label: 'Anywhere with good terms', effects: [] },
    { v: 'ourcloud', label: 'In our existing cloud (Azure, AWS or Google Cloud)', effects: [{ c: 'cloud', w: 4, why: 'Uses your existing cloud contract, identity and networking' }, { c: 'frontier', w: -1 }] },
    { v: 'onprem', label: 'Our own data centre', effects: [{ c: 'selfhost', w: 5 }, { c: 'classic', w: 1 }, { c: 'frontier', w: NO }, { c: 'cloud', w: NO }, { c: 'buy', w: NO }] },
    { v: 'offline', label: 'On users’ devices, sometimes offline', effects: [{ c: 'device', w: 7, why: 'Works without a connection' }, { c: 'classic', w: 1 }, { c: 'frontier', w: NO }, { c: 'cloud', w: NO }, { c: 'buy', w: NO }, { c: 'selfhost', w: -3 }] },
  ] },
  { id: 'team', text: 'Who will build and run it?', choices: [
    { v: 'none', label: 'No developers: we need it ready-made', effects: [{ c: 'buy', w: 4 }, { c: 'selfhost', w: -4, why: 'Needs platform and GPU skills' }, { c: 'finetune', w: -4 }, { c: 'classic', w: -3 }] },
    { v: 'dev', label: 'Developers who can call APIs', effects: [{ c: 'frontier', w: 1 }, { c: 'cloud', w: 1 }, { c: 'small', w: 1 }, { c: 'rag', w: 1 }, { c: 'selfhost', w: -2 }] },
    { v: 'ml', label: 'An ML or platform team', effects: [{ c: 'selfhost', w: 2 }, { c: 'finetune', w: 2 }, { c: 'classic', w: 1 }] },
  ] },
]
