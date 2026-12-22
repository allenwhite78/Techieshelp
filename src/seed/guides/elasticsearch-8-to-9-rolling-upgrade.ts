/**
 * Upgrade guide (C2 proposal round 2, batch F): Elasticsearch 8.19 to 9.x, rolling. Brings the /end-of-support/elasticsearch page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 21 Dec 2026 (elastic.co/docs): Upgrade Elasticsearch; Prepare to upgrade; Upgrade Assistant; Install
 * Elasticsearch with a Debian package; Create snapshots; Cluster state encryption; plus the GitHub releases page (9.6.0 on
 * 7 Dec 2026, 8.19.26 on 23 Nov 2026).
 * Not run here: Elastic's download site isn't reachable from this workspace.
 */
import type { GuideSeed } from '.'

const E = 'https://www.elastic.co/docs'
const S = {
  upgrade: { title: 'Upgrade Elasticsearch (Elastic)', url: `${E}/deploy-manage/upgrade/deployment-or-cluster/elasticsearch` },
  prepare: { title: 'Prepare to upgrade (Elastic)', url: `${E}/deploy-manage/upgrade/prepare-to-upgrade` },
  overview: { title: 'Deployment, cluster, and orchestrator upgrades (Elastic)', url: `${E}/deploy-manage/upgrade` },
  deb: { title: 'Install Elasticsearch with a Debian package (Elastic)', url: `${E}/deploy-manage/deploy/self-managed/install-elasticsearch-with-debian-package` },
  snapshot: { title: 'Snapshot and restore (Elastic)', url: `${E}/deploy-manage/tools/snapshot-and-restore` },
  kibana: { title: 'Upgrade Kibana (Elastic)', url: `${E}/deploy-manage/upgrade/deployment-or-cluster/kibana` },
  eol: { title: 'Elastic Product End of Life Dates (Elastic)', url: 'https://www.elastic.co/support/eol' },
  encryption: { title: 'Cluster state encryption (Elastic)', url: `${E}/reference/elasticsearch/cluster-state-encryption-key` },
}

const es = (path: string, extra = '') => `curl --cacert /etc/elasticsearch/certs/http_ca.crt -u {{esUser}} ${extra}"https://{{node}}:9200/${path}"`
const put = (body: string) => `-X PUT -H "Content-Type: application/json" -d '${body}' `

