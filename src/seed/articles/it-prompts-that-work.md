---
title: "Writing AI Prompts for IT Work That Actually Help"
slug: it-prompts-that-work
excerpt: "Most disappointing AI answers come from vague prompts. A few habits — a clear role, the exact format you want, your material in delimiters and explicit limits — make assistants genuinely useful for incident notes, change requests, KB articles and log triage."
inShort: "Useful AI prompts for IT work say who the assistant should be, what to produce, in what format and for whom. Put your source material in delimiters, tell the model not to invent missing details, keep sensitive data out, and check every output because assistants are confident even when wrong."
category: ai
tags: [prompts, llm]
seoTitle: "Writing AI Prompts for IT Work | Techies Help"
metaDescription: "How to write prompts that get useful results for IT tasks: roles, formats, delimiters and limits, with examples for incidents, changes and logs."
relatedApp: it-prompt-library
keyTakeaways:
  - "Say who the assistant should be, what to produce, in what format, and for whom."
  - "Put source material in delimiters and tell the model not to invent missing details."
  - "Check every output: assistants are confident even when wrong."
faqs:
  - question: "Should prompts be long or short?"
    answer: "As long as they need to be to remove ambiguity. A precise format and a few rules beat a long, chatty prompt."
  - question: "Can I reuse the same prompt in different assistants?"
    answer: "Yes. Well-structured prompts work across Copilot, ChatGPT, Claude and Gemini; only product-specific features differ."
  - question: "How do I stop the AI making things up?"
    answer: "Give it the source material, tell it to answer only from that material, and to write 'unknown' or ask a question when information is missing. Then check the output."
---

# Writing AI Prompts for IT Work That Actually Help

An AI assistant can turn a messy ticket thread into a clean handover note in seconds, or produce a confident, wrong answer that wastes an hour. The difference is usually the prompt.

> **Start from a template:** The free [IT Prompt Library](https://techieshelp.com/apps/it-prompt-library) has fill-in prompts for incidents, changes, RCAs, KB articles, logs, scripts and runbooks, and warns if you're about to paste something sensitive.

## Five habits that matter

**1. Give it a role.** "You are a senior service desk analyst" sets vocabulary, depth and priorities.

**2. Say exactly what to produce.** Name the headings, the length and the audience: "Use these headings: Current status, Impact, What has been tried, Next steps. Under 200 words, for the night shift."

**3. Put your material in delimiters.** Wrap notes, logs or drafts in triple quotes so the model can tell instructions from content.

**4. Set limits.** "Don't invent details; write 'unknown' where the notes don't say." "Don't include hostnames or names." "Plain English, no jargon."

**5. Ask for gaps.** "List anything missing that I should resolve before submitting." Assistants are good at spotting what isn't there when asked.

## Examples

**Log triage:** give the context ("users can't sign in to the VPN since 09:00"), the platform, and the log. Ask for the errors that matter in order, the two or three likely causes with evidence, and the next checks, safest first.

**Change requests:** give the change and the window. Ask for risk, implementation steps, test plan and a backout plan with a clear trigger point, then for any risks you've missed.

**Knowledge articles:** give your fix notes and the reader. Ask for a title in the user's words, symptoms, cause, numbered resolution steps and keywords.

**Executive briefings:** ask for business impact, options with cost and risk, a recommendation and the decision needed, in under 250 words.

## Keep sensitive data out

Before pasting logs, configs or emails, check your organisation's AI policy. Remove passwords, keys and tokens always, and usually IP addresses, hostnames, usernames and personal details. The [Safe-to-Paste Redactor](https://techieshelp.com/apps/ai-paste-redactor) does this with consistent placeholders and can put the details back into the answer.

## Always check

Treat output as a draft from a capable but overconfident colleague. Check facts, commands and figures before they go anywhere, especially scripts that change systems.
