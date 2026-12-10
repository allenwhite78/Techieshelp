---
title: "Writing CLAUDE.md and AGENTS.md: Instructions AI Coding Agents Follow"
slug: claude-md-agents-md-ai-coding-instructions
excerpt: "AI coding agents read an instructions file at the start of every session. A good one turns a capable stranger into someone who knows your build, your conventions and the mistakes to avoid. Here's what to put in it, and what to leave out."
inShort: "A good CLAUDE.md or AGENTS.md starts with the exact commands to install, build, test and lint, then adds specific rules about the mistakes agents actually make in your codebase. Keep it short and link to longer docs, because the file is loaded into every session."
category: ai
tags: [prompts, llm, documentation]
seoTitle: "Writing CLAUDE.md and AGENTS.md Files | Techies Help"
metaDescription: "What to put in CLAUDE.md, AGENTS.md and Copilot instruction files: commands, structure, rules and checks, how long they should be, and what to avoid."
relatedApp: agent-instructions-builder
keyTakeaways:
  - "Exact commands for install, build, test and lint are the most valuable lines in the file."
  - "Write rules about the mistakes agents actually make in your codebase, as specific instructions."
  - "Keep it short and link to longer docs: the file is loaded into every session."
faqs:
  - question: "Should I have both CLAUDE.md and AGENTS.md?"
    answer: "If your team uses several agents, keep one source of truth. Some teams maintain AGENTS.md and have CLAUDE.md import it; others generate both from the same content so they don't drift."
  - question: "Can I put instructions in subfolders?"
    answer: "Yes. Claude Code and AGENTS.md both support nested files that apply when working in that folder, which suits monorepos where each package has its own commands and conventions."
  - question: "Should the file include secrets or environment details?"
    answer: "Never. It's committed to the repository and read by tools. Point to where secrets live (a vault, environment variables) without including them."
---

# Writing CLAUDE.md and AGENTS.md: Instructions AI Coding Agents Follow

Every session with an AI coding agent starts from zero. It doesn't know how to run your tests, which folder holds generated code, or that the team never uses `any`. An instructions file (CLAUDE.md for Claude Code, AGENTS.md for many other agents, `.github/copilot-instructions.md` for GitHub Copilot) fixes that, and is the single biggest improvement most teams can make to agent output.

> **Write yours:** The free [Agent Instructions Builder](https://techieshelp.com/apps/agent-instructions-builder) turns one form into CLAUDE.md, AGENTS.md, Copilot instructions and a Cursor rule, with checks for secrets and vague rules.

## Start with the commands

An agent that can run the tests checks its own work; one that can't, guesses. List the exact commands:

- install dependencies (`npm ci`, `uv sync`)
- run locally
- build
- test, including how to run a single test
- lint, type check and format

These lines do more than any amount of prose.

## Describe the structure briefly

A few lines on where things live: routes, shared components, data access, migrations, generated code. Mention anything an agent shouldn't edit by hand, such as generated clients or migration files.

## Write rules about real mistakes

Generic advice ("write clean code", "follow best practices") changes nothing. Specific rules do:

- "Run the type checker and tests before saying a task is done."
- "Don't add dependencies without asking."
- "Server components by default; add 'use client' only for interactivity."
- "Never edit files in `src/db/migrations`; generate them."

The best source of rules is watching where agents go wrong in your codebase and writing one line to prevent each mistake.

## Keep it short

The file is loaded into every session, so every line costs context. Aim for well under 200 lines: commands, structure, key rules and a finish checklist. Link to longer documents (architecture, API conventions) for detail; Claude Code can import files with `@path`.

## Review it like code

Commit it, review changes in pull requests, and update it when conventions change. Out-of-date instructions are worse than none: an agent will faithfully follow a build command you stopped using months ago.

## What never to include

Secrets, tokens, real customer data and internal hostnames don't belong in a file that's committed and read by tools. Say where those live instead.
