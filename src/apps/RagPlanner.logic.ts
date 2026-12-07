/**
 * RAG sizing: corpus → chunks → embeddings → vector storage → per-query retrieval and generation.
 * Prices are editable examples, not quotes.
 */
export const LAST_CHECKED = 'December 2026'

export type Embedder = { key: string; label: string; dims: number; pricePerM: number; maxTokens: number; local?: boolean }
export const EMBEDDERS: Embedder[] = [
  { key: 'oai-small', label: 'OpenAI text-embedding-3-small', dims: 1536, pricePerM: 0.02, maxTokens: 8191 },
  { key: 'oai-large', label: 'OpenAI text-embedding-3-large', dims: 3072, pricePerM: 0.13, maxTokens: 8191 },
  { key: 'titan-v2', label: 'Amazon Titan Text Embeddings V2', dims: 1024, pricePerM: 0.02, maxTokens: 8192 },
  { key: 'cohere-v3', label: 'Cohere Embed v3', dims: 1024, pricePerM: 0.1, maxTokens: 512 },
  { key: 'bge-small', label: 'bge-small-en-v1.5 (self-hosted)', dims: 384, pricePerM: 0, maxTokens: 512, local: true },
  { key: 'bge-m3', label: 'BGE-M3 (self-hosted)', dims: 1024, pricePerM: 0, maxTokens: 8192, local: true },
]
export type Store = { key: string; label: string; perGbMonth: number; note: string }
export const STORES: Store[] = [
  { key: 'pgvector', label: 'PostgreSQL + pgvector (managed)', perGbMonth: 0.25, note: 'Storage only; the database instance is extra. Good up to tens of millions of vectors.' },
  { key: 'search', label: 'Managed search service (Azure AI Search, OpenSearch)', perGbMonth: 2.5, note: 'Priced by capacity units; this is a rough per-GB equivalent. Adds hybrid keyword + vector search.' },
  { key: 'serverless', label: 'Serverless vector database', perGbMonth: 0.33, note: 'Storage plus read and write units; reads are estimated separately below.' },
  { key: 'self', label: 'Self-hosted (Qdrant, Weaviate, Chroma)', perGbMonth: 0.1, note: 'Disk only; the server or cluster is extra. Vectors usually live in RAM for speed.' },
]
export type Llm = { key: string; label: string; inPerM: number; outPerM: number; context: number }
/** Price tiers rather than products: models and prices change monthly. */
export const LLMS: Llm[] = [
  { key: 'small', label: 'Small, fast model', inPerM: 0.15, outPerM: 0.6, context: 128000 },
  { key: 'mid', label: 'Mid-size model', inPerM: 3, outPerM: 15, context: 200000 },
  { key: 'large', label: 'Largest frontier model', inPerM: 15, outPerM: 75, context: 200000 },
  { key: 'local', label: 'Self-hosted open model', inPerM: 0, outPerM: 0, context: 32768 },
]

export type Inputs = {
  docs: number; pagesPerDoc: number; tokensPerPage: number
  chunk: number; overlap: number
  embedder: string; embedPrice: number; dims: number; bytesPerDim: number; metaBytes: number; storeText: boolean
  store: string; storePrice: number; indexOverhead: number
  churnPct: number
  queries: number; topK: number; rerank: boolean
  llm: string; inPrice: number; outPrice: number; systemTokens: number; questionTokens: number; answerTokens: number; context: number
}
export const DEFAULTS: Inputs = {
  docs: 20000, pagesPerDoc: 8, tokensPerPage: 500, chunk: 512, overlap: 64,
  embedder: 'oai-small', embedPrice: 0.02, dims: 1536, bytesPerDim: 4, metaBytes: 300, storeText: true,
  store: 'pgvector', storePrice: 0.25, indexOverhead: 50, churnPct: 5,
  queries: 50000, topK: 5, rerank: false,
  llm: 'small', inPrice: 0.15, outPrice: 0.6, systemTokens: 400, questionTokens: 40, answerTokens: 350, context: 128000,
}

/** About 4 characters (¾ of a word) per token for English text with common tokenisers. */
export const CHARS_PER_TOKEN = 4

