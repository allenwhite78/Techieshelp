/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 2, guide 3: a private ChatGPT-style
 * assistant with Ollama and Open WebUI in Docker Compose, kept off the internet.
 * Sources checked 13 Dec 2026:
 * - Ollama Docker docs: `ollama/ollama`, models in /root/.ollama, NVIDIA Container Toolkit then
 *   `nvidia-ctk runtime configure --runtime=docker` and `--gpus=all`; `ollama run llama3.2` inside the container.
 * - Ollama FAQ: binds 127.0.0.1:11434 by default, OLLAMA_HOST changes it.
 * - Open WebUI quick start: `ghcr.io/open-webui/open-webui:main`, port 8080 in the container, data in
 *   /app/backend/data, OLLAMA_BASE_URL, WEBUI_SECRET_KEY from `openssl rand -hex 32` (keep it fixed or everyone is
 *   signed out when the container is recreated), first account is the administrator and sign-up turns itself off,
 *   update with `docker compose pull` then `docker compose up -d`.
 * - Docker Compose GPU support: deploy.resources.reservations.devices with driver nvidia, count, capabilities [gpu].
 * Here Ollama runs as a Compose service with no published port, so only Open WebUI can reach it; Open WebUI is published
 * on 127.0.0.1 for a reverse proxy or Tailscale. Run here: the compose file passes `docker compose config` (Docker
 * 29.10.1, Compose v5.8.1); no GPU or model download here.
 */
import type { GuideSeed } from '.'

const S = {
  ollamaDocker: { title: 'Ollama Docker image (Ollama docs)', url: 'https://docs.ollama.com/docker' },
  ollamaFaq: { title: 'Ollama FAQ', url: 'https://docs.ollama.com/faq' },
  webui: { title: 'Open WebUI quick start', url: 'https://docs.openwebui.com/getting-started/quick-start/' },
  gpu: { title: 'Enable GPU support (Docker Compose docs)', url: 'https://docs.docker.com/compose/how-tos/gpu-support/' },
  ports: { title: 'Port publishing and mapping (Docker docs)', url: 'https://docs.docker.com/engine/network/port-publishing/' },
}

const ENV = `mkdir -p ~/local-ai && cd ~/local-ai
umask 077
printf 'WEBUI_SECRET_KEY=%s\\n' "$(openssl rand -hex 32)" > .env
ls -l .env`

const COMPOSE = `cat > compose.yaml <<'EOF'
services:
  ollama:
    image: ollama/ollama
    restart: unless-stopped
    volumes:
      - ollama:/root/.ollama
    # No ports: only Open WebUI (on the same Compose network) can reach it.

  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    restart: unless-stopped
    depends_on:
      - ollama
    environment:
      - OLLAMA_BASE_URL=http://ollama:11434
      - WEBUI_SECRET_KEY=\${WEBUI_SECRET_KEY}
    volumes:
      - open-webui:/app/backend/data
    ports:
      - "127.0.0.1:{{webPort}}:8080"

volumes:
  ollama:
  open-webui:
EOF
docker compose config --quiet && docker compose up -d`

const GPU = `# compose.gpu.yaml: adds an NVIDIA GPU to the ollama service
cat > compose.gpu.yaml <<'EOF'
services:
  ollama:
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: all
              capabilities: [gpu]
EOF
docker compose -f compose.yaml -f compose.gpu.yaml up -d`

