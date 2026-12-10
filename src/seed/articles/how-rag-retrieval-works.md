---
title: "How RAG Retrieval Works: Chunks, Embeddings and Similarity"
slug: how-rag-retrieval-works
excerpt: "Retrieval-augmented generation lives or dies on whether it finds the right text. Here's how chunking, embeddings and similarity search work, why they beat keyword search for some questions, and where they fall down."
inShort: "RAG answers are only as good as the chunks retrieval finds, so chunking matters as much as the model. Embeddings find text with similar meaning even when it shares no words, keyword search finds exact terms, codes and names, and most production systems combine both with a reranker."
category: ai
tags: [rag, local-ai]
seoTitle: "How RAG Retrieval Works | Techies Help"
metaDescription: "How retrieval in RAG works: chunking documents, embeddings, cosine similarity, how semantic search differs from keyword search, and common failures."
relatedApp: semantic-search-playground
keyTakeaways:
  - "RAG answers are only as good as the chunks retrieval finds, so chunking matters as much as the model."
  - "Embeddings find text with similar meaning even when it shares no words; keyword search finds exact terms, codes and names."
  - "Most production systems combine both (hybrid search) and add a reranker."
faqs:
  - question: "Do I need a vector database?"
    answer: "For a few thousand chunks, no: comparing a query against every vector takes milliseconds. Vector databases matter at millions of chunks, or when you need filtering, updates and access control."
  - question: "Why does RAG return the wrong passage?"
    answer: "Usually because chunks are too big or too small, because the question uses exact codes or names that embeddings blur, or because the right document isn't in the index at all."
  - question: "Can embeddings run locally?"
    answer: "Yes. Small embedding models such as all-MiniLM-L6-v2 are tens of megabytes and run in a browser or on a laptop CPU."
---

# How RAG Retrieval Works: Chunks, Embeddings and Similarity

Retrieval-augmented generation (RAG) gives a language model relevant text from your own documents before it answers. When RAG gives a bad answer, the cause is often not the model but the retrieval: it found the wrong text, or none.

> **See it work:** The free [Semantic Search Playground](https://techieshelp.com/apps/semantic-search-playground) chunks your documents, embeds them with a small model running on your device, and shows similarity scores, keyword ranks and a map of the chunks.

## Step 1: chunking

Documents are split into chunks, because models have limited context and because a whole manual is too broad to match a specific question. Chunks can follow paragraphs, sentences or a fixed number of words, with some **overlap** so an idea split across a boundary still appears whole in one chunk.

Too big, and each chunk covers several topics, diluting the match. Too small, and the chunk lacks the context to be useful. For documentation, 100 to 300 words with 10 to 20% overlap is a common starting point.

## Step 2: embeddings

An embedding model turns each chunk into a vector: a list of a few hundred numbers. The model is trained so that texts with similar meaning get vectors pointing in similar directions. "Can't reach the shared drive from a hotel" and "network drives need the VPN" share almost no words but end up close together.

## Step 3: similarity search

The question is embedded the same way, then compared with every chunk using **cosine similarity**: 1 means the same direction, around 0 means unrelated. The top few chunks go to the language model as context.

## Semantic versus keyword search

Keyword search, usually BM25, scores chunks by shared terms, weighting rare words more. It's excellent for error codes, product names and exact phrases, which embeddings can blur. Semantic search is better when people describe a problem in their own words.

Production systems usually run both and merge the results (hybrid search), then use a reranker model to reorder the shortlist.

## Common failures

- The answer is split across two chunks, and neither scores well alone.
- The question contains an exact code, like an error number, that only keyword search finds.
- Similar documents (two versions of a policy) compete, and the old one wins.
- The right document was never indexed, or the user isn't allowed to see it.

Test retrieval on its own, with real questions, before judging the generated answers.
