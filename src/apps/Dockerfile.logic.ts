/** Multi-stage Dockerfiles for common stacks, and a best-practice linter for pasted Dockerfiles. Pure functions. */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'January 2027'
export const STANDARDS = ['Dockerfile syntax 1']
export const SOURCES: Source[] = [
  { label: 'Docker: Dockerfile reference', url: 'https://docs.docker.com/reference/dockerfile/' },
  { label: 'Docker: building best practices', url: 'https://docs.docker.com/build/building/best-practices/' },
  { label: 'Distroless images', url: 'https://github.com/GoogleContainerTools/distroless' },
  { label: '.NET 10 images use Ubuntu', url: 'https://learn.microsoft.com/dotnet/core/compatibility/containers/10.0/default-images-use-ubuntu' },
  { label: 'Docker official images: tags', url: 'https://github.com/docker-library/official-images' },
  { label: 'hadolint rules', url: 'https://github.com/hadolint/hadolint' },
]

export type Stack = 'node' | 'python' | 'dotnet' | 'go' | 'java' | 'static'
export type Inputs = { stack: Stack; version: string; port: number; entry: string; healthPath: string; distroless: boolean }

export const VERSIONS: Record<Stack, string> = { node: '24', python: '3.14', dotnet: '10.0', go: '1.27', java: '25', static: '1.30' }
export const ENTRIES: Record<Stack, string> = { node: 'dist/server.js', python: 'app:app', dotnet: 'MyApp.dll', go: './cmd/server', java: 'app.jar', static: 'dist' }
export const DEFAULTS: Inputs = { stack: 'node', version: VERSIONS.node, port: 3000, entry: ENTRIES.node, healthPath: '/healthz', distroless: false }

const hc = (i: Inputs, cmd: string) => (i.healthPath ? [`HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \\`, `  CMD ${cmd}`] : [])

