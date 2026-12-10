---
title: "Dockerfile Best Practices: Small, Secure, Fast-Building Images"
slug: dockerfile-best-practices
excerpt: "Most Dockerfiles run as root, ship build tools to production and rebuild everything on every change. Here's how multi-stage builds, layer ordering, non-root users and pinned bases fix that."
inShort: "Use multi-stage builds to keep compilers and dev dependencies out of the final image, and copy dependency manifests and install them before copying source so code changes rebuild quickly. Run as a non-root user, pin base image versions, and never put secrets in ENV or ARG."
category: dev-utilities
tags: [docker, devops, security]
seoTitle: "Dockerfile Best Practices | Techies Help"
metaDescription: "Dockerfile best practices: multi-stage builds, layer order for caching, non-root users, pinned base images, .dockerignore, exec-form CMD and no secrets."
relatedApp: dockerfile-generator
keyTakeaways:
  - "Multi-stage builds keep compilers and dev dependencies out of the final image."
  - "Copy dependency manifests and install before copying source, so code changes don't reinstall everything."
  - "Run as a non-root user, pin base image versions, and never put secrets in ENV or ARG."
faqs:
  - question: "Alpine, slim or distroless?"
    answer: "Slim Debian-based images are the safest default. Alpine is smaller but uses musl, which occasionally breaks native modules. Distroless and chiseled images are smallest and have no shell, which is great for security but harder to debug."
  - question: "COPY or ADD?"
    answer: "COPY. ADD also extracts archives and fetches URLs, which is surprising and rarely what you want."
  - question: "How do I use a secret during the build?"
    answer: "Use a BuildKit secret mount (RUN --mount=type=secret,id=npmrc ...). It's available to that step only and isn't stored in any layer."
---

# Dockerfile Best Practices: Small, Secure, Fast-Building Images

A Dockerfile that works is easy. One that builds quickly, produces a small image, runs without root and doesn't leak secrets takes a few deliberate choices.

> **Generate or lint one:** The free [Dockerfile Generator & Linter](https://techieshelp.com/apps/dockerfile-generator) writes multi-stage Dockerfiles for Node, Python, .NET, Go and Java, and checks a pasted Dockerfile against common mistakes.

## Multi-stage builds

Build in one stage, run in another:

```dockerfile
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

The final image has no compilers, no dev dependencies and no source you didn't need.

## Order layers for caching

Docker reuses a layer if nothing it depends on has changed. Copy the dependency manifest and install **before** copying source code. Then a code change rebuilds only the last few layers, not the whole dependency install. BuildKit cache mounts (`RUN --mount=type=cache,target=/root/.npm npm ci`) speed this up further.

## Don't run as root

Containers run as root by default, and a container escape from root is far more serious. Create or use a non-root user (`USER node`, `USER app`, or `USER 1000`) and make sure it can read what it needs.

## Pin the base image

`FROM python:latest` can change major version overnight. Use a specific tag (`python:3.13-slim`) and update it deliberately; pin a digest if you need strict reproducibility.

## Keep secrets out

- Never `ENV API_KEY=...` or `ARG PASSWORD=...`: both are visible in the image history.
- Use BuildKit secret mounts for build-time credentials.
- Pass runtime secrets as environment variables or mounted files when the container starts.
- Add a `.dockerignore` that excludes `.env`, `.git`, keys and `node_modules`.

## Use exec form for CMD

`CMD ["node", "server.js"]` (exec form) runs your process as PID 1 so it receives stop signals. `CMD node server.js` (shell form) runs it under `/bin/sh`, which may not pass SIGTERM on, so containers take ten seconds to stop and get killed.

## Add a healthcheck

A `HEALTHCHECK` lets Docker and Compose know when the app is actually ready, not just running. Orchestrators like Kubernetes use their own probes instead.

## Scan the result

Run an image scanner (Docker Scout, Trivy or your registry's built-in scanning) in your pipeline, and rebuild regularly to pick up base image security fixes.

**[Open the Dockerfile Generator & Linter →](https://techieshelp.com/apps/dockerfile-generator)**

Running it with a database? Use the [Docker Compose Builder](https://techieshelp.com/apps/docker-compose-builder). Building it in CI? Start with the [CI/CD Pipeline YAML Generator](https://techieshelp.com/apps/cicd-pipeline-generator).
