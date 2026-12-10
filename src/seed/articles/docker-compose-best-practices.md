---
title: "Docker Compose Best Practices: Healthchecks, Secrets and Safe Ports"
slug: docker-compose-best-practices
excerpt: "A docker-compose.yml that works on your laptop can expose a database to the internet in production. Here's how to write Compose files with healthchecks, proper startup order, named volumes, .env files and pinned images."
inShort: "A production-ready Compose file drops the version: line, uses healthchecks with depends_on condition: service_healthy so apps wait for databases, and keeps data in named volumes. Don’t publish database ports, or bind them to 127.0.0.1, because Docker’s port publishing bypasses ufw and firewalld rules."
category: infrastructure
tags: [docker, devops]
seoTitle: "Docker Compose Best Practices | Techies Help"
metaDescription: "Docker Compose best practices: no version line, healthchecks and depends_on, named volumes, .env secrets, pinned images and safe port publishing."
relatedApp: docker-compose-builder
keyTakeaways:
  - "Drop the version: line; the Compose Specification ignores it."
  - "Use healthchecks with depends_on condition: service_healthy so apps wait for databases to be ready, not just started."
  - "Don't publish database ports, or bind them to 127.0.0.1; Docker's port publishing bypasses ufw and firewalld rules."
faqs:
  - question: "Is docker-compose the same as docker compose?"
    answer: "docker compose (with a space) is Compose v2, a Docker CLI plugin. The old Python docker-compose v1 is end of life; the YAML is largely the same."
  - question: "Should I use .env or Docker secrets?"
    answer: "A .env file kept out of Git is fine for most single-host deployments. Compose secrets mount values as files, which is better for passwords because they don't appear in docker inspect or the environment."
  - question: "Why can the internet reach my database when ufw blocks the port?"
    answer: "Docker writes its own iptables rules for published ports, ahead of ufw's. Bind to 127.0.0.1 or don't publish the port at all."
---

# Docker Compose Best Practices: Healthchecks, Secrets and Safe Ports

Docker Compose makes it easy to run an app with its database, cache and proxy on one host. It also makes it easy to ship passwords in plain text, start the app before the database is ready, or publish Postgres to the whole internet.

> **Build a Compose file:** The free [Docker Compose Builder](https://techieshelp.com/apps/docker-compose-builder) has presets for common services, adds healthchecks and dependencies, writes the matching .env file and warns about risky settings.

## A solid starting point

```yaml
services:
  app:
    image: ghcr.io/contoso/app:1.4.2
    restart: unless-stopped
    env_file: .env
    ports:
      - "127.0.0.1:8080:8080"
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      retries: 5

volumes:
  db-data:
```

## No version line

The top-level `version:` key is obsolete. Modern Compose follows the Compose Specification and ignores it, with a warning.

## Startup order that actually waits

A plain `depends_on: [db]` only waits for the container to start, not for Postgres to accept connections. Add a `healthcheck` to the dependency and use `condition: service_healthy`.

## Ports: publish as little as possible

- Services that only talk to each other need **no** `ports:`; containers on the same Compose network reach each other by service name (`db:5432`).
- Publish only what users need, usually through a reverse proxy.
- Bind admin and database ports to `127.0.0.1:`. Docker's published ports bypass host firewalls like ufw.

## Data in named volumes

Named volumes (`db-data:`) are managed by Docker and survive `docker compose down`. Bind mounts (`./data:/var/lib/...`) are fine for config files but can cause permission problems for databases. Remember `docker compose down -v` deletes named volumes.

## Secrets out of the file

Reference variables with `${NAME}` and keep values in a `.env` file next to the compose file, excluded from Git. Commit a `.env.example` instead. For passwords, Compose `secrets:` mount them as files under `/run/secrets/`, and many official images accept `*_FILE` variables to read them.

## Pin your images

`postgres:latest` changes under you. Pin a major or exact version (`postgres:17-alpine`, or a digest for strict reproducibility) and update deliberately.

## Restart policies and logs

Use `restart: unless-stopped` for services, and limit log growth with the json-file driver's `max-size` and `max-file` options so logs don't fill the disk.

**[Open the Docker Compose Builder →](https://techieshelp.com/apps/docker-compose-builder)**

Building the app image itself? Use the [Dockerfile Generator & Linter](https://techieshelp.com/apps/dockerfile-generator). Putting it behind HTTPS? Generate the proxy config with the [Reverse Proxy Config Generator](https://techieshelp.com/apps/reverse-proxy-generator).
