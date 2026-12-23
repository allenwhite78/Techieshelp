/**
 * Upgrade guide (C2 proposal round 4, batch L): Red Hat OpenShift 4.20 to 4.22 as a Control Plane Only update.
 * Brings the /end-of-support/red-hat-openshift page. Label-to-source checked (npm run guides:labels).
 * Sources checked 23 Dec 2026 (Red Hat):
 * - Life cycle: 4.20 maintenance ends 21 Apr 2027, 4.21 on 3 Aug 2027, 4.22 on 31 Dec 2027.
 * - Performing a cluster update: MachineHealthCheck pause, channel, recommend, Control Plane Only steps, paused pool warnings,
 *   "not supported" rollback. Backing up etcd (4.20). KB 6955985: no Kubernetes API removals in 4.21 or later.
 * - 4.22 release notes: RHCOS on RHEL 9.8, runC deprecated.
 * Not run (no OpenShift cluster here).
 */
import type { GuideSeed } from '.'

const S = {
  life: { title: 'Red Hat OpenShift life cycle policy (Red Hat)', url: 'https://access.redhat.com/support/policy/updates/openshift' },
  update: { title: 'Performing a cluster update (Red Hat)', url: 'https://docs.redhat.com/en/documentation/openshift_container_platform/4.20/html/updating_clusters/performing-a-cluster-update' },
  prepare: { title: 'Preparing to update a cluster, 4.22 (Red Hat)', url: 'https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/html/updating_clusters/preparing-to-update-a-cluster' },
  etcd: { title: 'Backing up etcd data (Red Hat)', url: 'https://docs.redhat.com/en/documentation/red_hat_openshift/4.20/administer-backup_etcd' },
  notes: { title: 'OpenShift 4.22 release notes (Red Hat)', url: 'https://docs.redhat.com/en/documentation/openshift_container_platform/4.22/html/release_notes/ocp-4-22-release-notes' },
  apis: { title: 'Kubernetes API deprecations and removals (Red Hat)', url: 'https://access.redhat.com/kb/6955985' },
}