export function generate(i: Inputs): string {
  const v = i.version
  const p = i.port
  switch (i.stack) {
    case 'node':
      return [
        '# syntax=docker/dockerfile:1',
        `FROM node:${v}-slim AS deps`,
        'WORKDIR /app',
        'COPY package.json package-lock.json ./',
        'RUN --mount=type=cache,target=/root/.npm npm ci',
        '',
        `FROM node:${v}-slim AS build`,
        'WORKDIR /app',
        'COPY --from=deps /app/node_modules ./node_modules',
        'COPY . .',
        'RUN npm run build && npm prune --omit=dev',
        '',
        i.distroless ? `FROM gcr.io/distroless/nodejs${v}-debian13:nonroot` : `FROM node:${v}-slim`,
        'WORKDIR /app',
        'ENV NODE_ENV=production',
        // distroless has no "node" user, so a named owner fails the build
        `COPY --from=build --chown=${i.distroless ? '65532:65532' : 'node:node'} /app/node_modules ./node_modules`,
        `COPY --from=build --chown=${i.distroless ? '65532:65532' : 'node:node'} /app/${i.entry.split('/')[0]} ./${i.entry.split('/')[0]}`,
        `COPY --from=build --chown=${i.distroless ? '65532:65532' : 'node:node'} /app/package.json ./`,
        ...(i.distroless ? [] : ['USER node']),
        `EXPOSE ${p}`,
        ...(i.distroless ? [] : hc(i, `node -e "fetch('http://localhost:${p}${i.healthPath}').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"`)),
        i.distroless ? `CMD ["${i.entry}"]` : `CMD ["node", "${i.entry}"]`,
      ].join('\n')
    case 'python':
      return [
        '# syntax=docker/dockerfile:1',
        `FROM python:${v}-slim AS build`,
        'ENV PIP_DISABLE_PIP_VERSION_CHECK=1 PYTHONDONTWRITEBYTECODE=1',
        'WORKDIR /app',
        'RUN python -m venv /venv',
        'ENV PATH="/venv/bin:$PATH"',
        'COPY requirements.txt .',
        'RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt gunicorn',
        '',
        `FROM python:${v}-slim`,
        'ENV PYTHONUNBUFFERED=1 PATH="/venv/bin:$PATH"',
        'RUN useradd --create-home --uid 10001 app',
        'WORKDIR /app',
        'COPY --from=build /venv /venv',
        'COPY --chown=app:app . .',
        'USER app',
        `EXPOSE ${p}`,
        ...hc(i, `python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://localhost:${p}${i.healthPath}').status==200 else 1)"`),
        `CMD ["gunicorn", "--bind", "0.0.0.0:${p}", "--workers", "2", "${i.entry}"]`,
      ].join('\n')
    case 'dotnet':
      return [
        '# syntax=docker/dockerfile:1',
        `FROM mcr.microsoft.com/dotnet/sdk:${v} AS build`,
        'WORKDIR /src',
        'COPY *.csproj ./',
        'RUN dotnet restore',
        'COPY . .',
        'RUN dotnet publish -c Release -o /app --no-restore',
        '',
        `FROM mcr.microsoft.com/dotnet/aspnet:${v}${i.distroless ? '-noble-chiseled' : ''}`,
        'WORKDIR /app',
        'COPY --from=build /app .',
        `ENV ASPNETCORE_HTTP_PORTS=${p}`,
        'USER $APP_UID',
        `EXPOSE ${p}`,
        `ENTRYPOINT ["dotnet", "${i.entry}"]`,
        '# No HEALTHCHECK: this image has no curl or wget, so one that used them would always report unhealthy.',
        '# Check the app from outside (Kubernetes probes, a load balancer), or add a small health-check program.',
      ].join('\n')
    case 'go':
      return [
        '# syntax=docker/dockerfile:1',
        `FROM golang:${v} AS build`,
        'WORKDIR /src',
        'COPY go.mod go.sum ./',
        'RUN --mount=type=cache,target=/go/pkg/mod go mod download',
        'COPY . .',
        `RUN --mount=type=cache,target=/root/.cache/go-build CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/app ${i.entry}`,
        '',
        'FROM gcr.io/distroless/static-debian13:nonroot',
        'COPY --from=build /out/app /app',
        `EXPOSE ${p}`,
        'USER nonroot:nonroot',
        'ENTRYPOINT ["/app"]',
        '# Distroless has no shell, so add a health check in the orchestrator (Kubernetes probes, Compose) instead',
      ].join('\n')
    case 'java':
      return [
        '# syntax=docker/dockerfile:1',
        `FROM eclipse-temurin:${v}-jdk AS build`,
        'WORKDIR /src',
        'COPY mvnw pom.xml ./',
        'COPY .mvn .mvn',
        'RUN --mount=type=cache,target=/root/.m2 ./mvnw -q dependency:go-offline',
        'COPY src src',
        'RUN --mount=type=cache,target=/root/.m2 ./mvnw -q package -DskipTests && cp target/*.jar /app.jar',
        '',
        `FROM eclipse-temurin:${v}-jre`,
        'RUN useradd --uid 10001 app',
        'WORKDIR /app',
        `COPY --from=build /app.jar ${i.entry}`,
        'USER app',
        `EXPOSE ${p}`,
        'ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"',
        ...hc(i, `curl --fail http://localhost:${p}${i.healthPath} || exit 1`),
        `ENTRYPOINT ["java", "-jar", "${i.entry}"]`,
      ].join('\n')
    case 'static':
      return [
        '# syntax=docker/dockerfile:1',
        `FROM node:${VERSIONS.node}-slim AS build`,
        'WORKDIR /app',
        'COPY package.json package-lock.json ./',
        'RUN npm ci',
        'COPY . .',
        'RUN npm run build',
        '',
        `FROM nginxinc/nginx-unprivileged:${v}-alpine`,
        `COPY --from=build /app/${i.entry} /usr/share/nginx/html`,
        `EXPOSE 8080`,
        ...hc(i, 'wget -qO- http://localhost:8080/ >/dev/null || exit 1'),
        '# nginx-unprivileged runs as a non-root user and listens on 8080',
      ].join('\n')
  }
}

export const DOCKERIGNORE = ['.git', '.github', '.vscode', '.idea', 'node_modules', 'bin', 'obj', '__pycache__', '*.pyc', '.venv', 'dist', 'target', '.env', '.env.*', '!.env.example', '*.pem', '*.key', 'Dockerfile*', 'docker-compose*.yml', 'README.md'].join('\n')

