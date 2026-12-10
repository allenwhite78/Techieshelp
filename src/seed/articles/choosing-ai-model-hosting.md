---
title: "Choosing an AI Model: API, Cloud, Self-Hosted or On-Device?"
slug: choosing-ai-model-hosting
excerpt: "The model name matters less than where it runs, what data it sees and what it costs at your volume. Here's how to choose between buying an assistant, calling a vendor API, using your cloud's model service, self-hosting open weights, or not using an LLM at all."
inShort: "Decide where an AI model runs before choosing the model: buy an assistant, call a vendor API, use your cloud’s model service, self-host open weights or run on-device. Use the smallest model that passes your own evaluation set, and for answers from your documents focus on retrieval (RAG) rather than the model."
category: ai
tags: [llm, ai-governance]
seoTitle: "Choosing an AI Model and Where to Host It | Techies Help"
metaDescription: "How to choose between off-the-shelf assistants, vendor APIs, cloud-hosted models, small models, self-hosted open weights and on-device AI for your use case."
relatedApp: ai-model-selector
keyTakeaways:
  - "Decide the hosting pattern first: buy, vendor API, your cloud, self-hosted or on-device."
  - "Use the smallest model that passes your own evaluation set; route only hard cases to bigger ones."
  - "For answers from your documents, retrieval (RAG) matters more than which model you pick."
faqs:
  - question: "Which is the best AI model?"
    answer: "There isn't one. The leading families leapfrog each other every few months, and the best choice depends on your task, data, latency and budget. Test two or three on your own examples."
  - question: "Are open-weight models as good as hosted ones?"
    answer: "The best open models are close to hosted models for many everyday tasks, but usually behind on the hardest reasoning and coding. Their advantages are control, privacy and predictable cost at high volume."
  - question: "What is model routing?"
    answer: "Sending each request to the cheapest model likely to handle it, and escalating to a larger model only when needed. It can cut costs substantially without hurting quality."
---

# Choosing an AI Model: API, Cloud, Self-Hosted or On-Device?

New models arrive every few weeks, so choosing by name is a losing game. The decisions that last are about **where the model runs**, **what data it sees**, and **what it costs at your volume**. Get those right and you can swap models later.

> **Get a shortlist:** The free [AI Model Selector](https://techieshelp.com/apps/ai-model-selector) recommends model classes and hosting options from your task, data, latency, volume and team.

## Do you need to build anything?

If the goal is helping staff write, summarise and find things in their own documents, an off-the-shelf assistant such as Microsoft 365 Copilot, ChatGPT Business, Gemini for Workspace or Claude for Work is usually faster and safer than building. Spend the effort on fixing file permissions and training instead.

If the job is numeric prediction, forecasting or anomaly detection, a classic machine learning model is cheaper, faster and easier to explain than an LLM.

## The hosting options

| Option | Best when | Watch out for |
| --- | --- | --- |
| Vendor API | You want the most capable models and no infrastructure | Data goes to the vendor; check business terms |
| Your cloud's model service | You're on Azure, AWS or Google Cloud and need regional hosting and private networking | New models can arrive later; quotas vary |
| Small hosted model | High volume classification, extraction and routing | Weaker multi-step reasoning |
| Self-hosted open weights | Data must never leave your network, or volume is high and steady | You run the GPUs, scaling and patching |
| On-device | Offline use, or privacy on users' machines | Limited capability and context |

## Data sensitivity decides a lot

Public or low-sensitivity data can go to any reputable API under business terms that exclude training. Regulated data usually belongs in your own cloud tenancy and region, where your identity, logging and network controls apply. Data that must never leave your infrastructure means self-hosting or on-device models.

## Cost depends on volume

Per-token pricing is cheap at low volume and expensive at very high volume. Self-hosting has the opposite profile: GPUs cost the same whether busy or idle. For millions of simple calls, a small hosted model or a fine-tuned small model often beats both. The [token counter](https://techieshelp.com/apps/token-counter) and [LLM VRAM calculator](https://techieshelp.com/apps/llm-vram-calculator) help put numbers on it.

## Knowledge belongs in retrieval

If the AI needs to know about your policies, products or systems, don't expect the model to know them and don't fine-tune them in. Put the documents in a search index and retrieve the relevant passages for each question. Answers stay current and can cite sources.

## Evaluate before you commit

Collect 30 to 100 real examples with good answers. Run your shortlist against them and compare quality, speed and cost. Keep the set and rerun it whenever a model or prompt changes: models are updated often, and behaviour changes with them.