export const openshift420To422Upgrade: GuideSeed = {
  slug: 'openshift-420-to-422-upgrade',
  title: 'Upgrade Red Hat OpenShift 4.20 to 4.22',
  summary: 'Move an OpenShift cluster from 4.20 to 4.22 before maintenance ends on 21 April 2027: check its health and Operators, back up etcd, pause the worker nodes, update the control plane through 4.21, then restart the workers just once.',
  outcome: 'By the end the control plane, workers and Operators all run 4.22, and your worker nodes restarted once instead of twice.',
  inShort: 'Maintenance support for OpenShift 4.20 ends on 21 April 2027. Version 4.22 has it until 31 December 2027. You can’t skip 4.21, but a Control Plane Only update lets you pass through it with the workers paused, so they restart once. Update your Operators, back up etcd, switch to the eus-4.22 channel, pause the worker pools, update to 4.21, then to 4.22, and unpause. OpenShift doesn’t support going back to an earlier version, so test on another cluster first.',
  keyPoints: [
    { point: 'There’s no supported way back. Practise on a test cluster.' },
    { point: 'The control plane goes through 4.21 on the way to 4.22. You can’t jump over it.' },
    { point: 'Don’t leave workers paused for long. They get no changes, including renewed certificates.' },
    { point: 'Operators need versions that work with 4.21 and 4.22. Check them before you start.' },
    { point: 'Applications with one copy, or strict disruption budgets, cause most of the trouble when nodes restart.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['redhat'],
  product: 'Red Hat OpenShift Container Platform',
  difficulty: 'advanced',
  timeMinutes: 300,
  costNote: 'Included in your OpenShift subscription',
  freeToTry: false,
  worksWith: 'Self-managed OpenShift Container Platform 4.20 to 4.22 with separate worker nodes (December 2026)',
  roles: [{ role: 'The cluster-admin role on the cluster' }],
  prerequisites: [
    { item: 'The oc command line tool, in the version you’re updating to.' },
    { item: 'A test cluster that has had the same update.' },
    { item: 'Backups of your applications’ data that you’ve restored at least once. An etcd backup doesn’t include it.' },
    { item: 'Enough spare capacity to run everything with a worker or two missing.' },
  ],
  blastRadius: 'The whole cluster. The API can be slow or briefly unavailable, and each worker node is emptied and restarted.',
  productionWarning: 'Red Hat doesn’t support rolling back. If an update gets stuck, contact Red Hat support rather than forcing it.',
  sceneSlug: 'guide-openshift-422',
  variables: [
    { key: 'node', label: 'One control plane node', default: 'control-0.ocp.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'pool', label: 'Worker machine config pool', default: 'worker', pattern: '^[a-z0-9-]+$', help: 'Repeat the commands for any custom pools' },
  ],
  steps: [
    {
      key: 'health',
      title: 'Check the cluster’s health',
      diagramFocus: ['control', 'workers'],
      why: 'An update won’t mend a cluster that’s already unhealthy, and it can get stuck on one.',
      cli: { tool: 'other', code: "oc get clusterversion\noc get clusteroperators\noc get nodes\noc get mcp\noc adm upgrade recommend\n\n# disruption budgets that allow no restarts\noc get pdb -A | awk 'NR==1 || $5==0'" },
      watchOut: 'Fix every degraded Operator and firing alert first. A disruption budget with 0 allowed disruptions stops a node from emptying, so add another copy of that application or relax its budget.',
      verify: { expected: 'Every cluster Operator is Available and not Degraded, all nodes are Ready, and all pools show UPDATED True and UPDATING False.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.update, S.prepare],
    },
    {
      key: 'operators',
      title: 'Check Operators, APIs and 4.22’s changes',
      diagramFocus: ['operators', 'control'],
      why: 'An Operator that doesn’t support the next version can block the update, or stop working after it.',
      cli: { tool: 'other', code: "oc get csv -A\noc get apirequestcounts -o jsonpath='{range .items[?(@.status.removedInRelease!=\"\")]}{.status.removedInRelease}{\"\\t\"}{.metadata.name}{\"\\n\"}{end}'\noc get containerruntimeconfig" },
      watchOut: 'Look up each Operator’s supported OpenShift versions, storage and virtualisation ones first. Some need an update of their own between 4.21 and 4.22. Red Hat lists no Kubernetes API removals from 4.21 onwards, but check again on the day. The second command can miss scripts and tools that rarely run, so check those yourself. If you chose the runC container runtime, 4.22 still runs it but marks it as deprecated, so plan a move to crun.',
      verify: { expected: 'Every Operator is updated and has a version for 4.21 and 4.22, and nothing you run uses an API listed as removed in those versions.' },
      rollback: 'Nothing has changed, unless you updated an Operator. Follow its own documentation for that.',
      sources: [S.update, S.apis, S.notes],
    },
    {
      key: 'backup',
      title: 'Back up etcd',
      diagramFocus: ['control', 'backup'],
      why: 'It holds the cluster’s state. Red Hat recommends a recent copy in case the update fails.',
      cli: { tool: 'other', code: 'oc debug --as-root node/{{node}}\n\n# inside the debug shell:\nchroot /host\n/usr/local/bin/cluster-backup.sh /home/core/assets/backup\nls -l /home/core/assets/backup' },
      watchOut: 'Do this on one control plane node only. If the cluster uses a proxy, set the proxy variables in that shell first. Copy both files off the node, encrypted: they contain your cluster’s secrets. The copy only restores to exactly the same OpenShift version, so it’s for disasters and isn’t a way to undo an update.',
      verify: { expected: 'A snapshot_ file and a static_kuberesources_ file, both stored outside the cluster.' },
      rollback: 'Leave the debug shell. The backup changes nothing.',
      sources: [S.etcd, S.update],
    },
    {
      key: 'pause',
      title: 'Choose the channel and pause the workers',
      diagramFocus: ['workers', 'control'],
      why: 'Paused workers stay on 4.20 while the control plane takes two steps. That’s what saves you a round of restarts.',
      cli: { tool: 'other', code: "oc adm upgrade channel eus-4.22\n\noc patch mcp/{{pool}} --type merge --patch '{\"spec\":{\"paused\":true}}'\n\n# if you use machine health checks, pause each one\noc get machinehealthcheck -n openshift-machine-api\noc -n openshift-machine-api annotate mhc YOUR-CHECK cluster.x-k8s.io/paused=\"\"" },
      watchOut: 'Don’t pause the master pool. Plan to finish the next two steps in one go. Paused nodes don’t get renewed certificates, and if one changes, oc logs, oc exec and oc debug can stop working. A cluster with no separate workers can’t use this method: update to 4.21, then to 4.22, without pausing.',
      verify: { shell: 'bash', code: "oc get mcp {{pool}} -o jsonpath='{.spec.paused}{\"\\n\"}'\noc adm upgrade", expected: 'true, the eus-4.22 channel, and a list of 4.21 versions you can update to.' },
      rollback: 'Patch the pool again with "paused":false, and set the channel back to stable-4.20.',
      sources: [S.update],
    },
    {
      key: 'control',
      title: 'Update the control plane to 4.21, then 4.22',
      diagramFocus: ['control'],
      why: 'Each step must finish completely before the next one starts.',
      cli: { tool: 'other', code: '# first step\noc adm upgrade recommend\noc adm upgrade --to-latest=true\noc adm upgrade status\n\n# when 4.21 has finished, update any Operators that need it, then the second step\noc adm upgrade --to-latest=true\noc adm upgrade status' },
      watchOut: 'Check which version the first command recommends before you run the second. After the first step it must say 4.21, not still updating. Don’t use --force. If the update asks for an administrator’s acknowledgement, read what it’s about before you give it.',
      verify: { shell: 'bash', code: 'oc get clusterversion\noc get clusteroperators', expected: 'After each step: the new version, Progressing False, and every cluster Operator Available. At the end, 4.22.' },
      rollback: 'There isn’t one. Red Hat doesn’t support going back. If a step stalls, collect oc adm must-gather and open a support case.',
      sources: [S.update, S.prepare],
    },
    {
      key: 'workers',
      title: 'Unpause the workers',
      diagramFocus: ['workers', 'apps'],
      why: 'The workers now go straight from 4.20 to 4.22 with one restart each.',
      cli: { tool: 'other', code: "oc patch mcp/{{pool}} --type merge --patch '{\"spec\":{\"paused\":false}}'\noc get mcp -w\n\n# when every node is done, for each health check you paused\noc -n openshift-machine-api annotate mhc YOUR-CHECK cluster.x-k8s.io/paused-" },
      watchOut: 'If a node stays on SchedulingDisabled for a long time, a disruption budget is usually why. Find it with the command in step 1.',
      verify: { shell: 'bash', code: 'oc get mcp\noc get nodes\noc get pods -A | grep -vE "Running|Completed"', expected: 'Every pool shows UPDATED True, all nodes are Ready on the same Kubernetes version, and no pods are failing that weren’t before.' },
      rollback: 'You can pause the pool again to stop more nodes restarting while you fix an application. Nodes that have updated stay updated.',
      sources: [S.update],
    },
  ],
  finalChecks: 'The cluster is on 4.22, no pool is paused, no health check is paused, every Operator is healthy, and your applications work.',
  teardown: 'Delete the etcd backup files from the control plane node once you have them somewhere safe. Make a new etcd backup, because the old one doesn’t fit the new version.',
  related: {
    tools: ['kubernetes-yaml-generator', 'json-yaml-formatter', 'sla-downtime-calculator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['kubeadm-minor-version-upgrade', 'eks-cluster-version-upgrade', 'aks-cluster-upgrade'],
  },
  nextSteps: [
    { label: 'Upgrade a kubeadm Kubernetes cluster', href: '/guides/kubeadm-minor-version-upgrade' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does OpenShift 4.20 support end?', answer: 'Maintenance support ends on 21 April 2027. 4.20 also has Extended Update Support, which adds at least six months, until 21 October 2027. Premium subscriptions include that part. With a Standard one, you pay extra.' },
    { question: 'Can I go straight from 4.20 to 4.22?', answer: 'Not for the control plane: it goes through 4.21. The workers can, if you pause them, and that’s what this guide does.' },
    { question: 'Should I go to OpenShift 5 instead?', answer: 'Get to 4.22 first. OpenShift 5 changes more, including the operating system under the nodes, so treat it as a separate project.' },
    { question: 'Does this work for ROSA, Azure Red Hat OpenShift or OpenShift Dedicated?', answer: 'Not as written. Those are managed services with their own versions, dates and update steps, so follow the provider’s documentation.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 23 Dec 2026 by build chat 2 (C2 proposal round 4, batch L) under the label-to-source check. Not run (no OpenShift cluster here), so somebody with a test cluster should try it. The commands come from Red Hat’s 4.20 page on performing a cluster update; the 4.22 page that covers preparing for the update only loaded in part, so read it at the next review. The support dates were read in search extracts of Red Hat’s life cycle pages. Ours, not Red Hat’s: the disruption budget and failing pod checks, the API request command’s layout, the reasons things go wrong, spare capacity, and the advice on OpenShift 5.',
}
