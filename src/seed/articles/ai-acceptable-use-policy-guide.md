---
title: "Writing an AI Acceptable Use Policy People Will Follow"
slug: ai-acceptable-use-policy-guide
excerpt: "Staff are already using AI tools, with or without permission. A short, practical acceptable use policy that names approved tools and says what data can go where prevents most problems. Here's what to put in it and what to leave out."
inShort: "A good AI acceptable use policy names the approved tools and the most sensitive data each may hold, says what needs human review and disclosure, and lists what’s not allowed. Offer approved tools rather than a ban, which only pushes people to personal accounts, and back a one-page staff summary with training."
category: ai
tags: [ai-governance, governance, compliance]
seoTitle: "How to Write an AI Acceptable Use Policy | Techies Help"
metaDescription: "What to include in an AI acceptable use policy: approved tools, data classification rules, human review, disclosure, prohibited uses, agents and training."
relatedApp: ai-acceptable-use-policy
keyTakeaways:
  - "Name the approved tools and the most sensitive data each may hold: that answers most staff questions."
  - "A ban without an approved alternative pushes people to personal accounts you can't see."
  - "Keep a one-page summary for staff, and back it with training."
faqs:
  - question: "Who should own the AI policy?"
    answer: "Usually IT or information security, with input from HR, legal and data protection. Name a role rather than a person so it survives staff changes."
  - question: "How often should we review it?"
    answer: "At least yearly, and whenever you approve a new tool or the law changes. AI products change quickly, so a six-month review is sensible at first."
  - question: "Does the EU AI Act apply to us?"
    answer: "If you provide or use AI systems in the EU, some obligations apply, including taking measures to support staff AI literacy (since February 2025, softened slightly by the 2026 Digital Omnibus). UK organisations serving EU customers should check with their legal advisers."
---

# Writing an AI Acceptable Use Policy People Will Follow

Most organisations already have AI in use: chat assistants on personal accounts, AI features switched on in SaaS tools, and developers using coding assistants. An AI acceptable use policy doesn't stop that. It channels it into tools you've checked, with rules people can remember.

> **Build yours:** The free [AI Acceptable Use Policy Generator](https://techieshelp.com/apps/ai-acceptable-use-policy) turns your choices into a full policy, a staff one-pager, a tool register and an ISO 42001 map.

## Start with the tools

The most useful part of the policy is a short table:

| Tool | Status | Most sensitive data allowed |
| --- | --- | --- |
| Microsoft 365 Copilot (work account) | Approved | Confidential |
| ChatGPT Business (company workspace) | Limited to named teams | Internal |
| Free consumer chatbots | Not allowed | None |

Before approving a tool, check its data terms: does it train on your inputs, where is data stored, how long is it kept, and is there a data processing agreement? Business and enterprise plans usually differ from free versions on all four.

Anything not listed is not approved, and the policy says how to ask for something new.

## Tie it to your classification

Staff already know (or should know) your information classification. Use it: "Confidential information may only go into tools approved for Confidential." Add a line on personal data. Only use tools that allow it, only the minimum needed, and never special category data without a data protection impact assessment.

## Human review

AI output can be fluent and wrong. Require a knowledgeable person to check it before it's used for:

- anything sent to customers or the public
- code going into production
- decisions about people, such as hiring, performance or eligibility
- legal, financial, medical or safety advice
- facts, figures and citations

Decisions about people matter most. UK GDPR restricts decisions made solely by automated means that have legal or similarly significant effects.

## Disclosure

Say when AI has been used where people would expect to know: customer chatbots, published content written mainly by AI, and generated images, audio or video. A one-line note is enough.

## What's not allowed

Keep the list short and concrete:

- passwords, keys and other credentials in prompts
- fully automated decisions about people
- deepfakes or impersonating real people
- using AI to get around security controls
- personal AI accounts for company work
- unapproved AI browser extensions, plug-ins and agents

Before pasting logs or configs, a [redaction tool](https://techieshelp.com/apps/ai-paste-redactor) helps strip secrets and identifiers.

## Agents

AI agents that send email, change records or run code are a step beyond chat. Either don't allow them yet, or require IT approval, least-privilege accounts, logging, and a person to approve actions that change data, send messages or spend money.

## Make it stick

- **Training.** A short session with real examples of good and bad use works better than the policy alone.
- **A one-pager.** Most people will only read a summary of dos and don'ts.
- **Easy reporting.** Make it clear that people who promptly report an honest mistake, such as pasting the wrong file, won't be penalised. Early reports limit the damage.
- **Review.** Revisit the tool list every few months; it will change.

## Standards

ISO/IEC 42001 is the international standard for AI management systems. Its Annex A controls cover AI policy, roles, resources, impact assessment, data, information for interested parties, use of AI systems and third-party relationships. An acceptable use policy covers several of those themes, but certification needs a full management system around it.
