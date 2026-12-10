---
title: "Secure CI/CD Pipelines in GitHub Actions and Azure DevOps"
slug: secure-cicd-pipelines-github-actions-azure-devops
excerpt: "A pipeline has the keys to production, so it deserves the same care as production. Here's how to structure build, test and deploy stages, cache dependencies, and lock down tokens, actions and pull requests."
inShort: "Give a CI/CD pipeline’s token read-only permissions by default and grant more per job only where needed. Pin third-party actions to a full commit SHA kept current with Dependabot, use OIDC federation to cloud providers instead of long-lived secrets, and require approvals for production."
category: dev-utilities
tags: [devops, security]
seoTitle: "Secure CI/CD Pipelines: GitHub and Azure | Techies Help"
metaDescription: "Build secure CI/CD pipelines in GitHub Actions and Azure DevOps: stages, caching, read-only tokens, pinned actions, OIDC instead of secrets, and approvals."
relatedApp: cicd-pipeline-generator
keyTakeaways:
  - "Give the pipeline token read-only permissions by default and grant more per job only where needed."
  - "Pin third-party actions to a full commit SHA, and keep them updated with Dependabot."
  - "Use OIDC federation to cloud providers instead of long-lived secrets, and require approvals for production."
faqs:
  - question: "Should pull requests deploy?"
    answer: "Pull requests should build and test, never deploy to shared environments, and pull requests from forks shouldn't get access to secrets."
  - question: "Why pin actions to a commit SHA?"
    answer: "Tags like v4 can be moved by the action's owner or an attacker who compromises them. A full SHA can't change, so you run exactly the code you reviewed."
  - question: "What is OIDC in a pipeline?"
    answer: "The pipeline gets a short-lived token from GitHub or Azure DevOps that Azure, AWS or GCP trusts directly, so no cloud password or key is stored as a secret."
---

# Secure CI/CD Pipelines in GitHub Actions and Azure DevOps

A CI/CD pipeline builds your code, runs your tests and deploys to production. That means it holds credentials to production, runs code from pull requests and pulls in third-party actions. Treat it like a production system.

> **Generate a pipeline:** The free [CI/CD Pipeline YAML Generator](https://techieshelp.com/apps/cicd-pipeline-generator) writes GitHub Actions or Azure Pipelines YAML for Node, .NET, Python, Go, Docker and Terraform, with secure defaults and staged deployments.

## A sensible shape

1. **Build and test** on every push and pull request: install, lint, test, build.
2. **Publish an artifact or image** once, from the main branch.
3. **Deploy to staging** automatically.
4. **Deploy to production** from the same artifact, after approval.

Build once and promote the same artifact, rather than rebuilding for each environment, so production gets exactly what you tested.

## Lock down the token

In GitHub Actions, set the default token to read-only at the top of the workflow and raise it per job:

```yaml
permissions:
  contents: read

jobs:
  release:
    permissions:
      contents: write
      packages: write
```

In Azure DevOps, limit the job authorisation scope to the current project and restrict which pipelines can use each service connection.

## Pin third-party actions

```yaml
- uses: actions/checkout@<full commit SHA>  # v4
```

Pinning to a full commit SHA means a compromised or retagged action can't change what runs. Dependabot (or Renovate) can keep the pins up to date with reviewable pull requests.

## No long-lived cloud secrets

Use **OpenID Connect (OIDC)** federation: Azure (workload identity federation), AWS (IAM role with a GitHub OIDC provider) and GCP all accept the pipeline's short-lived token directly. There's no client secret to leak or rotate. Azure DevOps service connections support workload identity federation too.

## Pull requests

- Pull requests run build and test only.
- Workflows triggered by forks don't get secrets. Be very careful with `pull_request_target`, which runs with secrets in the context of the base repository.
- Require the build to pass before merging with branch protection or rulesets.

## Environments and approvals

GitHub environments and Azure DevOps environments can require reviewers, restrict which branches deploy, and hold environment-specific secrets. Use them for production.

## Speed: cache dependencies

Cache package managers (npm, NuGet, pip, Go modules) keyed on the lock file hash. Cancel superseded runs on the same branch with a concurrency group so pushes don't queue behind each other.

## Keep the pipeline in the repo

YAML pipelines live next to the code, get reviewed in pull requests, and have history. Avoid classic UI-defined pipelines for anything new.

**[Open the CI/CD Pipeline YAML Generator →](https://techieshelp.com/apps/cicd-pipeline-generator)**

Building a container in the pipeline? Start with the [Dockerfile Generator & Linter](https://techieshelp.com/apps/dockerfile-generator). Deploying infrastructure? Use the [Terraform & Bicep Snippet Generator](https://techieshelp.com/apps/iac-snippet-generator).