export const ollamaOpenWebuiDocker: GuideSeed = {
  slug: 'ollama-open-webui-docker',
  title: 'Ollama and Open WebUI: a private AI chat server with Docker',
  summary: 'Run local language models with Ollama and a ChatGPT-style web interface with Open WebUI, both in Docker Compose: Ollama unreachable from the network, Open WebUI on 127.0.0.1 behind a proxy or Tailscale, an NVIDIA GPU if you have one, and a fixed secret key.',
  outcome: 'By the end your team chats with models running on your own server, with no prompts leaving it. Ollama is reachable only by Open WebUI, and Open WebUI only through your reverse proxy or tailnet, with you as its administrator.',
  inShort: 'Create a .env with a random WEBUI_SECRET_KEY, then a compose.yaml with two services: ollama (no published port, models in a volume) and open-webui (OLLAMA_BASE_URL=http://ollama:11434, port 8080 published on 127.0.0.1). Add the GPU override if you have an NVIDIA card, pull a model, create the admin account first, then reach it through Caddy or Tailscale. Update with docker compose pull and up -d.',
  keyPoints: [
    { point: 'Nothing in this set-up authenticates requests to Ollama’s API, so it publishes no port: only Open WebUI talks to it, over the Compose network.' },
    { point: 'The first Open WebUI account becomes the administrator, so create it straight away.' },
    { point: 'Keep WEBUI_SECRET_KEY fixed in .env, or everyone is signed out whenever the container is recreated.' },
    { point: 'A GPU makes a huge difference; check what fits with the LLM VRAM calculator first.' },
    { point: 'Publish Open WebUI on 127.0.0.1 and reach it through a reverse proxy with HTTPS or over Tailscale.' },
  ],
  guideType: 'deploy',
  category: 'linux',
  vendors: ['ollama'],
  product: 'Ollama and Open WebUI',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Free software; the cost is the server, and a GPU with enough memory for the models you want',
  freeToTry: true,
  worksWith: 'Ollama and Open WebUI (main) container images on Docker Engine 29 and Compose v5, Ubuntu Server 24.04 LTS (December 2026)',
  licences: 'None for the software; check each model’s licence before you use it at work.',
  roles: [{ role: 'sudo on the server' }],
  prerequisites: [
    { item: 'Docker Engine and Compose installed (see the Docker guide).' },
    { item: 'Enough memory for the models you want (check with the LLM VRAM calculator), and for GPU use an NVIDIA card with the NVIDIA Container Toolkit installed.' },
    { item: 'Caddy (see the Caddy guide) or Tailscale (see the Tailscale guide) to reach it securely.' },
    { item: 'An acceptable-use policy for AI if staff will use it (our AI acceptable use policy generator can help).' },
  ],
  blastRadius: 'Adds two containers on {{serverName}}. Prompts and documents users upload stay on the server, in the open-webui volume.',
  productionWarning: 'Don’t publish Ollama’s port 11434 to the network: nothing in this set-up authenticates requests to it. Check each model’s licence before using it for work.',
  sceneSlug: 'guide-ollama-webui',
  variables: [
    { key: 'serverName', label: 'Server name', default: 'ai01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'webPort', label: 'Port for Open WebUI on 127.0.0.1', default: '3000', pattern: '^\\d{1,5}$' },
    { key: 'model', label: 'First model to pull', default: 'llama3.2', pattern: '^[a-z0-9._:-]{1,80}$', help: 'Any model from the Ollama library that fits your memory.' },
    { key: 'chatHost', label: 'Host name for Open WebUI', default: 'chat.contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
  ],
  steps: [
    {
      key: 'secret',
      title: 'Create a fixed secret key',
      diagramFocus: ['webui'],
      why: 'Open WebUI signs sessions with WEBUI_SECRET_KEY. If it changes, everyone is signed out whenever the container is recreated, so generate one and keep it in a file only root and you can read.',
      cli: { tool: 'other', code: ENV },
      watchOut: 'The .env file holds a secret: don’t commit it to Git or paste it anywhere. Back it up with your password manager or secrets store.',
      verify: { shell: 'bash', code: 'ls -l ~/local-ai/.env', expected: '-rw------- (readable by you only).' },
      rollback: 'Delete .env (everyone signs in again with a new key).',
      sources: [S.webui],
    },
    {
      key: 'compose',
      title: 'Run Ollama and Open WebUI with Compose',
      diagramFocus: ['ollama', 'webui'],
      why: 'Ollama publishes no port, so only containers on this Compose network (Open WebUI) can reach it at http://ollama:11434. Open WebUI is published on 127.0.0.1 only, for a reverse proxy or Tailscale in front.',
      cli: { tool: 'other', code: COMPOSE },
      watchOut: 'Without 127.0.0.1, Docker publishes the port on every interface and bypasses ufw. Models are large: make sure the disk holding Docker’s volumes has room.',
      verify: { shell: 'bash', code: 'docker compose ps\ncurl -sI http://127.0.0.1:{{webPort}} | head -1\nsudo ss -tlnp | grep -E ":11434|:{{webPort}}"', expected: 'Both services Up, an HTTP response from Open WebUI, and only 127.0.0.1:{{webPort}} listening (nothing on 11434 on the host).' },
      rollback: 'docker compose down (add -v to delete models and chats too).',
      sources: [S.ollamaDocker, S.webui, S.ports],
    },
    {
      key: 'gpu',
      title: 'Optional: give Ollama an NVIDIA GPU',
      diagramFocus: ['ollama'],
      why: 'Models run many times faster on a GPU with enough memory. Compose reserves the GPU for the ollama service.',
      cli: { tool: 'other', code: `# Once: after installing the NVIDIA Container Toolkit\nsudo nvidia-ctk runtime configure --runtime=docker\nsudo systemctl restart docker\n${GPU}` },
      watchOut: 'Install the NVIDIA driver and the NVIDIA Container Toolkit first (nvidia-smi should work on the host). Check what fits in your GPU’s memory with the LLM VRAM calculator.',
      verify: { shell: 'bash', code: 'docker compose exec ollama nvidia-smi', expected: 'Your GPU listed from inside the ollama container.' },
      rollback: 'docker compose -f compose.yaml up -d (without the GPU file).',
      sources: [S.ollamaDocker, S.gpu],
    },
    {
      key: 'model',
      title: 'Pull a first model',
      diagramFocus: ['ollama'],
      why: 'Ollama downloads models into its volume once; Open WebUI lists every model Ollama has.',
      cli: { tool: 'other', code: 'docker compose exec ollama ollama pull {{model}}\ndocker compose exec ollama ollama list' },
      watchOut: 'Check each model’s licence before using it for work. Start small: a model that doesn’t fit in memory runs very slowly or not at all.',
      verify: { shell: 'bash', code: 'docker compose exec ollama ollama run {{model}} "Say hello in five words"', expected: 'A short reply from the model.' },
      rollback: 'docker compose exec ollama ollama rm {{model}}',
      sources: [S.ollamaDocker],
    },
    {
      key: 'admin',
      title: 'Create the admin account straight away',
      diagramFocus: ['webui', 'users'],
      why: 'The first account created becomes the administrator, and open sign-up switches off once it exists. Creating it now stops anyone else claiming it.',
      cli: { tool: 'other', code: '# From your laptop, tunnel to the server and open http://localhost:{{webPort}}\nssh -L {{webPort}}:127.0.0.1:{{webPort}} {{serverName}}' },
      portal: {
        breadcrumb: [{ item: 'http://localhost:{{webPort}}' }, { item: 'Sign up' }],
        settings: [
          { setting: 'Name, email and password', value: 'Yours, with a password from your password manager' },
          { setting: 'Admin Panel → Users', value: 'Add other users yourself' },
        ],
      },
      verify: { expected: 'You’re signed in as the administrator, {{model}} is in the model list, and a test chat works.' },
      rollback: 'docker compose down -v removes the account and starts afresh (and deletes chats and models).',
      sources: [S.webui],
    },
    {
      key: 'publish',
      title: 'Reach it securely: Caddy or Tailscale',
      diagramFocus: ['proxy', 'users'],
      why: 'Open WebUI only listens on 127.0.0.1, so users reach it through a reverse proxy with HTTPS on your network, or over your tailnet.',
      cli: { tool: 'other', code: `# Caddy: add a site and reload\nsudo tee -a /etc/caddy/Caddyfile > /dev/null <<'EOF'\n\n{{chatHost}} {\n    reverse_proxy 127.0.0.1:{{webPort}}\n}\nEOF\nsudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy` },
      watchOut: 'Keep it on your internal network or tailnet unless you really mean it to be public. If {{chatHost}} must be reachable from the internet, put sign-in in front (for example Cloudflare Access) as well as Open WebUI’s own accounts.',
      verify: { shell: 'bash', code: 'curl -sI https://{{chatHost}} | head -1', expected: 'An HTTP/2 response over a valid certificate, from inside your network or tailnet.' },
      rollback: 'Remove the site block from the Caddyfile and reload Caddy.',
      sources: [S.webui],
    },
    {
      key: 'update',
      title: 'Update both',
      diagramFocus: ['ollama', 'webui'],
      why: 'New Ollama and Open WebUI releases arrive often. Pull and up recreates only what changed, keeping models, chats and the secret key.',
      cli: { tool: 'other', code: 'cd ~/local-ai\ndocker compose pull\ndocker compose up -d' },
      watchOut: 'Open WebUI’s main tag moves quickly; read its release notes before updating, and keep a copy of the open-webui volume if chats matter.',
      verify: { shell: 'bash', code: 'docker compose ps', expected: 'Both services Up, and you’re still signed in.' },
      rollback: 'Pin the previous image tags in compose.yaml and run docker compose up -d.',
      sources: [S.webui],
    },
  ],
  finalChecks: 'From your laptop, https://{{chatHost}} (or the SSH tunnel) shows Open WebUI, you’re the admin, and a chat with {{model}} works. From another machine, ports {{webPort}} and 11434 on the server don’t answer. After sudo reboot, both containers are back and you’re still signed in.',
  teardown: 'docker compose down -v in ~/local-ai, delete the folder (including .env), and remove the Caddy site block.',
  related: {
    tools: ['llm-vram-calculator', 'ai-model-selector', 'ai-acceptable-use-policy'],
    walkthroughs: ['llm-request-flow', 'rag-retrieval-augmented-generation'],
    articles: ['llm-vram-requirements-local-models', 'choosing-ai-model-hosting', 'small-local-ai-models-for-log-analysis'],
    cheatSheets: ['docker'],
    guides: ['docker-compose-ubuntu', 'tailscale-acls-remote-admin', 'caddy-reverse-proxy-automatic-https'],
  },
  nextSteps: [
    { label: 'Check what fits: LLM VRAM calculator', href: '/apps/llm-vram-calculator' },
    { label: 'Write an AI acceptable use policy', href: '/apps/ai-acceptable-use-policy' },
    { label: 'Local models for log analysis', href: '/articles/small-local-ai-models-for-log-analysis' },
  ],
  faqs: [
    { question: 'Does Ollama need a GPU?', answer: 'No, small models run on CPU, slowly. A GPU with enough memory for the model makes it many times faster.' },
    { question: 'Why doesn’t Ollama publish a port in this guide?', answer: 'Nothing here authenticates requests to Ollama’s API, so it stays on the Compose network where only Open WebUI can reach it.' },
    { question: 'Who becomes the Open WebUI administrator?', answer: 'The first account created. Sign-up switches off once that account exists, so create it straight away.' },
    { question: 'Why am I signed out every time I update Open WebUI?', answer: 'The WEBUI_SECRET_KEY changed. Keep a fixed key in .env as this guide does.' },
    { question: 'Do prompts leave my server?', answer: 'Not with local Ollama models: prompts, documents and chats stay on the server unless you add an external model provider in Open WebUI.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 2) from Ollama’s Docker and FAQ pages, Open WebUI’s quick start and Docker’s Compose GPU and port publishing pages. The two-service compose file combines the documented images, volumes and variables (OLLAMA_BASE_URL, WEBUI_SECRET_KEY) with Ollama on the Compose network instead of published; it passes docker compose config here. No GPU or model download here. “Prompts stay on the server” assumes no external providers are added in Open WebUI, and says so.',
}