export const elasticsearch8To9RollingUpgrade: GuideSeed = {
  slug: 'elasticsearch-8-to-9-rolling-upgrade',
  title: 'Upgrade Elasticsearch 8.19 to 9 with a rolling upgrade',
  summary: 'Move a self-managed Elasticsearch cluster from 8.19 to 9.x on Debian or Ubuntu, one node at a time. Clear the Upgrade Assistant’s critical issues, take a snapshot, upgrade data nodes first and master-eligible nodes last, then upgrade Kibana.',
  outcome: 'By the end every node runs the same 9.x version, the cluster is green, Kibana matches it, and you have a snapshot from before the upgrade.',
  inShort: 'Update every node to the latest 8.19 patch and fix all critical issues in Kibana’s Upgrade Assistant, including indices created in 7.x. Take a snapshot. For each node: limit shard allocation to primaries, stop it, install the 9.x package, update plugins, start it, set allocation back and wait for green. Upgrade data nodes first and master-eligible nodes last, then Kibana. Once the first node is on 9.x you have to finish: you can’t go back without rebuilding from the snapshot.',
  keyPoints: [
    { point: 'Elastic stops maintaining 8.x, security patches included, on 15 January 2027.' },
    { point: 'Go through the latest 8.19 patch: Elasticsearch 9.1 and later can’t be reached from anything older.' },
    { point: 'Once one node runs 9.x there’s no way back. Finish the upgrade, or rebuild on 8.19 and restore a snapshot.' },
    { point: 'Indices created in 7.x must be reindexed, deleted or marked read-only first.' },
    { point: 'Upgrade data nodes first, tier by tier, and master-eligible nodes last.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['elastic'],
  product: 'Elasticsearch',
  difficulty: 'advanced',
  timeMinutes: 180,
  costNote: 'Free on the Basic licence',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Self-managed Elasticsearch 8.19 to 9.6, installed from Debian packages (December 2026)',
  licences: 'Every step here works on Elastic’s free Basic licence.',
  roles: [{ role: 'sudo on each node' }, { role: 'An Elasticsearch user that can manage the cluster and take snapshots (the elastic superuser covers both)' }],
  prerequisites: [
    { item: 'A self-managed cluster with at least three nodes and replicas for every index, so each node can be stopped in turn.' },
    { item: 'A registered snapshot repository.' },
    { item: 'Plugins, clients, Logstash and Beats versions that work with 9.x. The 8.19 versions of Beats, Logstash and Elastic Agent do.' },
    { item: 'Enough time to finish every node once you start.' },
  ],
  blastRadius: 'Everything that searches or writes to this cluster. A healthy cluster keeps answering while each node restarts; Kibana may not work until it’s upgraded too.',
  productionWarning: 'Upgrade a test cluster first, and a monitoring cluster before production. Don’t start unless you can finish every node.',
  sceneSlug: 'guide-elasticsearch-9',
  variables: [
    { key: 'node', label: 'Node you’re upgrading', default: 'es1.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'esUser', label: 'Elasticsearch user', default: 'elastic', pattern: '^[A-Za-z0-9._-]+$', help: 'curl asks for its password.' },
    { key: 'target', label: 'Elasticsearch 9 version', default: '9.6.0', pattern: '^9\\.[0-9]+\\.[0-9]+$' },
    { key: 'repository', label: 'Snapshot repository', default: 'backups', pattern: '^[a-z0-9_-]+$' },
  ],
  steps: [
    {
      key: 'prepare',
      title: 'Get to 8.19 and clear the Upgrade Assistant',
      diagramFocus: ['kibana', 'data'],
      why: 'The Upgrade Assistant in 8.19 finds what 9.x would reject: old indices, removed settings and deprecated features. Its critical issues must be fixed first.',
      portal: {
        breadcrumb: [{ item: 'Kibana' }, { item: 'Stack Management' }, { item: 'Upgrade Assistant' }],
        settings: [
          { setting: 'Cluster version', value: 'The latest 8.19 patch on every node' },
          { setting: 'Critical issues', value: 'None left, for Elasticsearch and Kibana' },
          { setting: 'Indices created in 7.x', value: 'Reindex, delete or mark read-only' },
          { setting: 'Enterprise Search', value: 'Remove it first: it isn’t available in 9.x' },
        ],
      },
      cli: { tool: 'other', code: `${es('_cat/nodes?v&h=name,node.role,master,version')}\n${es('_migration/deprecations?pretty')}` },
      watchOut: 'Take a snapshot before you let the assistant reindex anything. Machine learning and transform indices from 7.x are easy to miss, so check for them in the deprecations output.',
      verify: { expected: 'Every node shows 8.19.x, and nothing in the deprecations output has "level" : "critical".' },
      rollback: 'Restore an index from the snapshot if a reindex goes wrong. The cluster is still on 8.19.',
      sources: [S.prepare, S.overview, S.eol],
    },
    {
      key: 'snapshot',
      title: 'Take a snapshot',
      diagramFocus: ['data', 'snapshot'],
      why: 'A snapshot is the only supported backup, and copying data folders doesn’t work. After the first node is upgraded it’s also your only way back.',
      cli: { tool: 'other', code: `${es('_snapshot/{{repository}}/before-9?wait_for_completion=true&pretty', '-X PUT ')}\n${es('_snapshot/{{repository}}/before-9?pretty')}` },
      watchOut: 'Snapshots leave out closed indices, elasticsearch.yml, the keystore and certificates. Open any closed index you need first, and copy /etc/elasticsearch from each node to somewhere safe.',
      verify: { expected: '"state" : "SUCCESS" and no failed shards.' },
      rollback: 'Delete the snapshot if you don’t need it.',
      sources: [S.snapshot, S.prepare],
    },
    {
      key: 'data-nodes',
      title: 'Upgrade the data nodes, one at a time',
      diagramFocus: ['data'],
      why: 'Limiting allocation to primaries stops the cluster copying a stopped node’s shards around. Elastic’s order is frozen, cold, warm, hot, then other data nodes, so shards can always move to a node that can read them.',
      cli: { tool: 'other', code: `${es('_cluster/settings', put('{"persistent":{"cluster.routing.allocation.enable":"primaries"}}'))}\n${es('_flush', '-X POST ')}\n\n# on {{node}}\necho "deb [signed-by=/usr/share/keyrings/elasticsearch-keyring.gpg] https://artifacts.elastic.co/packages/9.x/apt stable main" | sudo tee /etc/apt/sources.list.d/elastic-9.x.list\nsudo apt-get update\nsudo systemctl stop elasticsearch.service\nsudo apt-get install elasticsearch={{target}}\nsudo /usr/share/elasticsearch/bin/elasticsearch-plugin list\nsudo systemctl daemon-reload\nsudo systemctl start elasticsearch.service` },
      watchOut: 'If the plugin list shows any, remove and reinstall each one before you start the node: a plugin built for 8.19 stops it starting. Leave cluster.initial_master_nodes unset, and check discovery.seed_hosts (or seed_providers) is set on every node. Take the old 8.x line out of your apt sources.',
      verify: { shell: 'bash', code: es('_cat/nodes?v&h=name,node.role,master,version'), expected: '{{node}} is listed with version {{target}}. Go to the next step before you touch another node.' },
      rollback: 'You can’t downgrade a node or return the cluster to 8.19. Fix the node and carry on. To go back, build an empty 8.19 cluster and restore the snapshot.',
      sources: [S.upgrade, S.deb],
    },
    {
      key: 'green',
      title: 'Set allocation back and wait for green',
      diagramFocus: ['data'],
      why: 'The node’s replica shards have to recover before another node goes down, or you risk losing the only copy of a shard.',
      cli: { tool: 'other', code: `${es('_cluster/settings', put('{"persistent":{"cluster.routing.allocation.enable":null}}'))}\n${es('_cluster/health?wait_for_status=green&timeout=60s&pretty')}\n${es('_cat/recovery?v=true&active_only=true')}` },
      watchOut: 'Part way through, some replicas can’t be placed, because a 9.x shard can’t be copied to an 8.19 node. If the cluster stays yellow with nothing recovering, that’s usually why, and it clears as more nodes are upgraded.',
      verify: { expected: '"status" : "green". Then repeat steps 3 and 4 for the next data node, and after those for any ingest, machine learning or coordinating nodes.' },
      rollback: 'Nothing to undo: this puts the setting back to normal.',
      sources: [S.upgrade],
    },
    {
      key: 'masters',
      title: 'Upgrade the master-eligible nodes last',
      diagramFocus: ['masters'],
      why: 'Upgraded nodes can join a cluster with an older elected master, but older nodes can’t always join one with a newer master. So masters go last, one at a time.',
      cli: { tool: 'other', code: `# on each master-eligible node in turn, as in step 3\nsudo apt-get update\nsudo systemctl stop elasticsearch.service\nsudo apt-get install elasticsearch={{target}}\nsudo systemctl daemon-reload\nsudo systemctl start elasticsearch.service\n${es('_cat/nodes?v&h=name,node.role,master,version')}` },
      watchOut: 'In a small cluster where every node is both data and master-eligible, treat them all as data nodes, and upgrade the elected master (the * in the master column) last. Add the 9.x repository on these nodes too.',
      verify: { expected: 'Every node shows {{target}}, one has * in the master column, and the cluster is green.' },
      rollback: 'As in step 3: finish the upgrade, or rebuild on 8.19 from the snapshot.',
      sources: [S.upgrade],
    },
    {
      key: 'kibana',
      title: 'Upgrade Kibana and finish off',
      diagramFocus: ['kibana'],
      why: 'Kibana must run the same version as Elasticsearch, and is always upgraded after it. Its saved objects are migrated when it starts.',
      cli: { tool: 'other', code: `# on every Kibana server: stop them all before you upgrade any\nsudo systemctl stop kibana.service\n\n# then on each one, with the 9.x repository added\nsudo apt-get update && sudo apt-get install kibana={{target}}\nsudo systemctl start kibana.service\n\n${es('_health_report/cluster_state_encryption?pretty')}` },
      watchOut: 'Never run old and new Kibana servers at the same time: it can lose data or make the upgrade fail. Reinstall any Kibana plugins before you start it. Clusters created before 9.5 have no cluster state encryption password, and the health report will say so. The cluster is fine without one, but features that store credentials will fail until you add it. Put it in every node’s keystore before you reload secure settings on any of them.',
      verify: { expected: 'You can sign in to Kibana, dashboards load, and its version matches {{target}}.' },
      rollback: 'Kibana has to match Elasticsearch, so it can’t go back on its own. If its migration fails, stop every instance, fix the cause in the log and start it again. The snapshot from step 2 holds its saved objects.',
      sources: [S.kibana, S.encryption],
    },
  ],
  finalChecks: 'Every node and Kibana run {{target}}, the cluster is green with allocation back to normal, searches and indexing work from your applications, and a new snapshot succeeds on 9.x.',
  teardown: 'Keep the before-9 snapshot until you’re sure of the upgrade, then delete it.',
  related: {
    tools: ['json-yaml-formatter', 'cron-task-generator', 'systemd-unit-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['grafana-12-to-13-upgrade', 'prometheus-grafana-docker'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Upgrade Grafana 12 to 13', href: '/guides/grafana-12-to-13-upgrade' },
  ],
  faqs: [
    { question: 'Can I upgrade straight from Elasticsearch 8.15 to 9?', answer: 'No. Upgrade to the latest 8.19 patch first, clear the Upgrade Assistant, then upgrade to 9.x.' },
    { question: 'Can I roll back an Elasticsearch 9 upgrade?', answer: 'Not in place. Once one node runs 9.x, the only way back is to build an empty 8.19 cluster and restore a snapshot taken before the upgrade.' },
    { question: 'In what order should I upgrade Elasticsearch nodes?', answer: 'Data nodes first (frozen, cold, warm, hot, then other data nodes), then any other nodes, and master-eligible nodes last.' },
    { question: 'When does Elasticsearch 8.19 reach end of life?', answer: 'Elastic stops maintaining it, including security patches, on 15 January 2027. Support for customers with a subscription ends on 15 July 2027.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 21 Dec 2026 by build chat 2 (C2 proposal round 2, batch F) under the label-to-source check. **Not run:** Elastic’s download site and Docker Hub aren’t reachable from this workspace. Elastic’s Console requests are written as curl commands that ask for the password. Ours, not Elastic’s: the curl form and CA path, copying /etc/elasticsearch, the daemon-reload line on upgrade, removing the 8.x apt line, reinstalling plugins by hand, upgrading the elected master last in small clusters, the three-node and replica advice, the health check’s wait_for_status, the Kibana service commands, what to do if its migration fails, and the statement that every step works on the Basic licence. Corrected on 21 Dec 2026 in re-audit round 10: stop every Kibana instance first, the January maintenance date, closed indices, and discovery.seed_hosts. Release dates from GitHub: 9.6.0 on 7 Dec 2026, 8.19.26 on 23 Nov 2026. Elastic has announced a stricter check on encryption passwords from 9.5.9 and 9.6.1: recheck step 6 when those are out.',
}
