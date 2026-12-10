---
title: "LLM Tokens and Context Windows, Explained"
slug: llm-tokens-context-window-explained
excerpt: "Every AI model limit and price is in tokens, not words. Here's what a token is, why the same text counts differently on different models, how to tell whether your documents will fit, and why filling the whole window is rarely the best idea."
inShort: "A token is roughly three quarters of an English word, and code, numbers and other languages use more. Your prompt, documents, chat history, tool definitions and the answer all share one context window, and long prompts cost more and make details easier to miss, so send only what matters."
category: ai
tags: [llm, prompts]
seoTitle: "LLM Tokens and Context Windows Explained | Techies Help"
metaDescription: "What a token is, how many words fit in a context window, why counts differ between GPT, Claude and Gemini, and how to stay within limits and budget."
relatedApp: token-counter
keyTakeaways:
  - "A token is roughly three quarters of an English word; code, numbers and other languages use more."
  - "Your prompt, documents, chat history, tool definitions and the answer all share one context window."
  - "Long prompts work but cost more and make details easier to miss, so send only what matters."
faqs:
  - question: "How many pages fit in a 200K token window?"
    answer: "About 150,000 English words, or roughly 300 pages of plain text at 500 words a page, before you reserve space for the answer. Tables, code and scanned text fit less."
  - question: "Do images use tokens?"
    answer: "Yes. Images are converted to tokens too, typically somewhere between a few hundred and a couple of thousand per image depending on size and model."
  - question: "Do reasoning models use more tokens?"
    answer: "Yes. Models that think before answering generate reasoning tokens that count towards the output limit and are billed as output, even when you don't see them."
---

# LLM Tokens and Context Windows, Explained

Every large language model reads and writes **tokens**: chunks of text that are often whole words, sometimes parts of words, and sometimes single characters. Context window limits, rate limits and prices are all counted in tokens, so it pays to know roughly how many you're using.

> **Check yours:** The free [Token Counter & Context Visualiser](https://techieshelp.com/apps/token-counter) estimates tokens for each part of a prompt, shows how much of the window it fills, and works out the cost per call.

## What a token is

Tokenizers are built from the text a model was trained on. Common words like "the" or "server" become one token; rarer words split into pieces; numbers split into groups of up to three digits. For English prose, a useful rule is:

- **1 token ≈ 4 characters ≈ ¾ of a word**
- **100 tokens ≈ 75 words**
- **1,000 words ≈ 1,300–1,400 tokens**

Code, JSON, log files, URLs and non-English text use more tokens for the same length, because they're full of symbols and unusual strings. Chinese and Japanese can use close to one token per character.

## Why counts differ between models

Each model family has its own tokenizer. OpenAI, Anthropic, Google, Meta and Mistral all split text differently, so the same document can be 10–15% more tokens on one model than another. For planning, an estimate is enough. For hard limits, use the provider's own counter: tiktoken for OpenAI, the count tokens endpoint in the Claude and Gemini APIs, or the model's tokenizer from Hugging Face for open-weight models.

## Everything shares the window

The context window holds everything the model sees and writes in one request:

1. The system prompt and instructions
2. Any documents or retrieved chunks
3. Earlier turns of the conversation
4. Tool and function definitions
5. Images and files
6. The answer, including any hidden reasoning tokens

A request fails, or the oldest content is dropped, if the total goes over. Always leave room for the answer: a long report or a reasoning model can easily need several thousand tokens.

## Bigger isn't always better

By late 2026 many hosted models accept a million tokens, and most open-weight models handle 128K. But a full window has costs:

- **Price.** You pay for every input token on every call. A 500K-token prompt sent a thousand times a day adds up quickly, even with caching.
- **Speed.** Long prompts take longer to process before the first word appears.
- **Accuracy.** Models are generally better at using information near the start and end of a prompt than details buried in the middle of a very long one.

If only part of a document is relevant, send that part. For large document sets, retrieval-augmented generation (RAG) finds the relevant chunks and sends only those. The [RAG Sizing & Cost Planner](https://techieshelp.com/apps/rag-planner) helps size that.

## Keeping prompts lean

- Remove boilerplate: headers, footers, signatures and repeated disclaimers.
- Convert tables to compact CSV rather than formatted text.
- Summarise long chat histories instead of resending every turn.
- Put stable content (instructions, reference documents) first, so prompt caching can reuse it cheaply.
- Watch for pasted logs: thousands of near-identical lines can usually be trimmed to a sample and a count.

## Estimating cost

Cost per call is:

`input tokens × input price + output tokens × output price`

with prices usually quoted per million tokens. Output is typically several times dearer than input, so a short prompt with a long answer can cost more than a long prompt with a short one. Multiply by calls per day to see whether a design is affordable before you build it.
