---
title: "Leaked Secrets: Finding Keys and Passwords in Code, Config and Logs"
slug: finding-secrets-in-code-and-logs
excerpt: "API keys and passwords end up in Git repos, tickets and pasted logs every day. Here's where they hide, how scanners recognise them, and what to do the moment you find one: rotate first."
inShort: "Secrets leak through Git history, config files, CI logs, screenshots and pasted tickets. If one is exposed, rotate it first, because deleting the file doesn’t un-leak it, then prevent repeats with a secrets manager, pre-commit and push-protection scanning, and short-lived credentials."
category: security
tags: [devops, secrets]
seoTitle: "Finding Leaked Secrets in Code and Logs | Techies Help"
metaDescription: "Where secrets leak (Git, config, logs, tickets), how scanners spot AWS, Azure and GitHub keys, what to do when you find one, and how to prevent it."
relatedApp: secrets-scanner
keyTakeaways:
  - "Secrets leak through Git history, config files, CI logs, screenshots and pasted tickets."
  - "If a secret has been exposed, rotate it first, then clean up: deleting the file doesn't un-leak it."
  - "Prevent repeats with a secrets manager, pre-commit and push-protection scanning, and short-lived credentials."
faqs:
  - question: "Is a private repository safe for secrets?"
    answer: "No. Everyone with access, every clone, every fork and every CI log can see them, and repositories are sometimes made public by mistake."
  - question: "What should replace hard-coded secrets?"
    answer: "A secrets manager (Azure Key Vault, AWS Secrets Manager, HashiCorp Vault), environment variables injected at runtime, and managed identities or OIDC so many secrets aren't needed at all."
  - question: "Do scanners find everything?"
    answer: "No. Provider keys with fixed prefixes are easy to spot; a password assigned to a variable called 'x' isn't. Scanning reduces risk; it doesn't remove it."
---

# Leaked Secrets: Finding Keys and Passwords in Code, Config and Logs

Credentials leak in boring ways: a connection string committed with a quick fix, a debug log pasted into a ticket, a config file attached to a vendor case. Attackers scan public repositories for keys within minutes of a push.

> **Scan something now:** The free [Secrets Scanner](https://techieshelp.com/apps/secrets-scanner) finds cloud keys, tokens, private keys and passwords in pasted code, config or logs, and gives you a redacted copy. It runs entirely in your browser.

## Where secrets hide

- **Git history:** a key removed in the latest commit is still in every earlier one.
- **Config files:** `appsettings.json`, `.env`, `web.config`, Terraform variables and state.
- **CI/CD logs:** scripts that echo variables, or verbose tool output.
- **Connection strings and URLs:** `Password=...`, `https://user:pass@host`.
- **Tickets, chat and email:** pasted errors and configs.
- **Screenshots** of terminals and portals.
- **Container images:** `ENV` lines and copied config files.

## How scanners recognise them

Many providers use recognisable formats:

- AWS access keys start with `AKIA` or `ASIA`.
- GitHub tokens start with `ghp_`, `gho_` or `github_pat_`.
- Slack tokens start with `xoxb-` or `xoxp-`.
- Azure storage connection strings contain `AccountKey=`.
- Private keys begin with `-----BEGIN ... PRIVATE KEY-----`.

For generic passwords, scanners look at variable names (`password`, `secret`, `apiKey`) and the randomness (entropy) of the value, while ignoring placeholders like `${DB_PASSWORD}` or `changeme`.

## You found one: what now?

1. **Rotate it immediately.** Create a new secret, update what uses it, and revoke the old one. Assume it's been copied.
2. **Check for use.** Review the provider's logs for activity with the exposed credential since it leaked.
3. **Then clean up.** Remove it from the file, and if it was in Git, consider rewriting history with git filter-repo. Rewriting doesn't help if the key wasn't rotated.
4. **Record it** as a security incident, even if nothing was misused.

## Stop it happening again

- **Use a secrets manager** and reference secrets at runtime.
- **Remove secrets entirely** where you can: managed identities in Azure, IAM roles in AWS, OIDC federation for pipelines.
- **Scan before code lands:** pre-commit hooks (such as gitleaks) and GitHub push protection block commits containing known secret formats.
- **Ignore secret files** in `.gitignore` and `.dockerignore`.
- **Mask secrets in CI logs** and avoid `set -x` around anything sensitive.
- **Redact before sharing** logs and configs with vendors or AI tools.

**[Open the Secrets Scanner →](https://techieshelp.com/apps/secrets-scanner)**

Cleaning a log before sharing it? The [Log & Config Sanitizer](https://techieshelp.com/apps/log-sanitizer) masks IPs, hostnames and emails too. Setting up a repo? Generate a [.gitignore](https://techieshelp.com/apps/gitignore-generator) that keeps secret files out.
