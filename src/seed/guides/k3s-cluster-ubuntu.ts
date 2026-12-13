/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 4, guide 2: a small k3s cluster on Ubuntu
 * Server (one server, agents), firewalled to the node network, with kubeconfig on an admin workstation.
 * Sources checked 13 Dec 2026:
 * - K3s quick start: curl -sfL https://get.k3s.io | sh -; kubeconfig at /etc/rancher/k3s/k3s.yaml; node token at
 *   /var/lib/rancher/k3s/server/node-token; agents join with K3S_URL=https://myserver:6443 and K3S_TOKEN.
 * - Requirements: server 2 cores and 2 GB RAM, agent 1 core and 512 MB; inbound TCP 6443 (agents → servers), UDP 8472
 *   (Flannel VXLAN, all nodes), TCP 10250 (kubelet, all nodes), UDP 51820/51821 (Flannel WireGuard), TCP 2379-2380
 *   (embedded etcd HA); the VXLAN port must not be exposed to the world; ufw: allow 6443/tcp and from 10.42.0.0/16 and
 *   10.43.0.0/16 (update if the pod or service CIDRs change).
 * - Cluster access: copy k3s.yaml to ~/.kube/config and replace the server field with the server's IP or name; the file
 *   grants system:admin.
 * - Manual upgrades: re-run the install script with the same configuration, INSTALL_K3S_CHANNEL or INSTALL_K3S_VERSION;
 *   servers first one at a time, then agents; don't skip minor versions.
 * - Uninstall: /usr/local/bin/k3s-uninstall.sh (server), k3s-agent-uninstall.sh (agent); deletes the local datastore and
 *   local-storage volumes; delete a node from the cluster before it rejoins.
 * Departure from the docs: the 6443 ufw rule is limited to the node subnet (the docs allow it from anywhere), and the
 * node-to-node ports from the requirements table are allowed from the node subnet only.
 * Not run here: k3s itself (the install script would turn this workspace into a node). The ufw rules were checked with
 * ufw's own syntax on Ubuntu 24.04 (ufw --dry-run).
 */
import type { GuideSeed } from '.'

const K = 'https://docs.k3s.io'
const S = {
  quick: { title: 'Quick-start guide (K3s)', url: `${K}/quick-start` },
  reqs: { title: 'Requirements: networking (K3s)', url: `${K}/installation/requirements` },
  access: { title: 'Cluster access (K3s)', url: `${K}/cluster-access` },
  upgrade: { title: 'Manual upgrades (K3s)', url: `${K}/upgrades/manual` },
  uninstall: { title: 'Uninstalling K3s', url: `${K}/installation/uninstall` },
  token: { title: 'k3s token (K3s CLI)', url: `${K}/cli/token` },
  envVars: { title: 'Environment variables (K3s)', url: `${K}/reference/env-variables` },
  intro: { title: 'What is K3s?', url: `${K}/` },
}

const FIREWALL = `sudo ufw allow from {{nodeSubnet}} to any port 6443 proto tcp
sudo ufw allow from {{nodeSubnet}} to any port 10250 proto tcp
sudo ufw allow from {{nodeSubnet}} to any port 8472 proto udp
sudo ufw allow from 10.42.0.0/16 to any
sudo ufw allow from 10.43.0.0/16 to any
sudo ufw status numbered`

const AGENT = `read -rsp "Node token: " K3S_TOKEN; echo
curl -sfL https://get.k3s.io | K3S_URL=https://{{serverIp}}:6443 K3S_TOKEN="$K3S_TOKEN" sh -
unset K3S_TOKEN`

const KUBECONFIG = `# on the server: a copy you can read, for one minute
ssh -t {{adminUser}}@{{serverIp}} 'sudo install -m 600 -o {{adminUser}} /etc/rancher/k3s/k3s.yaml ~/k3s.yaml'
# on your workstation
mkdir -p ~/.kube
scp {{adminUser}}@{{serverIp}}:k3s.yaml ~/.kube/config && ssh {{adminUser}}@{{serverIp}} 'rm ~/k3s.yaml'
chmod 600 ~/.kube/config
sed -i 's#https://127.0.0.1:6443#https://{{serverIp}}:6443#' ~/.kube/config
kubectl get nodes -o wide`

