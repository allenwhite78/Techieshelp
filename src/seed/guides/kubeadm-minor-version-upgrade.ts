/**
 * Upgrade guide (C2 proposal batch C, 19 Dec 2026): a kubeadm cluster from one Kubernetes minor version to the next.
 * Fills /end-of-support/kubernetes. Label-to-source checked. Written against 1.37 to 1.38; the versions are variables.
 * Sources checked 19 Dec 2026:
 * - kubernetes.io, Upgrading kubeadm clusters (last modified 22 Oct 2026; covers 1.37.x to 1.38.x): skipping minor versions
 *   is unsupported; read the release notes; static control plane and etcd pods or external etcd; back up app-level state
 *   (kubeadm upgrade doesn't touch workloads); swap must be disabled; drain before a minor kubelet upgrade; pkgs.k8s.io needs
 *   the repository for the target minor; `apt-cache madison kubeadm`; control plane nodes one at a time; apt-mark unhold /
 *   install kubeadm='1.38.x-*' / hold; `kubeadm version`; `kubeadm upgrade plan`; `kubeadm upgrade apply v1.38.x` with the
 *   SUCCESS line; certificates renewed (opt out with --certificate-renewal=false); upgrade the CNI plugin manually (not needed
 *   on other control plane nodes if it runs as a DaemonSet); `kubeadm upgrade node` on other control plane nodes;
 *   `kubectl drain <node> --ignore-daemonsets`; kubelet and kubectl install; `systemctl daemon-reload` and restart kubelet;
 *   `kubectl uncordon`; workers one or a few at a time; `kubectl get nodes` Ready with the new version; recovery: re-run
 *   (idempotent) or `kubeadm upgrade apply --force`; backups in /etc/kubernetes/tmp (kubeadm-backup-etcd-*, restorable to
 *   /var/lib/etcd; kubeadm-backup-manifests-*, restorable to /etc/kubernetes/manifests), cleared by hand. For 1.38 the kubelet
 *   defaults to cgroup v2 only (FailCgroupV1 true).
 * - kubernetes.io, Changing the Kubernetes package repository: `pager /etc/apt/sources.list.d/kubernetes.list`; the deb line
 *   with signed-by=/etc/apt/keyrings/kubernetes-apt-keyring.gpg and https://pkgs.k8s.io/core:/stable:/v1.37/deb/; change
 *   v1.37 to v1.38. Patch-only upgrades don't need it.
 * - kubernetes.io, Upgrading Linux nodes: on the worker, upgrade kubeadm and kubectl, `sudo kubeadm upgrade node`; drain and
 *   uncordon from a control plane node; upgrade kubelet; daemon-reload and restart.
 * - kubernetes.io, Version skew policy: HA kube-apiservers within one minor; kubelet not newer than kube-apiserver and up to
 *   three minors older; kubectl within one minor; kube-apiserver must not skip minor versions; in-place minor kubelet
 *   upgrades not supported (drain first).
 * - kubernetes.io, Releases (18 Dec 2026): maintained 1.38 (1.38.0, released 16 Dec 2026, EOL 28 Feb 2028), 1.37 (EOL
 *   28 Oct 2027), 1.36 (EOL 28 Jun 2027), 1.35 (EOL 28 Feb 2027).
 * - kubernetes.io, About cgroup v2: `stat -fc %T /sys/fs/cgroup/` gives cgroup2fs for v2 and tmpfs for v1; cgroup v1
 *   deprecated in 1.35. Run here: tmpfs on this workspace (cgroup v1), which is the output that blocks the upgrade.
 */
import type { GuideSeed } from '.'

const S = {
  upgrade: { title: 'Upgrading kubeadm clusters (Kubernetes documentation)', url: 'https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/' },
  repo: { title: 'Changing the Kubernetes package repository (Kubernetes documentation)', url: 'https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/change-package-repository/' },
  linuxNodes: { title: 'Upgrading Linux nodes (Kubernetes documentation)', url: 'https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/upgrading-linux-nodes/' },
  skew: { title: 'Version skew policy (Kubernetes)', url: 'https://kubernetes.io/releases/version-skew-policy/' },
  releases: { title: 'Releases (Kubernetes)', url: 'https://kubernetes.io/releases/' },
  patches: { title: 'Patch releases (Kubernetes)', url: 'https://kubernetes.io/releases/patch-releases/' },
  cgroups: { title: 'About cgroup v2 (Kubernetes documentation)', url: 'https://kubernetes.io/docs/concepts/architecture/cgroups/' },
}

