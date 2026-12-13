/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 5, guide 1: a small private RAG stack:
 * Open WebUI's built-in retrieval over your own documents, with embeddings from Ollama, on the stack from the Ollama and
 * Open WebUI guide.
 * Sources checked 13 Dec 2026 (Open WebUI reorganised its docs on 13 Dec; the guide cites the new pages):
 * - (Chat conversations, RAG page: read on 13 Dec, then removed from Open WebUI's site the same evening; its points are on the
 *   pages below.) retrieved text is formatted with the RAG template and prefixed to the message; on GPUs with
 *   less than 24 GiB Ollama defaults to a 4096-token context, which severely limits RAG; raise it (8192+) under
 *   Settings > Models > Edit > Advanced Params; change the embedding model in Settings > Documents (admin) and Reindex.
 * - Knowledge: text-layer PDFs, .docx, .pptx, Excel, EPUB, .odt, .msg, HTML, Markdown, CSV and plain-text files work; # in
 *   chat; knowledge attached to a model is only used if the model calls its knowledge tools (Default and Native function
 *   calling) or is preloaded (Legacy); numbered citations under the answer.
 * - Knowledge bases: Workspace > Knowledge > Create; + Add Content; wait for processing; Access from the row menu or the
 *   Access button (admins, or users with Knowledge Sharing who can edit); # in chat under Knowledge.
 * - Document settings: Embedding Model Engine (Default SentenceTransformers, Ollama, OpenAI, Azure OpenAI); Embedding
 *   Model required with Ollama; defaults Chunk Size 1024, Chunk Overlap 100, Top K 10, Hybrid Search off; Reindex
 *   Vectors in the Danger Zone.
 * - RAG tuning: nomic-embed-text or mxbai-embed-large via Ollama for self-hosted (no external calls); reindex after
 *   changing the embedding model; Top K 3-5 for 8K-or-smaller context; an 8K window leaves about 2-3K tokens for the
 *   conversation.
 * - Ollama context length: defaults by VRAM (under 24 GiB: 4k; 24-48 GiB: 32k; 48 GiB+: 256k); ollama ps shows it.
 * - Ollama library, nomic-embed-text: an embedding model that can only generate embeddings; ollama pull nomic-embed-text.
 * Not run here: Ollama and Open WebUI (the images can't be pulled into this workspace).
 */
import type { GuideSeed } from '.'

const OW = 'https://docs.openwebui.com'
const S = {
  knowledge: { title: 'Knowledge (Open WebUI docs)', url: `${OW}/features/knowledge` },
  kb: { title: 'Knowledge bases (Open WebUI docs)', url: `${OW}/features/knowledge/knowledge-bases` },
  docSettings: { title: 'Document settings (Open WebUI docs)', url: `${OW}/features/knowledge/document-settings` },
  tuning: { title: 'RAG tuning (Open WebUI docs)', url: `${OW}/getting-started/advanced-topics/rag-tuning` },
  ctx: { title: 'Context length (Ollama docs)', url: 'https://docs.ollama.com/context-length' },
  nomic: { title: 'nomic-embed-text (Ollama library)', url: 'https://ollama.com/library/nomic-embed-text' },
}

export const privateRagOpenWebuiOllama: GuideSeed = {
  slug: 'private-rag-open-webui-ollama',
  title: 'A small private RAG stack with Open WebUI and Ollama',
  summary: 'Add retrieval-augmented generation to your own Ollama and Open WebUI server. Generate embeddings locally with nomic-embed-text, raise the chat model’s context so retrieved text fits, and put team documents in a Knowledge base with access control. Then ask questions that cite your documents, without anything leaving the server.',
  outcome: 'By the end your team can ask the local model questions about your own documents and get answers that show which documents they came from, with the files, the embeddings and the model all staying on your server.',
  inShort: 'On the Ollama and Open WebUI stack, run ollama pull nomic-embed-text, then in the admin Settings → Documents set the embedding engine to Ollama and the model to nomic-embed-text before uploading anything. Raise the chat model’s context length to at least 8192 tokens (on GPUs under 24 GiB Ollama defaults to 4096). Create a Knowledge base in Workspace → Knowledge, add documents, set who can access it, then type # in a chat to use it and check the numbered citations.',
  keyPoints: [
    { point: 'RAG finds the most relevant chunks of your documents and puts them in front of your question, so the model answers from them instead of from memory.' },
    { point: 'Use a local embedding model (nomic-embed-text through Ollama) so neither documents nor embeddings go to a cloud service.' },
    { point: 'Set the embedding model before uploading documents, so every document is processed the same way.' },
    { point: 'On GPUs under 24 GiB Ollama defaults to a 4096-token context, too little for retrieved text; raise it to 8192 or more.' },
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
    { item: 'Documents you’re allowed to put in an internal AI tool: PDFs with a text layer, Word, PowerPoint, Excel, Markdown, HTML or plain text (scanned PDFs need OCR; save legacy .doc and .ppt as .docx and .pptx).' },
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
      sources: [S.nomic, S.tuning],
    },
    {
      key: 'settings',
      title: 'Point Open WebUI’s document settings at Ollama',
      diagramFocus: ['webui', 'ollama'],
      why: 'Open WebUI’s RAG tuning guide recommends nomic-embed-text through Ollama for self-hosted set-ups, so nothing goes to an external service. Set it before uploading, because embeddings from different models aren’t compatible. With an 8K context, Open WebUI suggests a Top K of 3–5, so retrieved text leaves room for the conversation.',
      portal: {
        breadcrumb: [{ item: 'Open WebUI' }, { item: 'Settings (admin)' }, { item: 'Documents' }],
        settings: [
          { setting: 'Embedding Model Engine', value: 'Ollama' },
          { setting: 'Embedding Model', value: 'nomic-embed-text' },
          { setting: 'Chunk Size / Chunk Overlap', value: '1024 / 100 (defaults)' },
          { setting: 'Top K', value: '5 for an 8K context (the default is 10)' },
          { setting: 'Hybrid Search', value: 'Off to start; try it later if answers miss exact terms' },
        ],
      },
      watchOut: 'If you change the embedding model after uploading documents, use Reindex Vectors (in the Danger Zone on the same page) so every document is re-embedded. Hybrid search adds keyword matching and re-ranking, which helps with product codes and error numbers; with it on, Top K Reranker sets how many chunks reach the model.',
      verify: { expected: 'Settings saved with Ollama and nomic-embed-text, with no connection error.' },
      rollback: 'Set the embedding engine back to Default and save, then Reindex Vectors.',
      sources: [S.docSettings, S.tuning],
    },
    {
      key: 'context',
      title: 'Give the chat model room for retrieved text',
      diagramFocus: ['ollama', 'webui'],
      why: 'Retrieved chunks are added in front of your question. Ollama sets its default context from GPU memory: 4096 tokens below 24 GiB, which is too little for retrieved text. Raise it on the model’s Advanced Params in Open WebUI; 8192 or more is a sensible start.',
      portal: {
        breadcrumb: [{ item: 'Open WebUI' }, { item: 'Settings (admin)' }, { item: 'Models' }, { item: '{{model}}' }, { item: 'Edit' }, { item: 'Advanced Params' }],
        settings: [{ setting: 'Context Length', value: '8192' }],
      },
      watchOut: 'A bigger context uses more memory. If replies slow to a crawl or the model fails to load, lower it or move to a smaller model; the LLM VRAM calculator shows the trade-off.',
      verify: { shell: 'bash', code: 'cd ~/local-ai\ndocker compose exec ollama ollama ps', expected: 'After a chat with {{model}}, its CONTEXT column shows 8192 (or more).' },
      rollback: 'Clear the Context Length parameter to go back to Ollama’s default.',
      sources: [S.knowledge, S.ctx],
    },
    {
      key: 'knowledge',
      title: 'Create a Knowledge base and control who sees it',
      diagramFocus: ['kb', 'webui'],
      why: 'A Knowledge base groups documents for retrieval. Open WebUI extracts and indexes each file after upload, and rejects a file whose text duplicates one already there; wait for processing to finish before asking about it. Access settings decide who can use it.',
      portal: {
        breadcrumb: [{ item: 'Open WebUI' }, { item: 'Workspace' }, { item: 'Knowledge' }, { item: 'Create' }],
        settings: [
          { setting: 'Name and description', value: '{{kbName}}, what’s in it and who it’s for' },
          { setting: '+ (Add Content)', value: 'Upload files or a folder' },
          { setting: '⋯ → Access', value: 'Not Public; grant only the {{kbGroup}} group' },
        ],
      },
      watchOut: 'Only admins and users with the Knowledge Sharing permission can change access, and changes save straight away. Don’t upload passwords, keys or personal data: anything in the Knowledge base can be quoted in an answer.',
      verify: { expected: 'The Knowledge base lists every file as processed, and a user outside {{kbGroup}} can’t see it.' },
      rollback: 'Delete the files or the Knowledge base from Workspace → Knowledge.',
      sources: [S.kb, S.knowledge],
    },
    {
      key: 'ask',
      title: 'Ask questions that cite your documents',
      diagramFocus: ['user', 'webui', 'kb'],
      why: 'Typing # and choosing the Knowledge base tells Open WebUI to retrieve from it for this chat. Numbered markers in the answer point to the sources listed under it, and clicking one opens the file at the cited page.',
      portal: {
        breadcrumb: [{ item: 'Open WebUI' }, { item: 'New chat' }],
        settings: [
          { setting: 'Message', value: 'Type #, choose {{kbName}}, then ask your question' },
          { setting: 'Or on a model', value: 'Knowledge: {{kbName}} (see the watch-out)' },
        ],
      },
      watchOut: 'Knowledge attached to a model is only used if the model calls its knowledge tools (Default and Native function calling), or is preloaded with Legacy function calling, so # is the dependable way. Ask about something you know is in the documents first, and check the cited file says what the answer claims.',
      verify: { expected: 'The answer has numbered markers, and the sources under it are the right documents.' },
      rollback: 'Remove the Knowledge base from the model, or start a chat without #.',
      sources: [S.kb, S.knowledge],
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
    { question: 'Why are answers ignoring my documents?', answer: 'Usually the context is too small (Ollama defaults to 4096 tokens on GPUs under 24 GiB), the file was a scanned PDF with no text layer, processing hadn’t finished, or the knowledge was attached to a model that didn’t call its knowledge tools. Raise the context to 8192+, use files with text, wait for processing, and use # in the chat.' },
    { question: 'What chunk size should I use?', answer: 'Start with the defaults (1024 with 100 overlap) and a Top K of 3–5 for an 8K context; Open WebUI’s RAG tuning guide suggests larger chunks and higher Top K only for large-context models. Change one thing at a time while testing questions you know the answers to.' },
    { question: 'Can different teams have separate documents?', answer: 'Yes: create a Knowledge base per team and set each one’s access to that team’s group.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 5). Open WebUI reorganised its docs the same day: the first draft cited pages that now 404 and older defaults (chunk 1500, Top K 5, a 2048-token Ollama context), which the PR’s freshness check caught; rewritten from the current RAG, Knowledge, Knowledge bases, Document settings and RAG tuning pages and Ollama’s context-length page. Not run here: the images can’t be pulled into this workspace, so labels are from the docs, not a click-through. Check them at the 90-day review.',
}