export const k3sClusterUbuntu: GuideSeed = {
  slug: 'k3s-cluster-ubuntu',
  title: 'k3s: a small Kubernetes cluster on Ubuntu Server',
  summary: 'Install a k3s server on Ubuntu Server, open only the ports the nodes need, and only to the node network. Join agents without the node token showing on screen, manage the cluster from your workstation, deploy a test workload, and upgrade and remove k3s the documented way.',
  outcome: 'By the end you have a working Kubernetes cluster of one k3s server and one or more agents, reachable on 6443 only from the node network, managed with kubectl from your workstation and upgraded with K3s’s own process.',
  inShort: 'Allow 6443/tcp, 10250/tcp and 8472/udp from the node subnet plus the 10.42.0.0/16 pod and 10.43.0.0/16 service ranges in ufw, never VXLAN to the internet. Run curl -sfL https://get.k3s.io | sh - on the server, then join each agent with K3S_URL and the token from /var/lib/rancher/k3s/server/node-token, typed at a hidden prompt. Copy /etc/rancher/k3s/k3s.yaml to ~/.kube/config with the server address in it. Upgrade servers first, then agents, one minor version at a time.',
  keyPoints: [
    { point: 'k3s is a full Kubernetes distribution in one binary: a server runs the control plane, agents run workloads.' },
    { point: 'Flannel’s VXLAN port (8472/udp) must never be reachable from the internet: it opens the cluster network to anyone.' },
    { point: 'The node token lets a machine join your cluster. Treat it like a password: type it at a prompt, don’t paste it into scripts or tickets.' },
    { point: 'k3s.yaml is a cluster-admin credential. Keep it at mode 600 on your workstation and don’t share it.' },
    { point: 'Upgrade servers first, one at a time, then agents, and don’t skip minor versions.' },
  ],
  guideType: 'deploy',
  category: 'linux',
  vendors: ['k3s', 'canonical'],
  product: 'k3s',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Free (K3s is open source under the Apache License 2.0); you pay only for the servers',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'K3s stable channel (Kubernetes 1.3x) on Ubuntu Server 22.04, 24.04 and 26.04 LTS, kubectl on the admin workstation (December 2026)',
  licences: 'None.',
  roles: [{ role: 'sudo on every node, and SSH access from your workstation' }],
  prerequisites: [
    { item: 'One server node with at least 2 cores and 2 GB RAM, and agents with at least 1 core and 512 MB, on the same private network ({{nodeSubnet}}).' },
    { item: 'ufw enabled with SSH allowed on every node (see the Ubuntu Server hardening guide).' },
    { item: 'kubectl on your workstation.' },
  ],
  blastRadius: 'Installs k3s and its systemd service on each node, adds ufw rules for the node subnet and the cluster ranges, and runs the bundled components (Traefik ingress, CoreDNS, ServiceLB, local-path storage) on the cluster. Nothing outside the nodes changes.',
  productionWarning: 'One server node is a single point of failure for the control plane. For production, use an odd number of servers (three or more) with embedded etcd, opening 2379–2380 between them, or treat this cluster as a lab.',
  sceneSlug: 'guide-k3s-cluster',
  variables: [
    { key: 'adminUser', label: 'Admin user on the nodes', default: 'itadmin', pattern: '^[a-z_][a-z0-9_-]{0,31}$' },
    { key: 'serverIp', label: 'k3s server address', default: '192.0.2.30', pattern: '^[0-9a-zA-Z.:-]+$' },
    { key: 'nodeSubnet', label: 'Node network (CIDR)', default: '192.0.2.0/24', pattern: '^[0-9.]+/\\d{1,2}$' },
  ],
  steps: [
    {
      key: 'firewall',
      title: 'Open the cluster ports to the node network only',
      diagramFocus: ['server', 'agent1', 'agent2'],
      why: 'Agents reach the server’s API on 6443/tcp; every node needs 10250/tcp for the kubelet and 8472/udp for Flannel’s VXLAN; the pod (10.42.0.0/16) and service (10.43.0.0/16) ranges must be allowed for traffic inside the cluster. K3s’s docs allow 6443 from anywhere; this guide limits it and the node ports to {{nodeSubnet}}.',
      cli: { tool: 'other', code: `# on every node\n${FIREWALL}` },
      watchOut: 'Never open 8472/udp to the internet. If you need kubectl from outside the node network, add a rule for your admin address or VPN range on 6443 only. If you change the pod or service ranges at install time, change these rules to match.',
      verify: { shell: 'bash', code: 'sudo ufw status | grep -E "6443|10250|8472|10.42|10.43"', expected: 'Five ALLOW rules: three from {{nodeSubnet}} and two from the cluster ranges.' },
      rollback: 'sudo ufw status numbered, then sudo ufw delete <number> for each rule added.',
      sources: [S.reqs],
    },
    {
      key: 'server',
      title: 'Install the k3s server',
      diagramFocus: ['server'],
      why: 'K3s’s install script sets up the k3s binary and a systemd service and starts the control plane. It writes an admin kubeconfig to /etc/rancher/k3s/k3s.yaml and the join token to /var/lib/rancher/k3s/server/node-token.',
      cli: { tool: 'other', code: 'curl -sfL https://get.k3s.io -o k3s-install.sh\nless k3s-install.sh   # read it before running it\nsh k3s-install.sh' },
      watchOut: 'Pin a version for anything beyond a lab: INSTALL_K3S_VERSION=vX.Y.Z+k3s1 sh k3s-install.sh, so every node runs the same version.',
      verify: { shell: 'bash', code: 'sudo k3s kubectl get nodes\nsystemctl is-active k3s', expected: 'One node Ready with the control-plane role, and active.' },
      rollback: 'sudo /usr/local/bin/k3s-uninstall.sh (deletes the cluster’s datastore).',
      sources: [S.quick, S.intro, S.envVars],
    },
    {
      key: 'agents',
      title: 'Join the agents without showing the token',
      diagramFocus: ['agent1', 'agent2', 'server'],
      why: 'Setting K3S_URL makes the script install an agent that joins the server. The token proves the agent may join, so read it from the server over SSH into your password manager or clipboard and type it at a hidden prompt on each agent.',
      cli: { tool: 'other', code: `# on the server, to copy the token (don’t paste it anywhere but the prompt below)\nsudo cat /var/lib/rancher/k3s/server/node-token\n# on each agent\n${AGENT}` },
      watchOut: 'Anyone with the token and network access to 6443 can join a node and run workloads on it. If it leaks, rotate it with k3s token rotate on the server (flags on its CLI page); every agent that joined with the old token must then be restarted with the new one, and older snapshots need the old token to restore.',
      verify: { shell: 'bash', code: 'sudo k3s kubectl get nodes -o wide', expected: 'The server and every agent Ready, all on the same k3s version.' },
      rollback: 'On the server: sudo k3s kubectl delete node <agent>. On the agent: sudo /usr/local/bin/k3s-agent-uninstall.sh.',
      sources: [S.quick, S.token, S.uninstall],
    },
    {
      key: 'kubeconfig',
      title: 'Manage the cluster from your workstation',
      diagramFocus: ['admin', 'server'],
      why: 'k3s.yaml gives system:admin access. Copy it to ~/.kube/config on your workstation and change its server address from the loopback address to the k3s server, so kubectl talks to the cluster.',
      cli: { tool: 'other', code: KUBECONFIG },
      watchOut: 'Keep ~/.kube/config at mode 600 and off shared drives: it’s a cluster-admin key. Your workstation must be in {{nodeSubnet}} (or have its own 6443 rule) to reach the API.',
      verify: { expected: 'kubectl get nodes from your workstation lists every node Ready.' },
      rollback: 'Delete ~/.kube/config (or the k3s context in it).',
      sources: [S.access, S.token],
    },
    {
      key: 'workload',
      title: 'Deploy a test workload',
      diagramFocus: ['agent1', 'agent2'],
      why: 'A two-replica deployment proves scheduling, image pulls and pod networking work across nodes before you trust the cluster with anything real.',
      cli: { tool: 'other', code: 'kubectl create deployment hello --image=nginx:stable --replicas=2\nkubectl rollout status deployment/hello\nkubectl get pods -o wide' },
      watchOut: 'For real workloads, write manifests with resource requests and limits, non-root containers and a namespace per app, and keep them in Git (see the Kubernetes YAML generator).',
      verify: { expected: 'deployment "hello" successfully rolled out, and two pods Running, usually on different nodes.' },
      rollback: 'kubectl delete deployment hello',
      sources: [S.quick],
    },
    {
      key: 'upgrade',
      title: 'Upgrade the cluster the documented way',
      diagramFocus: ['server', 'agent1', 'agent2'],
      why: 'Re-running the install script with the same settings and a channel or version upgrades k3s in place. Servers go first, one at a time, then agents; skipping minor versions breaks Kubernetes’ version skew rules.',
      cli: { tool: 'other', code: `# 1. each server, one at a time\ncurl -sfL https://get.k3s.io | INSTALL_K3S_CHANNEL=stable sh -\n# 2. then each agent, with the same settings it joined with\nread -rsp "Node token: " K3S_TOKEN; echo\ncurl -sfL https://get.k3s.io | INSTALL_K3S_CHANNEL=stable K3S_URL=https://{{serverIp}}:6443 K3S_TOKEN="$K3S_TOKEN" sh -\nunset K3S_TOKEN` },
      watchOut: 'Re-run the script with the same configuration each node was installed with. On an agent that means K3S_URL and K3S_TOKEN again: without K3S_URL the script installs a server instead. Read the release notes for the Kubernetes minor version you’re moving to (removed APIs in particular), and upgrade one minor version at a time.',
      verify: { shell: 'bash', code: 'kubectl get nodes', expected: 'Every node Ready on the new version.' },
      rollback: 'Re-run the script with INSTALL_K3S_VERSION set to the previous version (within the same minor), or restore the server from backup.',
      sources: [S.upgrade, S.envVars],
    },
  ],
  finalChecks: 'kubectl get nodes from your workstation shows every node Ready on one version. From outside {{nodeSubnet}}, 6443, 10250 and 8472 don’t answer. The test deployment rolled out across nodes and has been deleted.',
  teardown: 'Run /usr/local/bin/k3s-agent-uninstall.sh on each agent and /usr/local/bin/k3s-uninstall.sh on the server (this deletes the datastore and local volumes), remove the ufw rules, and delete ~/.kube/config.',
  related: {
    tools: ['kubernetes-yaml-generator', 'k8s-cost-estimator', 'cidr-subnet-planner', 'port-lookup'],
    walkthroughs: ['kubernetes-service-request', 'vms-containers-serverless', 'gitops-reconcile-loop'],
    articles: ['production-ready-kubernetes-yaml', 'kubernetes-cost-allocation-namespaces'],
    cheatSheets: ['kubectl', 'common-ports'],
    guides: ['ubuntu-server-hardening', 'docker-compose-ubuntu', 'aks-baseline-cluster'],
  },
  nextSteps: [
    { label: 'Production-ready Kubernetes YAML', href: '/articles/production-ready-kubernetes-yaml' },
    { label: 'Kubernetes YAML generator', href: '/apps/kubernetes-yaml-generator' },
    { label: 'kubectl cheat sheet', href: '/cheat-sheets/kubectl' },
  ],
  faqs: [
    { question: 'Is k3s real Kubernetes?', answer: 'Yes. K3s describes itself as a fully compliant Kubernetes distribution, with the control plane run as a single binary and process, so standard kubectl and manifests work.' },
    { question: 'What ports does k3s need?', answer: '6443/tcp from agents to servers, 10250/tcp and 8472/udp (Flannel VXLAN) between all nodes, and 2379–2380/tcp between servers for embedded etcd high availability. Keep 8472 off the internet.' },
    { question: 'Can I run a single-node k3s cluster?', answer: 'Yes: the server also runs workloads. It’s fine for labs and small internal tools, but the server is a single point of failure.' },
    { question: 'How do I remove k3s?', answer: 'Run k3s-agent-uninstall.sh on agents and k3s-uninstall.sh on servers. It deletes the local datastore and local-storage volumes, so back up anything you need first.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Re-audit round 4 (13 Dec 2026): the upgrade step now re-runs the script on agents with K3S_URL and K3S_TOKEN (without K3S_URL the script installs a server), per the env-variables reference. Written 13 Dec 2026 by build chat 2 (Linux wave, batch 4) from K3s’s quick start, requirements, cluster access, manual upgrade and uninstall pages. Departure from the docs: 6443 and the node-to-node ports are allowed from the node subnet only, not from anywhere. Not run here: k3s itself (installing it would turn this workspace into a node); the ufw rules were checked with ufw --dry-run on Ubuntu 24.04. The token rotation is from the k3s token CLI page; the kubeconfig’s https://127.0.0.1:6443 server value is the k3s default (the token page shows the same default for --server); check it at the 90-day review.',
}