export const kubeadmMinorVersionUpgrade: GuideSeed = {
  slug: 'kubeadm-minor-version-upgrade',
  title: 'Upgrade a kubeadm Kubernetes cluster to the next minor version',
  summary: 'Move a kubeadm-built cluster on Ubuntu or Debian up one Kubernetes minor version, the way the Kubernetes documentation sets out: check the skew rules and cgroup v2, switch the pkgs.k8s.io repository to the new minor, upgrade the first control plane node with kubeadm upgrade apply, then the other control plane nodes, then each worker, draining every node before its kubelet changes.',
  outcome: 'By the end every node shows Ready on the new minor version, the control plane components, CoreDNS and kube-proxy are upgraded, and the packages are held at the new version.',
  inShort: 'Kubernetes maintains the three most recent minor versions, each with about a year of patch support, and you can’t skip a minor version: 1.36 goes to 1.37, then 1.38. Read the release notes, make sure swap is off and nodes use cgroup v2, and back up application data. On each node, point /etc/apt/sources.list.d/kubernetes.list at the new minor. On the first control plane node, upgrade kubeadm, run kubeadm upgrade plan, then kubeadm upgrade apply; on other control plane nodes and workers run kubeadm upgrade node. Drain each node, upgrade kubelet and kubectl, restart the kubelet and uncordon it.',
  keyPoints: [
    { point: 'Skipping minor versions is unsupported: upgrade one minor at a time.' },
    { point: 'Control plane nodes go one at a time, first with kubeadm upgrade apply, then the rest with kubeadm upgrade node.' },
    { point: 'Drain every node before a minor kubelet upgrade: in-place minor kubelet upgrades aren’t supported.' },
    { point: 'pkgs.k8s.io has a repository per minor version, so each node’s apt source must change before the packages can.' },
    { point: 'Kubernetes 1.38’s kubelet refuses cgroup v1 by default: check every node first.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['kubernetes'],
  product: 'Kubernetes (kubeadm)',
  difficulty: 'advanced',
  timeMinutes: 120,
  costNote: 'Free and open source',
  freeToTry: true,
  worksWith: 'kubeadm clusters on Ubuntu or Debian using the pkgs.k8s.io packages, from 1.37 to 1.38 (December 2026); the same steps apply to other minor versions',
  licences: 'None: Kubernetes is Apache 2.0.',
  roles: [
    { role: 'sudo on every node, for the package and kubeadm commands' },
    { role: 'A kubeconfig with cluster-admin rights, to drain and uncordon nodes' },
  ],
  prerequisites: [
    { item: 'A cluster built with kubeadm, with a static-pod control plane and stacked or external etcd, on {{fromMinor}}.x.' },
    { item: 'Shell access to every node, and kubectl set up against the cluster.' },
    { item: 'Backups of application state (databases and persistent volumes) taken before you start.' },
    { item: 'Enough spare capacity to run the workloads while one node is drained.' },
  ],
  blastRadius: 'The whole cluster. Each node’s pods move elsewhere while it’s drained, and the API server on a control plane node restarts while it’s upgraded.',
  productionWarning: 'Read the release notes for {{toMinor}} first, especially removed APIs and deprecations: an API your manifests or Helm charts still use can stop working after the upgrade. Try the upgrade on a test cluster with the same add-ons.',
  sceneSlug: 'guide-kubeadm-upgrade',
  variables: [
    { key: 'fromMinor', label: 'Current minor version', default: '1.37', pattern: '^1\\.[0-9]{2}$' },
    { key: 'toMinor', label: 'Target minor version', default: '1.38', pattern: '^1\\.[0-9]{2}$' },
    { key: 'toPatch', label: 'Target patch version', default: '1.38.0', pattern: '^1\\.[0-9]{2}\\.[0-9]+$' },
    { key: 'cp1', label: 'First control plane node', default: 'cp1', pattern: '^[a-z0-9.-]+$' },
    { key: 'worker1', label: 'A worker node', default: 'worker1', pattern: '^[a-z0-9.-]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check versions, skew, swap and cgroup v2',
      diagramFocus: ['cp1', 'worker1'],
      why: 'You can only go up one minor at a time, and the version skew policy limits how far apart components may be. Swap must be off. From 1.38 the kubelet supports only cgroup v2 by default, so a node on cgroup v1 won’t come back after its kubelet upgrade.',
      cli: { tool: 'other', code: 'kubectl get nodes\nkubectl version\n\n# on every node\nstat -fc %T /sys/fs/cgroup/   # cgroup2fs = v2, tmpfs = v1\nswapon --show                 # no output means swap is off' },
      watchOut: 'If any node prints tmpfs, it’s on cgroup v1: move it to cgroup v2 (usually a newer OS release or a kernel boot setting) before this upgrade.',
      verify: { expected: 'Every node is Ready on {{fromMinor}}.x, prints cgroup2fs, and has no swap; kubelets are no newer than the API server.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.upgrade, S.skew, S.cgroups, S.releases],
    },
    {
      key: 'repo',
      title: 'Point apt at the new minor’s repository',
      diagramFocus: ['repo'],
      why: 'The pkgs.k8s.io repositories are one per minor version, so the packages for {{toMinor}} aren’t visible until you change the version in the apt source. Do this on every node before upgrading its packages. A patch-only upgrade doesn’t need it.',
      cli: { tool: 'other', code: '# on every node; your file may have a different name\npager /etc/apt/sources.list.d/kubernetes.list\n# change v{{fromMinor}} to v{{toMinor}} in the URL, so the line reads:\n# deb [signed-by=/etc/apt/keyrings/kubernetes-apt-keyring.gpg] https://pkgs.k8s.io/core:/stable:/v{{toMinor}}/deb/ /\nsudo nano /etc/apt/sources.list.d/kubernetes.list\n\nsudo apt update\nsudo apt-cache madison kubeadm   # pick the newest {{toMinor}}.x-* version' },
      watchOut: 'If the file points at apt.kubernetes.io or packages.cloud.google.com, it’s the old repository: Kubernetes versions after 13 September 2023 are only on pkgs.k8s.io, so move to it first.',
      verify: { expected: 'apt-cache madison kubeadm lists {{toMinor}}.x-* versions.' },
      rollback: 'Change the version in the file back to v{{fromMinor}} and run apt update.',
      sources: [S.repo, S.upgrade],
    },
    {
      key: 'first',
      title: 'Upgrade the first control plane node',
      diagramFocus: ['cp1'],
      why: 'Upgrade kubeadm first, check the plan, then apply it. kubeadm upgrade apply checks the cluster is healthy, enforces the skew policy, upgrades the control plane components (rolling back any that fail to start), applies the new CoreDNS and kube-proxy, and renews the certificates it manages.',
      cli: { tool: 'other', code: '# on {{cp1}}\nsudo apt-mark unhold kubeadm && \\\nsudo apt-get update && sudo apt-get install -y kubeadm=\'{{toPatch}}-*\' && \\\nsudo apt-mark hold kubeadm\n\nkubeadm version\nsudo kubeadm upgrade plan\nsudo kubeadm upgrade apply v{{toPatch}}' },
      watchOut: 'Upgrade your CNI plugin by hand as its provider documents, after this node. Since 1.28, kubeadm waits until every control plane node is upgraded before upgrading add-ons, so finish the other control plane nodes in sequence. If the upgrade also moves etcd, API requests in progress stall while etcd restarts: the upgrade page shows how to shut the API server down gracefully first.',
      verify: { expected: 'kubeadm prints [upgrade/successful] SUCCESS! Your cluster was upgraded to "v{{toPatch}}". Enjoy!' },
      rollback: 'kubeadm rolls back components that fail to start. To recover from a bad state, re-run the command (it’s idempotent) or run sudo kubeadm upgrade apply --force. Backups of the etcd data and static Pod manifests are in /etc/kubernetes/tmp.',
      sources: [S.upgrade],
    },
    {
      key: 'others',
      title: 'Upgrade the other control plane nodes',
      diagramFocus: ['cpN'],
      why: 'Each extra control plane node gets the same kubeadm package upgrade, then kubeadm upgrade node instead of apply. There’s no need to run kubeadm upgrade plan or upgrade the CNI plugin again. In an HA cluster the API servers must stay within one minor version of each other, so do them one at a time.',
      cli: { tool: 'other', code: '# on each other control plane node, one at a time\nsudo apt-mark unhold kubeadm && \\\nsudo apt-get update && sudo apt-get install -y kubeadm=\'{{toPatch}}-*\' && \\\nsudo apt-mark hold kubeadm\n\nsudo kubeadm upgrade node' },
      watchOut: 'If the CNI plugin doesn’t run as a DaemonSet, it may need upgrading on these nodes too: check its documentation.',
      verify: { expected: 'kubeadm upgrade node finishes without errors on each control plane node.' },
      rollback: 'As for the first node: re-run kubeadm upgrade node, or restore the manifests and etcd data from /etc/kubernetes/tmp.',
      sources: [S.upgrade, S.skew],
    },
    {
      key: 'kubelet-cp',
      title: 'Drain and upgrade kubelet on each control plane node',
      diagramFocus: ['cp1', 'cpN'],
      why: 'A minor kubelet upgrade needs the node drained first. Upgrade kubelet and kubectl, reload systemd, restart the kubelet and let pods back on with uncordon. Do one control plane node at a time.',
      cli: { tool: 'other', code: 'kubectl drain {{cp1}} --ignore-daemonsets\n\n# on {{cp1}}\nsudo apt-mark unhold kubelet kubectl && \\\nsudo apt-get update && sudo apt-get install -y kubelet=\'{{toPatch}}-*\' kubectl=\'{{toPatch}}-*\' && \\\nsudo apt-mark hold kubelet kubectl\nsudo systemctl daemon-reload\nsudo systemctl restart kubelet\n\nkubectl uncordon {{cp1}}' },
      watchOut: 'Pods using local storage (emptyDir) or not managed by a controller can block the drain. Read what kubectl drain reports before adding flags that delete them.',
      verify: { expected: 'kubectl get nodes shows the control plane node Ready on v{{toPatch}}.' },
      rollback: 'If the kubelet won’t start, check sudo journalctl -u kubelet. The node stays cordoned until you uncordon it, so workloads keep running elsewhere.',
      sources: [S.upgrade, S.skew],
    },
    {
      key: 'workers',
      title: 'Upgrade the worker nodes',
      diagramFocus: ['worker1'],
      why: 'Workers go one, or a few, at a time, keeping enough capacity for your workloads. On the worker, upgrade kubeadm and kubectl and run kubeadm upgrade node, which updates the local kubelet configuration. Drain and uncordon from a control plane node.',
      cli: { tool: 'other', code: '# on {{worker1}}\nsudo apt-mark unhold kubeadm kubectl && \\\nsudo apt-get update && sudo apt-get install -y kubeadm=\'{{toPatch}}-*\' kubectl=\'{{toPatch}}-*\' && \\\nsudo apt-mark hold kubeadm kubectl\nsudo kubeadm upgrade node\n\n# on a control plane node\nkubectl drain {{worker1}} --ignore-daemonsets\n\n# on {{worker1}}\nsudo apt-mark unhold kubelet && \\\nsudo apt-get update && sudo apt-get install -y kubelet=\'{{toPatch}}-*\' && \\\nsudo apt-mark hold kubelet\nsudo systemctl daemon-reload\nsudo systemctl restart kubelet\n\n# on a control plane node\nkubectl uncordon {{worker1}}' },
      watchOut: 'Pod disruption budgets can stop a drain until enough replicas are running elsewhere. That’s them doing their job: wait, or add capacity, rather than forcing it.',
      verify: { expected: 'Each worker shows Ready on v{{toPatch}} before you move to the next.' },
      rollback: 'Leave a failing worker cordoned and check sudo journalctl -u kubelet; the kubelet may stay up to three minor versions behind the API server, so a worker on {{fromMinor}} can keep running while you fix it.',
      sources: [S.linuxNodes, S.upgrade, S.skew],
    },
    {
      key: 'verify',
      title: 'Check the cluster and clear the backups',
      diagramFocus: ['cp1', 'worker1'],
      why: 'Every node should be Ready on the new version. kubeadm leaves its backups in /etc/kubernetes/tmp; they need clearing by hand once you’re happy.',
      cli: { tool: 'other', code: 'kubectl get nodes\nkubectl get pods -A | grep -v -E "Running|Completed"\n\n# on each control plane node, once you’re happy with the upgrade\nsudo ls /etc/kubernetes/tmp' },
      watchOut: 'Plan the next upgrade now: each minor gets about a year of patch support, and you have to step through every minor in between.',
      verify: { expected: 'kubectl get nodes shows every node Ready on v{{toPatch}}, and no pods are stuck outside Running or Completed.' },
      rollback: 'Keep /etc/kubernetes/tmp until you’re sure: it holds the etcd and manifest backups from the upgrade.',
      sources: [S.upgrade, S.releases, S.patches],
    },
  ],
  finalChecks: 'kubectl get nodes shows every node Ready on v{{toPatch}}, kubeadm, kubelet and kubectl are held at {{toPatch}} on every node, every apt source points at v{{toMinor}}, workloads are running, and the CNI plugin is on a version that supports {{toMinor}}.',
  teardown: 'After a few days of normal running, remove the kubeadm-backup-etcd-* and kubeadm-backup-manifests-* folders from /etc/kubernetes/tmp on each control plane node.',
  related: {
    tools: ['kubernetes-yaml-generator', 'json-yaml-formatter', 'cidr-subnet-planner'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['k3s-cluster-ubuntu', 'aks-baseline-cluster', 'ubuntu-2204-to-2404-upgrade'],
  },
  nextSteps: [
    { label: 'k3s: a small Kubernetes cluster on Ubuntu Server', href: '/guides/k3s-cluster-ubuntu' },
    { label: 'Generate Kubernetes YAML', href: '/apps/kubernetes-yaml-generator' },
  ],
  faqs: [
    { question: 'Can I skip a Kubernetes minor version when upgrading with kubeadm?', answer: 'No. Skipping minor versions is unsupported, and the API server must not skip a minor version. To go from 1.36 to 1.38, upgrade to 1.37 first, then to 1.38.' },
    { question: 'How long is a Kubernetes minor version supported?', answer: 'The project maintains the most recent three minor releases, and each gets about a year of patch support followed by a short maintenance period. In December 2026, 1.38 runs to 28 February 2028 and 1.35 to 28 February 2027.' },
    { question: 'Do I have to upgrade the kubelet at the same time as the control plane?', answer: 'Not straight away. The kubelet must not be newer than the API server and may be up to three minor versions older. Drain the node before any minor kubelet upgrade.' },
    { question: 'Why can’t apt find the new Kubernetes packages?', answer: 'The pkgs.k8s.io repositories are one per minor version. Change the version in /etc/apt/sources.list.d/kubernetes.list (for example from v1.37 to v1.38) and run apt update.' },
    { question: 'Does kubeadm upgrade renew certificates?', answer: 'Yes. kubeadm upgrade renews the certificates it manages on the node. Use --certificate-renewal=false to opt out.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 19 Dec 2026 by build chat 2 (C2 proposal batch C) under the label-to-source check, with roles matched to sources. Sources: the kubernetes.io pages Upgrading kubeadm clusters (1.37 to 1.38, last modified 22 Oct 2026), Changing the package repository, Upgrading Linux nodes, the version skew policy, the Releases page (18 Dec 2026), Patch releases (two-month maintenance mode before EOL) and About cgroup v2. Run here: stat -fc %T /sys/fs/cgroup/ (prints tmpfs in this workspace, the cgroup v1 case). Not run: kubeadm, kubelet and kubectl can’t be downloaded here (dl.k8s.io and pkgs.k8s.io are blocked). Ours, not the Kubernetes docs’: swapon --show as the swap check, the kubectl get pods filter, journalctl -u kubelet, sudo before nano, the pod disruption budget and emptyDir watch-outs, keeping /etc/kubernetes/tmp a few days, and the apt.kubernetes.io/packages.cloud.google.com wording for the old repository. The versions are variables: re-fetch the upgrade page for each new minor and recheck the cgroup and CNI notes. Rechecked 22 Dec 2026 (re-audit round 10, whole batch): no errors; the etcd restart note was added.',
}
