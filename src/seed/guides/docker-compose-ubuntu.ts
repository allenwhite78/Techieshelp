/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), guide 2: Docker Engine and Compose on Ubuntu.
 * Sources checked 12 Dec 2026 on docs.docker.com:
 * - Install on Ubuntu: supported releases (26.10, 26.04 LTS, 24.04 LTS, 22.04 LTS), the remove-conflicting-packages
 *   command, the apt repository in deb822 .sources format with /etc/apt/keyrings/docker.asc, the five packages,
 *   `sudo docker run hello-world`, and the warning that published ports bypass ufw/firewalld.
 * - Linux post-install: the docker group "grants root-level privileges"; `usermod -aG docker`; systemctl enable;
 *   json-file logs grow without limit, the local driver rotates by default.
 * - local logging driver: daemon.json example, max-size default 20m, max-file default 5, applies to new containers only
 *   after a daemon restart.
 * - Port publishing: ports are reachable from outside by default; 127.0.0.1:8080:80 publishes to the host only; older
 *   than 28.0.0, hosts on the same L2 segment can reach localhost-published ports.
 * - Packet filtering and firewalls: Docker and ufw are incompatible; don't modify Docker's rules.
 * - Restart policies (no, on-failure, always, unless-stopped) and `docker compose up` (recreates changed services,
 *   --detach).
 * Run here: Docker 29.10.1 and Compose v5.8.1: the compose.yaml below passes `docker compose config`; `docker compose
 * pull`, `up --detach`, `ps` and `logs` help pages checked.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.docker.com'
const S = {
  install: { title: 'Install Docker Engine on Ubuntu', url: `${D}/engine/install/ubuntu/` },
  postinstall: { title: 'Linux post-installation steps for Docker Engine', url: `${D}/engine/install/linux-postinstall/` },
  local: { title: 'Local file logging driver', url: `${D}/engine/logging/drivers/local/` },
  ports: { title: 'Port publishing and mapping', url: `${D}/engine/network/port-publishing/` },
  firewall: { title: 'Packet filtering and firewalls', url: `${D}/engine/network/packet-filtering-firewalls/` },
  restart: { title: 'Start containers automatically', url: `${D}/engine/containers/start-containers-automatically/` },
  up: { title: 'docker compose up', url: `${D}/reference/cli/docker/compose/up/` },
  pull: { title: 'docker compose pull', url: `${D}/reference/cli/docker/compose/pull/` },
}

const REPO = `sudo apt update
sudo apt install ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "\${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
sudo apt update`

const DAEMON = `sudo tee /etc/docker/daemon.json > /dev/null <<'EOF'
{
  "log-driver": "local",
  "log-opts": {
    "max-size": "10m"
  }
}
EOF
sudo systemctl restart docker`

const COMPOSE = `mkdir -p ~/{{project}} && cd ~/{{project}}
cat > compose.yaml <<'EOF'
services:
  web:
    image: {{image}}
    restart: unless-stopped
    ports:
      - "127.0.0.1:{{hostPort}}:{{containerPort}}"
EOF
docker compose config --quiet && docker compose up --detach`

