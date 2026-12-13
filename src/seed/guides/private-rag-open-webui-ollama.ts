/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 5, guide 1: a small private RAG stack:
 * Open WebUI's built-in retrieval over your own documents, with embeddings from Ollama, on the stack from the Ollama and
 * Open WebUI guide.
 * Sources checked 13 Dec 2026:
 * - Open WebUI RAG: retrieved text is combined with a RAG template and placed before the prompt; documents are uploaded
 *   in Workspace and referenced with #; a document icon confirms retrieval; the template and the embedding model are set
 *   in Admin Panel > Settings > Documents; embeddings support Ollama and OpenAI models; optional hybrid search (BM25 with
 *   CrossEncoder re-ranking and relevance thresholds); Ollama defaults to a 2048-token context, raise it to 8192+.
 * - Open WebUI Knowledge: Workspace > Knowledge > Create; upload text-based PDFs or text files and wait for processing;
 *   # in chat or attach to a model in Workspace > Models; access through the row's three-dot menu > Access.
 * - Open WebUI environment configuration: CHUNK_SIZE default 1500, CHUNK_OVERLAP 100, RAG_TOP_K 5; a local ChromaDB is
 *   used by default.
 * - Ollama library, nomic-embed-text: an embedding model that can only generate embeddings; ollama pull nomic-embed-text.
 * Not run here: Ollama and Open WebUI (Docker Hub and ghcr.io images can't be pulled into this workspace). Settings
 * labels are from Open WebUI's docs, not a click-through; check them at the 90-day review.
 */
import type { GuideSeed } from '.'

const OW = 'https://docs.openwebui.com'
const S = {
  rag: { title: 'Retrieval Augmented Generation (Open WebUI docs)', url: `${OW}/features/rag/` },
  knowledge: { title: 'Knowledge (Open WebUI docs)', url: `${OW}/features/workspace/knowledge/` },
  env: { title: 'Environment variable configuration (Open WebUI docs)', url: `${OW}/getting-started/env-configuration/` },
  nomic: { title: 'nomic-embed-text (Ollama library)', url: 'https://ollama.com/library/nomic-embed-text' },
}

export const privateRagOpenWebuiOllama: GuideSeed = {
  slug: 'private-rag-open-webui-ollama',
  title: 'A small private RAG stack with Open WebUI and Ollama',
  summary: 'Add retrieval-augmented generation to your own Ollama and Open WebUI server. Generate embeddings locally with nomic-embed-text, raise the chat model’s context so retrieved text fits, and put team documents in a Knowledge base with access control. Then ask questions that cite your documents, without anything leaving the server.',
  outcome: 'By the end your team can ask the local model questions about your own documents and get answers that show which documents they came from, with the files, the embeddings and the model all staying on your server.',
  inShort: 'On the Ollama and Open WebUI stack, run ollama pull nomic-embed-text, then in Admin Panel → Settings → Documents set the embedding engine to Ollama and the model to nomic-embed-text before uploading anything. Raise the chat model’s context length to at least 8192 tokens (Ollama defaults to 2048). Create a Knowledge base in Workspace → Knowledge, upload text-based PDFs or text files, set who can access it, then type # in a chat to use it and check the document citations.',
  keyPoints: [
    { point: 'RAG finds the most relevant chunks of your documents and puts them in front of your question, so the model answers from them instead of from memory.' },
    { point: 'Use a local embedding model (nomic-embed-text through Ollama) so neither documents nor embeddings go to a cloud service.' },
    { point: 'Set the embedding model before uploading documents, so every document is processed the same way.' },
    { point: 'Ollama’s default 2048-token context is too small for retrieved text; Open WebUI recommends 8192 or more.' },
    { point: 'A Knowledge base is only as private as its access settings: restrict it to the groups who should see those documents.' },
  ],
  guideType: 'deploy',
  category: 'linux',
  vendors: ['ollama'],
  product: 'Open WebUI and Ollama',
  difficulty: 'intermediate',
  timeMinutes: 30,
  costNote: 'Free (Ollama, Open WebUI and nomic-embed-text are free to run); you pay only for the server and its memory',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Open WebUI and Ollama from the Ollama and Open WebUI guide, nomic-embed-text, Ubuntu Server 24.04 LTS (December 2026)',
  licences: 'None.',
  roles: [{ role: 'Open WebUI admin, and sudo on {{serverName}}' }],
  prerequisites: [
    { item: 'Ollama and Open WebUI running in ~/local-ai on {{serverName}} (see the Ollama and Open WebUI guide), with a chat model such as {{model}} pulled.' },
    { item: 'Enough memory for the chat model with a bigger context plus the embedding model; use the LLM VRAM calculator to check.' },
    { item: 'Documents you’re allowed to put in an internal AI tool, in text-based PDF or text formats (scanned PDFs need OCR first).' },
  ],
  blastRadius: 'Pulls one embedding model, changes Open WebUI’s document settings and one model’s parameters, and stores uploaded documents and their embeddings on {{serverName}}.',
  productionWarning: 'Uploaded documents can be quoted back to anyone who can use the Knowledge base. Check your data classification and AI acceptable use policy before uploading anything confidential or personal.',
  sceneSlug: 'guide-private-rag',
  variables: [
    { key: 'serverName', label: 'Server name', default: 'ai01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'model', label: 'Chat model', default: 'llama3.2', pattern: '^[a-z0-9._:-]{1,80}$' },
    { key: 'kbName', label: 'Knowledge base name', default: 'IT runbooks', pattern: '^[A-Za-z0-9 ._-]{1,60}$' },
    { key: 'kbGroup', label: 'Group that may use it', default: 'IT team', pattern: '^[A-Za-z0-9 ._-]{1,60}$' },
  ],
  steps: [
    {
      key: 'embed-model',
      title: 'Pull a local embedding model',
      diagramFocus: ['ollama'],
      why: 'Embeddings turn each chunk of a document into numbers so similar text can be found. nomic-embed-text is an embedding-only model in the Ollama library, so it runs next to your chat model and nothing leaves the server.',
      cli: { tool: 'other', code: 'cd ~/local-ai\ndocker compose exec ollama ollama pull nomic-embed-text' },
      watchOut: 'nomic-embed-text can only generate embeddings: it won’t appear as something to chat with, and that’s expected.',
      verify: { shell: 'bash', code: 'docker compose exec ollama ollama list', expected: 'nomic-embed-text listed alongside {{model}}.' },
      rollback: 'docker compose exec ollama ollama rm nomic-embed-text',
      sources: [S.nomic],
    },
    {
      key: 'settings',
      title: 'Point Open WebUI’s document settings at Ollama',
      diagramFocus: ['webui', 'ollama'],
      why: 'Open WebUI can create embeddings with Ollama models, set under Admin Panel → Settings → Documents. Do it before uploading, so every document is embedded the same way. Chunk size 1500 with 100 overlap and the top 5 results are the defaults and a sensible start.',
      portal: {
        breadcrumb: [{ item: 'Open WebUI' }, { item: 'Admin Panel' }, { item: 'Settings' }, { item: 'Documents' }],
        settings: [
          { setting: 'Embedding model engine', value: 'Ollama' },
          { setting: 'Embedding model', value: 'nomic-embed-text' },
          { setting: 'Chunk size / overlap', value: '1500 / 100 (defaults)' },
          { setting: 'Top K', value: '5 (default)' },
          { setting: 'Hybrid search', value: 'Off to start; try it later if answers miss exact terms' },
        ],
      },
      watchOut: 'If you change the embedding model after uploading documents, re-process them, or old and new embeddings won’t match. Hybrid search adds BM25 keyword matching and re-ranking, which helps with product codes and error numbers but uses more CPU.',
      verify: { expected: 'Settings saved with Ollama and nomic-embed-text, with no connection error.' },
      rollback: 'Set the embedding engine back to its default and save.',
      sources: [S.rag, S.env],
    },
    {
      key: 'context',
      title: 'Give the chat model room for retrieved text',
      diagramFocus: ['ollama', 'webui'],
      why: 'Retrieved chunks are placed before your question. Ollama defaults to a 2048-token context, so the chunks get cut off; Open WebUI recommends 8192 tokens or more.',
      portal: {
        breadcrumb: [{ item: 'Open WebUI' }, { item: 'Workspace' }, { item: 'Models' }, { item: '{{model}}' }, { item: 'Advanced params' }],
        settings: [{ setting: 'Context length (num_ctx)', value: '8192' }],
      },
      watchOut: 'A bigger context uses more memory. If replies slow to a crawl or the model fails to load, lower it or move to a smaller model; the LLM VRAM calculator shows the trade-off.',
      verify: { expected: 'A long question with a pasted page of text is answered without the start being ignored.' },
      rollback: 'Clear the context length parameter to go back to Ollama’s default.',
      sources: [S.rag],
    },
    {
      key: 'knowledge',
      title: 'Create a Knowledge base and control who sees it',
      diagramFocus: ['kb', 'webui'],
      why: 'A Knowledge base groups documents for retrieval. Open WebUI processes each upload into chunks and embeddings; wait for processing to finish before asking about it. Access settings decide who can use it.',
      portal: {
        breadcrumb: [{ item: 'Open WebUI' }, { item: 'Workspace' }, { item: 'Knowledge' }, { item: 'Create' }],
        settings: [
          { setting: 'Name and description', value: '{{kbName}}, what’s in it and who it’s for' },
          { setting: 'Upload', value: 'Text-based PDFs or text files' },
          { setting: '⋯ → Access', value: 'Only the {{kbGroup}} group' },
        ],
      },
      watchOut: 'Only admins and users with the Knowledge Sharing permission can change access, and changes save straight away. Don’t upload passwords, keys or personal data: anything in the Knowledge base can be quoted in an answer.',
      verify: { expected: 'The Knowledge base lists every file as processed, and a user outside {{kbGroup}} can’t see it.' },
      rollback: 'Delete the files or the Knowledge base from Workspace → Knowledge.',
      sources: [S.knowledge],
    },
    {
      key: 'ask',
      title: 'Ask questions that cite your documents',
      diagramFocus: ['user', 'webui', 'kb'],
      why: 'Typing # and choosing the Knowledge base tells Open WebUI to retrieve from it for this chat. The answer shows which documents were used, so readers can check it against the source.',
      portal: {
        breadcrumb: [{ item: 'Open WebUI' }, { item: 'New chat' }],
        settings: [
          { setting: 'Message', value: 'Type #, choose {{kbName}}, then ask your question' },
          { setting: 'Or permanently', value: 'Workspace → Models → a model → Knowledge: {{kbName}}' },
        ],
      },
      watchOut: 'Ask about something you know is in the documents first, and check the cited file says what the answer claims. Retrieval narrows mistakes but doesn’t remove them.',
      verify: { expected: 'The answer quotes or paraphrases the right document, and the document citation appears under it.' },
      rollback: 'Remove the Knowledge base from the model, or start a chat without #.',
      sources: [S.rag, S.knowledge],
    },
  ],
  finalChecks: 'Questions about your documents return answers with document citations. nomic-embed-text and {{model}} are the only models involved, both on {{serverName}}. Users outside {{kbGroup}} can’t see or use the Knowledge base.',
  teardown: 'Delete the Knowledge base in Workspace → Knowledge, remove nomic-embed-text with ollama rm, and reset the Documents settings.',
  related: {
    tools: ['rag-planner', 'llm-vram-calculator', 'semantic-search-playground', 'ai-acceptable-use-policy'],
    walkthroughs: ['rag-retrieval-augmented-generation', 'hnsw-vector-index'],
    articles: ['how-rag-retrieval-works', 'rag-chunk-size-embeddings-cost', 'ai-acceptable-use-policy-guide'],
    cheatSheets: ['docker'],
    guides: ['ollama-open-webui-docker', 'docker-compose-ubuntu', 'tailscale-acls-remote-admin'],
  },
  nextSteps: [
    { label: 'How RAG retrieval works', href: '/articles/how-rag-retrieval-works' },
    { label: 'RAG planner', href: '/apps/rag-planner' },
    { label: 'Chunk size and embedding costs', href: '/articles/rag-chunk-size-embeddings-cost' },
  ],
  faqs: [
    { question: 'Does anything leave my server?', answer: 'Not in this set-up: documents, embeddings (from nomic-embed-text through Ollama) and the chat model all run on your server.' },
    { question: 'Why are answers ignoring my documents?', answer: 'Usually the context is too small (Ollama defaults to 2048 tokens), the file was a scanned PDF with no text, or processing hadn’t finished. Raise the context to 8192+, use text-based files, and wait for processing.' },
    { question: 'What chunk size should I use?', answer: 'Start with Open WebUI’s defaults (1500 with 100 overlap, top 5 results) and change one thing at a time while testing questions you know the answers to.' },
    { question: 'Can different teams have separate documents?', answer: 'Yes: create a Knowledge base per team and set each one’s access to that team’s group.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 5) from Open WebUI’s RAG, Knowledge and environment configuration pages and the Ollama library page for nomic-embed-text. Not run here: the images can’t be pulled into this workspace. The settings labels (embedding engine, model, chunk size, Advanced params → Context length) and the “re-process after changing the embedding model” advice are from Open WebUI’s docs and how embeddings work, not a click-through; the environment configuration page shows no retrieval date. Check them at the 90-day review.',
}