// ───────── Linter ─────────

export type Finding = { line: number; level: 'error' | 'warn' | 'info'; rule: string; msg: string }

export function lint(text: string): Finding[] {
  const out: Finding[] = []
  // join continuation lines but keep the first line number
  const lines: { n: number; s: string }[] = []
  let buf = ''; let start = 0
  text.split('\n').forEach((raw, k) => {
    const l = raw.replace(/\r$/, '')
    if (!buf) start = k + 1
    if (/^\s*#/.test(l)) return // Docker drops comment lines, even in the middle of a continued instruction
    buf += (buf ? ' ' : '') + l.replace(/\\\s*$/, '').trim()
    if (!/\\\s*$/.test(l)) { if (buf.trim()) lines.push({ n: start, s: buf.trim() }); buf = '' }
  })
  if (buf.trim()) lines.push({ n: start, s: buf.trim() })
  const ins = lines.map((l) => ({ ...l, op: l.s.split(/\s+/)[0].toUpperCase(), args: l.s.replace(/^\S+\s*/, '') }))
  const add = (line: number, level: Finding['level'], rule: string, msg: string) => out.push({ line, level, rule, msg })

  const froms = ins.filter((x) => x.op === 'FROM')
  if (!froms.length) add(1, 'error', 'DL-FROM', 'No FROM instruction.')
  const stageNames = new Set(froms.map((f) => f.args.match(/\sAS\s+(\S+)/i)?.[1]?.toLowerCase()).filter(Boolean))
  for (const f of froms) {
    const img = f.args.replace(/--platform=\S+\s*/, '').split(/\s+/)[0]
    if (stageNames.has(img.toLowerCase()) || img === 'scratch') continue
    if (!img.includes(':') && !img.includes('@')) add(f.n, 'warn', 'DL3006', `Pin a tag for ${img}: an untagged image means :latest, which changes under you.`)
    else if (/:latest$/.test(img)) add(f.n, 'warn', 'DL3007', `${img} uses :latest. Pin a version (and ideally a digest).`)
  }
  const final = froms.length ? ins.slice(ins.indexOf(froms[froms.length - 1])) : ins
  const finalImg = froms.length ? froms[froms.length - 1].args.replace(/--platform=\S+\s*/, '').split(/\s+/)[0] : ''
  const userLines = final.filter((x) => x.op === 'USER')
  const lastUser = userLines.length ? userLines[userLines.length - 1].args.trim() : ''
  if (!/nonroot|distroless|chiseled|unprivileged/i.test(finalImg) && (!lastUser || /^(root|0)(:|$)/.test(lastUser))) add(froms.length ? froms[froms.length - 1].n : 1, 'warn', 'USER', 'The final image runs as root. Create a user and add USER before CMD.')
  if (froms.length === 1 && /sdk|jdk|golang|-dev\b|build-essential/i.test(text)) add(froms[0].n, 'info', 'MULTISTAGE', 'Build tools end up in the final image. A multi-stage build keeps it smaller and safer.')
  if (!ins.some((x) => x.op === 'HEALTHCHECK') && !/distroless/i.test(finalImg)) add(1, 'info', 'HEALTHCHECK', 'No HEALTHCHECK. Fine on Kubernetes (use probes), useful for Docker and Compose.')
  let sawCopyAll = false
  for (const x of ins) {
    const a = x.args
    if (x.op === 'MAINTAINER') add(x.n, 'warn', 'DL4000', 'MAINTAINER is deprecated. Use LABEL org.opencontainers.image.authors="…".')
    if (x.op === 'ADD' && !/https?:\/\/|\.(tar|tgz|tar\.gz|tar\.xz)\b/.test(a)) add(x.n, 'warn', 'DL3020', 'Use COPY instead of ADD for local files; ADD also unpacks archives and fetches URLs.')
    if (x.op === 'ADD' && /https?:\/\//.test(a)) add(x.n, 'warn', 'ADD-URL', 'ADD from a URL isn’t verified. Download with curl and check a checksum instead.')
    if (x.op === 'RUN') {
      if (/apt-get\s+install/.test(a) && !/--no-install-recommends/.test(a)) add(x.n, 'info', 'DL3015', 'Add --no-install-recommends to apt-get install to keep the image small.')
      if (/apt-get\s+install/.test(a) && !/rm -rf \/var\/lib\/apt\/lists/.test(a)) add(x.n, 'info', 'DL3009', 'Remove the apt lists in the same RUN: && rm -rf /var/lib/apt/lists/*')
      if (/apt-get\s+install/.test(a) && !/apt-get\s+update/.test(a)) add(x.n, 'warn', 'APT-UPDATE', 'apt-get install without apt-get update in the same RUN uses a stale cached index.')
      if (/apt-get\s+upgrade|apt\s+upgrade|dist-upgrade/.test(a)) add(x.n, 'info', 'UPGRADE', 'Upgrading packages in the image makes builds unrepeatable. Use a newer base image instead.')
      if (/apk\s+add/.test(a) && !/--no-cache/.test(a)) add(x.n, 'info', 'DL3019', 'Use apk add --no-cache.')
      if (/pip\s+install/.test(a) && !/--no-cache-dir|--mount=type=cache/.test(a)) add(x.n, 'info', 'DL3042', 'Use pip install --no-cache-dir (or a cache mount).')
      if (/\bsudo\b/.test(a)) add(x.n, 'warn', 'DL3004', 'Don’t use sudo in a Dockerfile; switch USER instead.')
      if (/curl[^|]*\|\s*(ba)?sh|wget[^|]*\|\s*(ba)?sh/.test(a)) add(x.n, 'warn', 'PIPE-SH', 'Piping a download into a shell runs unverified code. Download, check the checksum, then run.')
      if (/^cd\s|&&\s*cd\s/.test(a)) add(x.n, 'info', 'DL3003', 'Use WORKDIR instead of cd.')
      if (/chmod\s+(-R\s+)?777/.test(a)) add(x.n, 'warn', 'CHMOD', 'chmod 777 makes files writable by anyone in the container.')
      if (/npm\s+install(?!\s+-g)/.test(a) && !/npm\s+ci/.test(a)) add(x.n, 'info', 'NPM-CI', 'Use npm ci for reproducible installs from package-lock.json.')
    }
    if (x.op === 'COPY' && /^(--\S+\s+)*\.\s+\.?\/?$|^(--\S+\s+)*\.\s+\S+$/.test(a.trim())) sawCopyAll = true
    if (x.op === 'RUN' && sawCopyAll && /npm (ci|install)|pip install -r|go mod download|dotnet restore|mvn.*dependency/.test(a)) add(x.n, 'info', 'CACHE', 'Dependencies are installed after copying all source, so every code change re-installs them. Copy the lock file and install first.')
    if ((x.op === 'ENV' || x.op === 'ARG') && /(PASSWORD|SECRET|TOKEN|API_?KEY|PRIVATE_KEY)\s*[= ]\s*\S+/i.test(a)) add(x.n, 'error', 'SECRET', 'A secret is baked into the image and visible in its history. Use build secrets (--mount=type=secret) or runtime environment variables.')
    if (x.op === 'EXPOSE' && /\b22\b/.test(a)) add(x.n, 'warn', 'SSH', 'Exposing SSH in a container is rarely needed; use docker exec or kubectl exec.')
    if ((x.op === 'CMD' || x.op === 'ENTRYPOINT') && !a.trim().startsWith('[')) add(x.n, 'info', 'DL3025', `${x.op} in shell form runs under /bin/sh, so your app doesn’t receive SIGTERM. Use JSON form: ${x.op} ["…"].`)
  }
  const cmds = final.filter((x) => x.op === 'CMD')
  if (cmds.length > 1) add(cmds[1].n, 'warn', 'DL4003', 'Only the last CMD takes effect.')
  return out.sort((a, b) => a.line - b.line)
}

export const LINT_SAMPLE = `FROM node:latest
MAINTAINER ops@example.com
RUN apt-get update && apt-get install -y curl
ENV API_KEY=sk_live_example
WORKDIR /app
COPY . .
RUN npm install
EXPOSE 3000
CMD npm start`
