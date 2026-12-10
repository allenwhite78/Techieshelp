---
title: "How Much Will Your AI Feature Cost? Estimating LLM API Spend With Tokens, Caching and Batch"
slug: llm-api-cost-estimate-tokens-caching-batch
excerpt: "LLM pricing looks simple, a few dollars per million tokens, until the first monthly bill. Here's how token costs really add up, why output and long context cost more, and how caching and batch processing often matter more than which model you choose."
inShort: "LLM API cost depends on input tokens, including the system prompt, history and retrieved documents, and on output tokens, which typically cost four to eight times as much, with reasoning tokens billed as output. Prompt caching and batch processing, often 50% off, can cut costs more than switching models."
category: cloud-finops
tags: [ai, cost, api]
seoTitle: "How Much Will an LLM API Feature Cost? | Techies Help"
metaDescription: "Estimate LLM API costs: tokens per request, input vs output pricing, long-context tiers, and how prompt caching and batch processing cut the bill."
relatedApp: llm-cost-estimator
keyTakeaways:
  - "Input tokens include the system prompt, conversation history and any retrieved documents, not just the user's question."
  - "Output tokens typically cost four to eight times as much as input, and reasoning tokens are billed as output."
  - "Prompt caching and batch processing (often 50% off) can cut costs more than switching models."
faqs:
  - question: "How many tokens is a word?"
    answer: "In English, a token is roughly four characters or three-quarters of a word, so 1,000 words is about 1,300 tokens. Code and other languages vary, and each provider's tokeniser is different."
  - question: "Why are output tokens more expensive?"
    answer: "Output is generated one token at a time, which uses far more compute than reading input. Output is typically four to eight times the input price, and reasoning or thinking tokens are billed as output."
  - question: "When should I use the batch API?"
    answer: "For work that doesn't need an instant answer, such as overnight summaries or classification backlogs. Results come back within 24 hours at about half the price."
---

# How Much Will Your AI Feature Cost? Estimating LLM API Spend

Every organisation is building something with large language models: a support assistant, document summaries, ticket classification, a chatbot on the intranet. The proof of concept costs a few pounds. Then it goes to production, usage grows, and someone in finance asks why the AI line on the cloud bill is now bigger than the database.

LLM pricing looks simple, a price per million tokens, but the number of tokens per request is usually far higher than people expect, and a few design choices change the bill dramatically.

> **Estimate before you build:** The free [LLM Token & API Cost Estimator](https://techieshelp.com/apps/llm-cost-estimator) compares 13 current Claude, GPT and Gemini models for your workload, with prompt caching, batch discounts and long-context pricing built in.

## Tokens, briefly

LLMs read and write **tokens**, fragments of words. In English, a token is roughly **four characters, or three-quarters of a word**:

```text
1,000 words  ≈ 1,300 tokens
A 10-page document ≈ 5,000–7,000 tokens
```

Code, JSON, non-English text and unusual formatting usually use more tokens per word. Each provider has its own tokeniser, so the same text costs slightly different amounts on each.

## What you're actually paying for

Every request has two parts, priced separately:

**Input tokens**, everything you send:

- the **system prompt** (instructions, persona, rules, examples),
- the **conversation history**, which grows with every turn,
- **retrieved documents** in a RAG system,
- **tool definitions** if the model can call functions,
- the user's actual question, often the smallest part.

**Output tokens**, everything the model generates, including any **reasoning or "thinking" tokens** on models that reason before answering.

A typical support chatbot request might be a 2,000-token system prompt, 3,000 tokens of retrieved knowledge base articles, 1,500 tokens of history and a 50-token question: **6,550 input tokens** to produce a 300-token answer.

## Why output costs more

Reading input happens in parallel. Generating output happens **one token at a time**, which uses far more compute. So output tokens typically cost **four to eight times** the input price. Reasoning models can generate thousands of thinking tokens before the visible answer, all billed as output.

To keep output costs down: ask for concise answers, use structured output for classification and extraction, and choose reasoning effort deliberately rather than by default.

## The multiplier: volume

The per-request cost is small. The monthly cost is per-request cost **times requests per day times days**. Work it through:

```text
6,550 input tokens × $3 per million   = $0.0197
300 output tokens  × $15 per million  = $0.0045
Per request                           ≈ $0.024

5,000 requests a day × 30 days = 150,000 requests
Monthly                        ≈ $3,620
```

(Illustrative prices: check current rates for the models you're considering.)

That's for one feature. Usage of successful AI features tends to grow quickly once people find them useful.

## The two biggest levers

### Prompt caching

If the **start of your prompt is the same** across requests, such as a long system prompt, a product catalogue or a shared document, providers can **cache** it. Cached input tokens are charged at a small fraction of the normal input price on later requests, often around a tenth. Writing to the cache may cost a little extra.

For the chatbot above, caching the 2,000-token system prompt and a shared set of knowledge base articles can cut the input bill substantially. To benefit, structure prompts with the **unchanging content first** and the variable content last.

### Batch processing

Not everything needs an instant answer. Overnight summaries, document classification, backlog processing and evaluation runs can use **batch APIs**, which return results within 24 hours at around **50% off**.

Together, caching and batching often change the bill more than switching from one model to another.

## Long-context pricing

Several models charge **higher rates once a request passes a long-context threshold**, often 200,000 input tokens. A design that stuffs entire document libraries into every request can jump into the higher tier without anyone noticing. Better retrieval, sending only the relevant chunks, is usually cheaper and more accurate.

## Choosing a model on cost

Model prices vary by more than 10× between the smallest and largest models from the same provider. The cheapest approach is often:

- a **small, fast model** for classification, routing, extraction and simple answers,
- a **larger model** only where quality really needs it,
- and **testing on your own prompts**, because benchmarks don't predict how a model performs on your data.

Prices on Azure OpenAI, AWS Bedrock and Google Vertex AI can differ from the providers' own APIs, and enterprise agreements may include discounts.

## How the LLM Token & API Cost Estimator helps

The [LLM Token & API Cost Estimator](https://techieshelp.com/apps/llm-cost-estimator) turns a workload into a monthly figure:

- **Compare 13 models:** current Claude, GPT and Gemini models side by side, cheapest first, with a chart of monthly cost.
- **Caching and batch:** models prompt caching and the 50% batch discount, which often change the answer more than the model does.
- **Long-context pricing:** switches to the higher rates automatically when a request goes over a model's threshold.
- **Your own rates:** add negotiated, Azure, Bedrock or Vertex prices, and count tokens from a sample prompt without it leaving your browser.

## Budget before you launch

An AI feature that's a hit can become expensive quickly. Ten minutes with realistic token counts gives finance a number they can plan for, and shows you which design changes will keep it under control.

**[Open the LLM Token & API Cost Estimator →](https://techieshelp.com/apps/llm-cost-estimator)**

Planning the infrastructure around it? Choose the integration style with the [API & Integration Pattern Advisor](https://techieshelp.com/apps/integration-pattern-advisor), and check data transfer charges with the [Cloud Egress Cost Estimator](https://techieshelp.com/apps/egress-cost-estimator).
