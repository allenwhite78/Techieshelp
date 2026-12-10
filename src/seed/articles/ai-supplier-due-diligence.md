---
title: "AI Supplier Due Diligence: The Questions That Matter"
slug: ai-supplier-due-diligence
excerpt: "Your usual supplier questionnaire doesn't ask whether your data trains someone else's model, what an AI agent can do in your systems, or how the product handles prompt injection. Here are the AI-specific questions to ask, what good answers look like, and the red flags."
inShort: "Ask AI suppliers whether your prompts, files, outputs and logs train their models, and get “no training on our data” in the contract. For agents, find out what actions they can take, with what permissions, and whether a person approves them. Ask more when output reaches customers or affects decisions about people."
category: ai
tags: [ai-governance, compliance]
seoTitle: "AI Supplier Due Diligence Questions | Techies Help"
metaDescription: "AI-specific questions to ask suppliers: training on your data, retention, model providers, prompt injection, agent permissions and the EU AI Act."
relatedApp: ai-vendor-questionnaire
keyTakeaways:
  - "Get “no training on our data” in the contract, covering prompts, files, outputs, feedback and logs."
  - "For agents, ask what actions are possible, with what permissions, and whether a person can approve them."
  - "Size the review to the risk: more questions when output reaches customers or affects decisions about people."
faqs:
  - question: "What is a sub-processor in AI services?"
    answer: "Any third party that processes your data for the supplier, including the company providing the underlying model. Ask for the list and how you will be told about changes."
  - question: "Should we accept zero data retention?"
    answer: "Zero or short retention reduces risk, but check what it covers. Abuse monitoring, logs and caches sometimes keep data for a period even when the main service doesn't."
  - question: "How often should we reassess an AI supplier?"
    answer: "At least yearly, and whenever they change underlying models, add agent features, or you start using the product for more sensitive data or decisions."
---

# AI Supplier Due Diligence: The Questions That Matter

AI features are appearing in almost every product you already buy, and new AI suppliers arrive weekly. Standard security questionnaires cover encryption and access control, but miss the risks that are specific to AI.

> **Build your questionnaire:** The free [AI Vendor Security Questionnaire](https://techieshelp.com/apps/ai-vendor-questionnaire) sizes the questions to the risk, shows what good answers look like, and scores the replies.

## Size the review to the risk

A writing assistant with no company data needs a light check. A product that sees personal data, sends output to customers, influences decisions about people or takes actions in your systems needs the full set, plus a DPIA.

## Data use and training

- **Do you train on our data?** Good: no, by default and in the contract, for prompts, files, outputs, feedback and logs. Red flag: an opt-out in settings only.
- **How long do you keep it?** Good: a stated, configurable period and deletion at contract end.
- **Do people at your company read our content?** Good: only for specific abuse investigations, logged.
- **How is our data separated from other customers'?** Including search indexes, caches and memory features.

## Hosting and model providers

Ask where inference happens, which model providers sit underneath, under what terms, and how you'll hear about changes. A supplier using a consumer API without enterprise terms is a red flag.

## Security for AI

- **Prompt injection:** how do they stop instructions hidden in documents, emails or web pages from taking over? "The model is trained to ignore it" isn't enough.
- **Exfiltration:** can output leak data through links or images? External images shouldn't load automatically.
- **Permissions:** does the AI only answer from content the user can already open?
- **Logs:** can you get prompts, responses and tool calls into your SIEM?

## Agents

For products that act in your systems, ask what actions are possible, with what permissions, whether you can restrict them per tool, whether a person can approve risky actions, and how you stop and reverse what the agent did.

## Quality and governance

Ask how they test accuracy, hallucination and bias before releasing changes, whether you'll be told when the underlying model changes, and whether they have an AI management system such as ISO/IEC 42001.

## Law and contract

Ask for their EU AI Act role and classification if you have EU users, a data processing agreement and DPIA support, ownership of outputs, IP indemnity, incident notification timescales, and how you get your data back at exit.

Combine these with your usual supplier checks and record the answers. If a supplier can't answer the training and retention questions clearly, stop there.
