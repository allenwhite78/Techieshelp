---
title: ".gitignore and .editorconfig: Keep Repos Clean and Secrets Out"
slug: gitignore-and-editorconfig-guide
excerpt: "A good .gitignore keeps build output, editor clutter and secrets out of Git; a .editorconfig stops tabs-versus-spaces noise in every diff. Here's how both work and how to fix files you've already committed."
inShort: "A .gitignore only affects untracked files, so anything already committed must be removed with git rm --cached. Ignore secrets such as .env files, keys and certificates explicitly and commit an .env.example instead, and add an .editorconfig so every editor uses the same indentation and line endings."
category: dev-utilities
tags: [git]
seoTitle: ".gitignore and .editorconfig Guide | Techies Help"
metaDescription: "How .gitignore patterns work, what to ignore, keeping .env files and keys out of Git, untracking files already committed, and the basics of .editorconfig."
relatedApp: gitignore-generator
keyTakeaways:
  - ".gitignore only affects untracked files; anything already committed must be removed from the index with git rm --cached."
  - "Ignore secrets explicitly (.env, keys, certificates) and commit an .env.example instead."
  - ".editorconfig makes every editor use the same indentation and line endings, so diffs show real changes."
faqs:
  - question: "I committed a secret and then added it to .gitignore. Am I safe?"
    answer: "No. It's still in the Git history and possibly on the remote. Rotate the secret immediately; then remove it from history if you need to."
  - question: "Should I commit editor folders like .vscode?"
    answer: "Usually ignore them, but some teams commit shared settings such as .vscode/extensions.json. You can ignore the folder and un-ignore specific files with a ! rule."
  - question: "What's a global gitignore?"
    answer: "A personal ignore file for your machine (set with git config --global core.excludesFile), good for OS files like .DS_Store so they don't need adding to every repo."
---

# .gitignore and .editorconfig: Keep Repos Clean and Secrets Out

Two small files at the root of a repository save a lot of grief. `.gitignore` stops Git tracking files that don't belong there; `.editorconfig` makes everyone's editor format files the same way.

> **Generate both:** The free [.gitignore & .editorconfig Generator](https://techieshelp.com/apps/gitignore-generator) combines rules for your languages, tools, editors and OS, with a secrets section built in.

## How .gitignore patterns work

- `node_modules/`: a folder, anywhere in the repo.
- `*.log`: any file ending in .log.
- `/dist`: only at the repo root.
- `docs/*.pdf`: PDFs directly inside the docs folder next to this .gitignore (a slash in the middle anchors the pattern).
- `!.env.example`: un-ignore something an earlier rule matched.

Rules apply top to bottom, and later rules win. A `.gitignore` in a subfolder applies to that folder.

## What to ignore

- **Build output:** `dist/`, `build/`, `bin/`, `obj/`, `target/`.
- **Dependencies:** `node_modules/`, `.venv/`, `vendor/` (for most languages).
- **Tool state:** `.terraform/`, `*.tfstate`, `.pytest_cache/`.
- **Editors and OS:** `.idea/`, `.vscode/` (mostly), `.DS_Store`, `Thumbs.db`.
- **Logs and temp files:** `*.log`, `*.tmp`.

## Keep secrets out

Add a dedicated section and keep it near the top:

```text
.env
.env.*
!.env.example
*.pem
*.key
*.pfx
*.p12
secrets.*
```

Commit an `.env.example` with variable names and dummy values so others know what to set. Terraform state files deserve special mention: they often contain secrets in plain text, so keep state in a remote backend, never in Git.

## Fixing files already committed

`.gitignore` doesn't affect files Git already tracks. To stop tracking them without deleting your local copy:

```bash
git rm -r --cached node_modules
git rm --cached .env
git commit -m "Stop tracking ignored files"
```

If a secret was ever committed, **rotate it**. Removing it from the latest commit doesn't remove it from history, forks or clones.

## .editorconfig

`.editorconfig` is read by most editors (VS Code needs the EditorConfig extension). A sensible baseline:

```ini
root = true

[*]
charset = utf-8
end_of_line = lf
indent_style = space
indent_size = 2
insert_final_newline = true
trim_trailing_whitespace = true

[*.{ps1,psm1}]
end_of_line = crlf
indent_size = 4

[Makefile]
indent_style = tab
```

Override per language where conventions differ: tabs for Makefiles and Go, four spaces for Python and PowerShell.

**[Open the .gitignore & .editorconfig Generator →](https://techieshelp.com/apps/gitignore-generator)**

Worried something already slipped through? Paste files into the [Secrets Scanner](https://techieshelp.com/apps/secrets-scanner). Containerising the project? Build a [Dockerfile](https://techieshelp.com/apps/dockerfile-generator) next.