export const dockerComposeUbuntu: GuideSeed = {
  slug: 'docker-compose-ubuntu',
  title: 'Docker Engine and Compose on Ubuntu Server, set up safely',
  summary: 'Install Docker Engine and the Compose plugin on Ubuntu Server from Docker’s own repository, rotate container logs, keep published ports off the internet unless you mean it, and run and update a first Compose app.',
  outcome: 'By the end Docker and Compose are installed from Docker’s repository, container logs can’t fill the disk, and your first Compose app runs on 127.0.0.1 and restarts with the server, ready to sit behind a reverse proxy.',
  inShort: 'Remove Ubuntu’s own docker.io packages, add Docker’s apt repository and install docker-ce with the Compose plugin. Make the local logging driver the default so logs rotate. Remember the docker group is root-equivalent and published ports bypass ufw, so publish on 127.0.0.1 behind a reverse proxy. Then run a compose.yaml with a restart policy, and update with docker compose pull and up --detach.',
  keyPoints: [
    { point: 'Install from Docker’s apt repository; remove docker.io, podman-docker and similar packages first.' },
    { point: 'The docker group grants root-level privileges: only add administrators to it.' },
    { point: 'Published ports bypass ufw. Publish on 127.0.0.1 and put a reverse proxy in front.' },
    { point: 'The default json-file logs grow without limit; the local driver rotates by default.' },
    { point: 'docker compose pull, then up --detach, recreates only the services whose image or config changed.' },
  ],
  guideType: 'deploy',
  category: 'linux',
  vendors: ['docker'],
  product: 'Docker Engine',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'Free (Docker Engine and Compose are open source; Docker Desktop’s licensing doesn’t apply to Docker Engine on a server)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Ubuntu 22.04, 24.04 and 26.04 LTS; Docker Engine 29 and Compose v5 (December 2026)',
  licences: 'None.',
  roles: [{ role: 'An account with sudo on the server' }],
  prerequisites: [
    { item: 'An Ubuntu Server 22.04 LTS or later, hardened (see the Ubuntu Server hardening guide).' },
    { item: 'The image your app uses and the port it listens on inside the container.' },
  ],
  blastRadius: 'Installs a new service on {{serverName}}. Containers run with root-level access to the host through the Docker daemon, and any port you publish without an address is reachable from outside even with ufw enabled.',
  productionWarning: 'Don’t publish container ports without 127.0.0.1 on an internet-facing server: ufw won’t block them.',
  sceneSlug: 'guide-docker-compose',
  variables: [
    { key: 'serverName', label: 'Server name', default: 'web01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'adminUser', label: 'Admin user name', default: 'alex', pattern: '^[a-z_][a-z0-9_-]{0,31}$' },
    { key: 'project', label: 'Compose project folder', default: 'whoami', pattern: '^[a-z0-9][a-z0-9_-]{0,40}$' },
    { key: 'image', label: 'Container image', default: 'traefik/whoami:latest', pattern: '^[a-z0-9./:_@-]{1,200}$', help: 'A small test image that answers HTTP requests. Pin a version tag for real apps.' },
    { key: 'hostPort', label: 'Port on the host (127.0.0.1)', default: '8080', pattern: '^\\d{1,5}$' },
    { key: 'containerPort', label: 'Port inside the container', default: '80', pattern: '^\\d{1,5}$' },
  ],
  steps: [
    {
      key: 'remove-conflicts',
      title: 'Remove conflicting packages',
      diagramFocus: ['server'],
      why: 'Ubuntu’s own docker.io, docker-compose and podman-docker packages conflict with Docker’s packages. Removing them first avoids a mix of versions.',
      cli: { tool: 'other', code: 'sudo apt remove $(dpkg --get-selections docker.io docker-compose docker-compose-v2 docker-doc docker-buildx podman-docker containerd runc | cut -f1)' },
      watchOut: 'If nothing is installed, apt says there’s nothing to remove, which is fine. Existing images and volumes in /var/lib/docker aren’t deleted by this.',
      verify: { shell: 'bash', code: 'dpkg -l | grep -E "docker.io|podman-docker|containerd " || echo none', expected: 'none' },
      rollback: 'Reinstall the removed packages with sudo apt install <package>.',
      sources: [S.install],
    },
    {
      key: 'add-repo',
      title: 'Add Docker’s apt repository',
      diagramFocus: ['repo'],
      why: 'Docker’s repository gets you current Docker Engine and Compose releases and their security fixes through normal apt updates.',
      cli: { tool: 'other', code: REPO },
      verify: { shell: 'bash', code: 'apt-cache policy docker-ce | head -3', expected: 'A Candidate version from https://download.docker.com/linux/ubuntu.' },
      rollback: 'sudo rm /etc/apt/sources.list.d/docker.sources /etc/apt/keyrings/docker.asc && sudo apt update',
      sources: [S.install],
    },
    {
      key: 'install',
      title: 'Install Docker Engine and the Compose plugin',
      diagramFocus: ['engine'],
      why: 'These five packages are the engine, the CLI, containerd, and the Buildx and Compose plugins.',
      cli: { tool: 'other', code: 'sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin\nsudo docker run hello-world' },
      verify: { shell: 'bash', code: 'sudo docker version | grep -A1 "^Server"\ndocker compose version\nsystemctl is-enabled docker', expected: 'A Server: Docker Engine - Community section with its version, a Docker Compose version line, and enabled. hello-world printed “Hello from Docker!”.' },
      rollback: 'sudo apt purge docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin; delete /var/lib/docker and /var/lib/containerd only if you want to remove all images, containers and volumes.',
      sources: [S.install, S.postinstall],
    },
    {
      key: 'docker-group',
      title: 'Decide who may run docker without sudo',
      diagramFocus: ['engine'],
      why: 'Membership of the docker group grants root-level privileges on the host. Only people who already have sudo should be in it; everyone else uses sudo docker or nothing.',
      cli: { tool: 'other', code: 'sudo usermod -aG docker {{adminUser}}\n# Sign out and back in for the group to apply' },
      watchOut: 'Never add service accounts or shared accounts to the docker group. If you want containers without root on the host, look at Docker’s rootless mode instead.',
      verify: { shell: 'bash', code: 'id -nG {{adminUser}} | tr " " "\\n" | grep -x docker\ndocker run --rm hello-world', expected: 'docker, and hello-world runs without sudo after you sign in again.' },
      rollback: 'sudo gpasswd -d {{adminUser}} docker',
      sources: [S.postinstall],
    },
    {
      key: 'log-rotation',
      title: 'Make the local log driver the default',
      diagramFocus: ['engine'],
      why: 'The default json-file driver writes logs that grow until the disk fills. The local driver rotates by default (here 10 MB a file, 5 files per container).',
      cli: { tool: 'other', code: DAEMON },
      watchOut: 'It only applies to containers created after the restart. Recreate existing containers (docker compose up --detach --force-recreate) to move them over.',
      verify: { shell: 'bash', code: 'docker info 2>/dev/null | grep -i "logging driver"', expected: 'Logging Driver: local' },
      rollback: 'sudo rm /etc/docker/daemon.json && sudo systemctl restart docker',
      sources: [S.local, S.postinstall],
    },
    {
      key: 'first-app',
      title: 'Run a first Compose app on 127.0.0.1',
      diagramFocus: ['app', 'firewall'],
      why: 'Publishing on 127.0.0.1 makes the app reachable only from the server itself, so a reverse proxy (Caddy, for example) can serve it over HTTPS. Without the address, Docker publishes on every interface and bypasses ufw. The unless-stopped policy brings it back after a reboot unless you stopped it.',
      cli: { tool: 'other', code: COMPOSE },
      watchOut: 'Keep secrets out of compose.yaml: put them in a .env file next to it with chmod 600, or use Compose secrets. Pin image versions for real apps instead of latest.',
      verify: { shell: 'bash', code: 'docker compose ps\ncurl -s http://127.0.0.1:{{hostPort}} | head -5\nsudo ss -tlnp | grep :{{hostPort}}', expected: 'The web service Up, a response from the app, and the port listening on 127.0.0.1 only.' },
      rollback: 'docker compose down (add --volumes to delete its volumes too).',
      sources: [S.ports, S.firewall, S.restart, S.up],
    },
    {
      key: 'update',
      title: 'Update the app',
      diagramFocus: ['app', 'registry'],
      why: 'Pull fetches newer images; up --detach recreates only the services whose image or configuration changed, keeping their volumes.',
      cli: { tool: 'other', code: 'cd ~/{{project}}\ndocker compose pull\ndocker compose up --detach\ndocker image prune' },
      watchOut: 'Read the app’s release notes before pulling a new major version. Keep the previous image tag noted so you can roll back.',
      verify: { shell: 'bash', code: 'docker compose ps', expected: 'The service Up, with the new image in the IMAGE column.' },
      rollback: 'Set the image back to the previous tag in compose.yaml and run docker compose up --detach.',
      sources: [S.pull, S.up],
    },
  ],
  finalChecks: 'docker info shows Logging Driver: local. docker compose ps in ~/{{project}} shows the service Up. sudo ss -tlnp shows the app’s port on 127.0.0.1 only, and from another machine the port is closed. After sudo reboot, the container is running again.',
  teardown: 'docker compose down --volumes in the project folder, then delete the folder. To remove Docker entirely, purge the five packages, delete /var/lib/docker and /var/lib/containerd, and remove the docker.sources file and key.',
  related: {
    tools: ['docker-compose-builder', 'dockerfile-generator', 'port-lookup'],
    walkthroughs: ['container-build-deploy', 'vms-containers-serverless'],
    articles: ['docker-compose-best-practices', 'dockerfile-best-practices'],
    cheatSheets: ['docker', 'systemd-journalctl'],
    guides: ['ubuntu-server-hardening', 'caddy-reverse-proxy-automatic-https', 'github-actions-pull-only-deploy'],
  },
  nextSteps: [
    { label: 'Put Caddy in front with automatic HTTPS', href: '/guides/caddy-reverse-proxy-automatic-https' },
    { label: 'Docker Compose builder', href: '/apps/docker-compose-builder' },
    { label: 'Deploy from GitHub Actions by pull', href: '/guides/github-actions-pull-only-deploy' },
  ],
  faqs: [
    { question: 'Should I install docker.io from Ubuntu or docker-ce from Docker?', answer: 'Docker’s own instructions use its apt repository and docker-ce, and ask you to remove docker.io and related packages first, as they conflict.' },
    { question: 'Why can people reach my container even though ufw blocks the port?', answer: 'Docker routes traffic to published ports before ufw’s rules apply. Publish on 127.0.0.1 (for example 127.0.0.1:8080:80) and put a reverse proxy in front.' },
    { question: 'Is the docker group safe for normal users?', answer: 'No. Membership grants root-level privileges on the host. Treat it like sudo.' },
    { question: 'How do I stop Docker logs filling the disk?', answer: 'Make the local logging driver the default in /etc/docker/daemon.json and restart Docker. It applies to containers created afterwards; recreate existing ones.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (Linux wave, batch 1) from docs.docker.com: install on Ubuntu (repository commands verbatim, with ca-certificates and curl installed first as in Docker’s prerequisite line), post-install, local logging driver, port publishing, packet filtering and firewalls, restart policies, compose up and pull. Run here with Docker 29.10.1 and Compose v5.8.1: the compose.yaml passes docker compose config. The rootless-mode mention is a pointer only. traefik/whoami is a small public test image; readers replace it.',
}