export function plan(i: Inputs) {
  const step = Math.max(1, i.chunk - i.overlap)
  const tokensPerDoc = i.pagesPerDoc * i.tokensPerPage
  const chunksPerDoc = tokensPerDoc <= i.chunk ? 1 : Math.ceil((tokensPerDoc - i.overlap) / step)
  const chunks = chunksPerDoc * i.docs
  const corpusTokens = tokensPerDoc * i.docs
  const embedTokens = chunks * Math.min(i.chunk, tokensPerDoc)
  const overlapWaste = corpusTokens ? embedTokens / corpusTokens - 1 : 0
  const embedOnce = (embedTokens / 1e6) * i.embedPrice
  const embedMonthly = embedOnce * (i.churnPct / 100)
  const vectorBytes = i.dims * i.bytesPerDim
  const textBytes = i.storeText ? Math.min(i.chunk, tokensPerDoc) * CHARS_PER_TOKEN : 0
  const perChunk = vectorBytes + i.metaBytes + textBytes
  const storageGb = (chunks * perChunk * (1 + i.indexOverhead / 100)) / 1e9
  const ramGb = (chunks * vectorBytes * (1 + i.indexOverhead / 100)) / 1e9
  const storageMonthly = storageGb * i.storePrice
  const retrieved = i.topK * i.chunk
  const inputPerQuery = i.systemTokens + i.questionTokens + retrieved
  const embedQuery = (i.queries * i.questionTokens / 1e6) * i.embedPrice
  const llmMonthly = (i.queries * inputPerQuery / 1e6) * i.inPrice + (i.queries * i.answerTokens / 1e6) * i.outPrice
  const monthly = embedMonthly + storageMonthly + embedQuery + llmMonthly
  return {
    step, tokensPerDoc, chunksPerDoc, chunks, corpusTokens, embedTokens, overlapWaste, embedOnce, embedMonthly,
    vectorBytes, perChunk, storageGb, ramGb, storageMonthly, retrieved, inputPerQuery, embedQuery, llmMonthly, monthly,
    perQuery: i.queries ? monthly / i.queries : 0, contextShare: inputPerQuery / Math.max(1, i.context),
  }
}
export type Plan = ReturnType<typeof plan>

export function advice(i: Inputs, p: Plan): string[] {
  const out: string[] = []
  const e = EMBEDDERS.find((x) => x.key === i.embedder)
  if (e && i.chunk > e.maxTokens) out.push(`${e.label} accepts at most ${e.maxTokens} tokens per input, so ${i.chunk}-token chunks would be cut off.`)
  if (i.overlap >= i.chunk / 2) out.push('Overlap is half the chunk or more, so most text is embedded twice. 10–20% overlap is usually enough.')
  if (i.chunk > 1024) out.push('Large chunks mix several topics, which blurs the embedding and sends lots of irrelevant text to the model. 256–1,024 tokens suits most documents.')
  if (i.chunk < 128) out.push('Very small chunks lose context: a sentence on its own often can’t be understood. Consider 256 tokens or more, or add the document title to each chunk.')
  if (p.contextShare > 0.5) out.push(`Each prompt fills ${Math.round(p.contextShare * 100)}% of the model’s context window. Retrieve fewer chunks or use a re-ranker to keep only the best.`)
  if (p.llmMonthly > 0.8 * p.monthly && p.monthly > 1) out.push(`Generation is ${Math.round((p.llmMonthly / p.monthly) * 100)}% of the cost. Retrieving fewer, better chunks (a re-ranker) or caching common answers saves more than a cheaper vector store.`)
  if (p.ramGb > 32) out.push(`The vectors need about ${p.ramGb.toFixed(0)} GB of RAM for a fast HNSW index. Consider fewer dimensions (many models support shortening), int8 or binary quantisation, or a disk-based index.`)
  if (i.rerank) out.push('A re-ranker (cross-encoder) scoring the top 20–50 results, then sending only the best few, usually improves answers more than a bigger embedding model.')
  return out
}

export const usd = (v: number) => (v >= 100 ? `$${Math.round(v).toLocaleString('en-GB')}` : v >= 1 ? `$${v.toFixed(2)}` : v > 0 ? `$${v.toFixed(v < 0.01 ? 4 : 3)}` : '$0')
export const big = (v: number) => (v >= 1e9 ? `${(v / 1e9).toFixed(2)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : v >= 1e4 ? `${(v / 1e3).toFixed(1)}K` : Math.round(v).toLocaleString('en-GB'))
