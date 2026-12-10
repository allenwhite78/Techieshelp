---
title: "Sizing a RAG System: Chunks, Embeddings, Storage and Cost"
slug: rag-chunk-size-embeddings-cost
excerpt: "Retrieval-augmented generation looks cheap until every question sends five pages of context to a large model. Here's how chunking, embeddings, vector storage and generation fit together, and where the cost really sits."
inShort: "Chunks of 256 to 1,024 tokens with 10 to 20% overlap suit most RAG documents, and vector storage is dimensions times bytes per dimension per chunk: 6 KB for 1,536 float32 dimensions. Generation is usually most of the bill, so retrieve fewer, better chunks rather than buying a cheaper vector store."
category: ai
tags: [rag, llm]
seoTitle: "Sizing a RAG System: Chunks, Storage & Cost | Techies Help"
metaDescription: "How to size retrieval-augmented generation: chunk size and overlap, embedding and vector storage, RAM for the index, and the cost of each question."
relatedApp: rag-planner
keyTakeaways:
  - "Chunks of 256–1,024 tokens with 10–20% overlap suit most documents."
  - "Vector storage is dimensions × bytes per dimension per chunk; 1,536 float32 dimensions is 6 KB."
  - "Generation is usually most of the bill, so retrieve fewer, better chunks rather than buying a cheaper vector store."
faqs:
  - question: "Do I need a dedicated vector database?"
    answer: "Not always. PostgreSQL with pgvector handles millions of vectors well, and many search services now support vectors. Dedicated vector databases help at very large scale or when you need features such as multi-tenancy and hybrid search out of the box."
  - question: "Should I store the original text with the vectors?"
    answer: "Usually yes, so the retrieved chunk can go straight to the model without another lookup. It adds roughly four bytes per token of text to storage."
  - question: "How often should I re-embed?"
    answer: "Embed new and changed documents as they arrive. Re-embed everything only if you change the embedding model or the chunking, because vectors from different models can't be compared."
---

# Sizing a RAG System: Chunks, Embeddings, Storage and Cost

Retrieval-augmented generation (RAG) answers questions using your own documents: split them into chunks, turn each chunk into an embedding, find the chunks closest to each question, and send them to a language model with the question. Each step has a size and a cost, and they're easy to estimate before you build anything.

> **Plan yours:** The free [RAG Sizing & Cost Planner](https://techieshelp.com/apps/rag-planner) works out chunks, vector storage, RAM and the monthly cost and cost per question.

## Chunking

A **chunk** is the unit you retrieve. Too small and a chunk loses its meaning (a single sentence rarely stands alone); too large and one chunk covers several topics, so its embedding is blurred and you send the model a lot of irrelevant text. **256–1,024 tokens** suits most prose; shorter for FAQs and support articles, longer for dense technical documents.

**Overlap** repeats the end of one chunk at the start of the next so ideas aren't cut in half. 10–20% is usually enough; at 50% you embed most of the text twice.

A 4,000-token document with 512-token chunks and 64 tokens of overlap becomes nine chunks. Twenty thousand such documents become 180,000.

## Embeddings and storage

Embedding the corpus is a one-off cost (plus changes each month), and usually small: 180,000 chunks of 512 tokens is about 92 million tokens.

Storage is **dimensions × bytes per dimension** per chunk. A 1,536-dimension vector stored as 32-bit floats is 6 KB, so 180,000 chunks need about 1.1 GB, plus metadata, the stored text and the index (HNSW indexes add 30–100%). For fast search the vectors should fit in RAM. If they don't, shorten the vectors (many models support it), store them as 16-bit or 8-bit values, or use binary quantisation with re-scoring.

## The cost of each question

Every question is embedded (cheap), then the top-k chunks go to the model with your system prompt and the question. With five 512-token chunks that's about 3,000 input tokens before the answer. At 50,000 questions a month, **generation is usually 80–95% of the running cost**.

That shapes where to save:

- **Retrieve fewer, better chunks.** A re-ranker that scores the top 20–50 and keeps the best three or four improves answers and cuts tokens.
- **Use the smallest model that answers well.** Test a small model first; many RAG answers are straightforward.
- **Cache common questions** and their answers.
- **Keep the system prompt short.** It's sent with every question.

## Before going live

Build a test set of real questions with known answers, and measure how often the right chunk is retrieved (recall) and how often the answer is right. Tune chunk size, overlap and top-k against that test set: they matter more than which vector store you choose.
