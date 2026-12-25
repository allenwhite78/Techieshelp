/**
 * Upgrade guide (C2 proposal round 5, batch N): Apache Kafka 3.x on ZooKeeper to 3.9, then KRaft, then 4.3.
 * Brings the /end-of-support/apache-kafka page. Label-to-source checked (npm run guides:labels).
 * Sources checked 25 Dec 2026, read from the Kafka repository's own docs folders (3.9.1 and 4.4.0): upgrade notes, KRaft
 * operations, ZooKeeper to KRaft differences, compatibility; Confluent's supported versions and upgrade order.
 * Option names checked in the source of the Kafka tools. Not run: the downloads can't be reached here.
 */
import type { GuideSeed } from '.'

const S = {
  up39: { title: 'Upgrading to Kafka 3.9 (Apache Kafka)', url: 'https://kafka.apache.org/39/getting-started/upgrade/' },
  kraft39: { title: 'KRaft and the ZooKeeper migration, 3.9 (Apache Kafka)', url: 'https://kafka.apache.org/39/operations/kraft/' },
  up43: { title: 'Upgrading to Kafka 4.x (Apache Kafka)', url: 'https://kafka.apache.org/43/getting-started/upgrade/' },
  diff: { title: 'Differences between KRaft and ZooKeeper mode (Apache Kafka)', url: 'https://kafka.apache.org/43/getting-started/zk2kraft/' },
  compat: { title: 'Compatibility (Apache Kafka)', url: 'https://kafka.apache.org/43/getting-started/compatibility/' },
  confluent: { title: 'Supported versions (Confluent)', url: 'https://docs.confluent.io/platform/current/installation/versions-interoperability.html' },
  order: { title: 'Upgrade order for Confluent Platform (Confluent)', url: 'https://docs.confluent.io/operator/3.4/co-upgrade-cp.html' },
}

export const kafka39ZookeeperTo43Upgrade: GuideSeed = {
  slug: 'kafka-39-zookeeper-to-43-upgrade',
  title: 'Move Kafka off ZooKeeper and upgrade 3.9 to 4.3',
  summary: 'Move an Apache Kafka cluster from ZooKeeper to KRaft on version 3.9, then upgrade to 4.3. Every restart is one server at a time, and you can go back to ZooKeeper until the step that finishes the migration.',
  outcome: 'By the end Kafka 4.3 runs without ZooKeeper, with the same topics, data and consumers.',
  inShort: 'Kafka 4 can’t use ZooKeeper at all, so an older cluster has to change how it’s managed before it can be upgraded. Version 3.9 is the last one that runs both ways, so it’s the bridge. You bring every broker to 3.9, add three new controller servers, let them copy the settings out of ZooKeeper, and restart the brokers in the new mode, which is called KRaft. Until you finish the migration you can still go back. After that you can’t. Then upgrade to 4.3 one server at a time. Your messages stay on the brokers’ disks throughout.',
  keyPoints: [
    { point: 'Get to 3.9 first. It’s the last version that can run with ZooKeeper and without it.' },
    { point: 'Use three separate controller servers, with ID numbers that no broker uses.' },
    { point: 'Finishing the migration is the point of no return. Wait a week or two before you do it.' },
    { point: 'Kafka 4 brokers need Java 17, and clients older than 2.1 can’t connect.' },
    { point: 'Restart one server at a time, and wait until every partition has caught up.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['apache'],
  product: 'Apache Kafka',
  difficulty: 'advanced',
  timeMinutes: 480,
  costNote: 'Free, apart from three extra small servers',
  freeToTry: true,
  worksWith: 'Apache Kafka 3.x on ZooKeeper, through 3.9.2, to 4.3.2 on Linux (December 2026)',
  roles: [
    { role: 'An account that can use sudo on every Kafka and ZooKeeper server' },
    { role: 'Kafka administrator rights, if your cluster uses access rules' },
  ],
  prerequisites: [
    { item: 'At least three brokers, and topics with three copies. Otherwise each restart takes something offline.' },
    { item: 'Three new servers for the controllers. Kafka’s documentation suggests 5 GB of memory and 5 GB of disk for each.' },
    { item: 'A test cluster to rehearse on.' },
    { item: 'A list of every application that connects, and its Kafka client version.' },
  ],
  blastRadius: 'Every application that sends or reads messages through this cluster.',
  productionWarning: 'The brokers restart one at a time, in about five rounds. Rehearse on a test cluster, and don’t change topics or settings while the migration is running.',
  sceneSlug: 'guide-kafka-43',
  variables: [
    { key: 'domain', label: 'Your domain', default: 'contoso.example', pattern: '^[A-Za-z0-9.-]+$', help: 'The examples use kafka1, zk1 and ctrl1 to ctrl3 in this domain' },
    { key: 'clusterid', label: 'Cluster ID', default: 'MkU3OEVBNTcwNTJENDM2Qg', pattern: '^[A-Za-z0-9_-]{22}$', help: 'You read this from ZooKeeper in step 3' },
    { key: 'home', label: 'Kafka folder', default: '/opt/kafka', pattern: '^/[A-Za-z0-9._/-]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check what would stop you',
      diagramFocus: ['brokers', 'apps'],
      why: 'Some settings that 3.9 accepts stop a Kafka 4 broker from starting. A few clusters should wait before they move to KRaft at all.',
      portal: {
        settings: [
          { setting: 'ZooKeeper version', value: '3.8.3 or later before you go to Kafka 3.9' },
          { setting: 'Several data disks on one broker', value: 'The 3.9 documentation calls this early access in KRaft. Test it well, or move to one disk first' },
          { setting: 'Passwords set with kafka-configs', value: 'ZooKeeper mode encrypted them. The controllers need the same password.encoder settings to read them. KRaft then stores them unencrypted, so protect the controllers’ disks' },
          { setting: 'message.format.version and log.message.format.version', value: 'Gone in 4.0. Remove them from topics and brokers' },
          { setting: 'segment.bytes under 1 MB', value: 'No longer allowed in 4.0. Raise it' },
          { setting: 'Client applications', value: 'Need version 2.1 or later. Check libraries that aren’t written in Java too' },
          { setting: 'The original MirrorMaker', value: 'Gone in 4.0. Use MirrorMaker 2' },
        ],
      },
      cli: { tool: 'other', code: `cd {{home}}
bin/kafka-topics.sh --version
java -version
bin/kafka-topics.sh --bootstrap-server kafka1.{{domain}}:9092 --describe --topics-with-overrides
bin/kafka-topics.sh --bootstrap-server kafka1.{{domain}}:9092 --describe --under-replicated-partitions` },
      watchOut: 'If your cluster already runs in KRaft mode, skip to step 7. If you use Confluent, Amazon MSK or another packaged Kafka, follow that supplier’s own migration steps.',
      verify: { expected: 'The last command prints nothing, and you have a plan for every line in the table.' },
      rollback: 'Nothing has changed.',
      sources: [S.up39, S.kraft39, S.up43, S.compat, S.diff],
    },
    {
      key: 'to39',
      title: 'Bring every broker to 3.9',
      diagramFocus: ['brokers', 'zk'],
      why: 'Kafka’s migration steps start from 3.9, with the 3.9 protocol switched on. That takes two rounds of restarts.',
      cli: { tool: 'other', code: `# in server.properties, before you change the software:
#   inter.broker.protocol.version=3.8     (the version you run NOW)

# round 1: one broker at a time, stop it, switch to the 3.9.2 files, start it
sudo systemctl stop kafka
sudo systemctl start kafka
bin/kafka-topics.sh --bootstrap-server kafka1.{{domain}}:9092 --describe --under-replicated-partitions

# round 2, when everything works: change the line, then restart one at a time
#   inter.broker.protocol.version=3.9` },
      watchOut: 'After each restart, wait until the last command prints nothing. If you restart the next broker too soon, some topics can go offline.',
      verify: { expected: 'Every broker runs 3.9.2 with inter.broker.protocol.version=3.9, and no partition is behind.' },
      rollback: 'During round 1, put the old files back one broker at a time. Once a broker has restarted with 3.9 in round 2, you can’t go back to an older version.',
      sources: [S.up39, S.kraft39],
    },
    {
      key: 'controllers',
      title: 'Set up three controllers',
      diagramFocus: ['ctrl', 'zk'],
      why: 'The controllers take over ZooKeeper’s job. They have to start with your existing cluster ID, or the brokers won’t join them.',
      cli: { tool: 'other', code: `# read the cluster ID
bin/zookeeper-shell.sh zk1.{{domain}}:2181 get /cluster/id

# run this three times, once for each controller, and keep the answers
bin/kafka-storage.sh random-uuid

# controller.properties on ctrl1 (ctrl2 is 3001, ctrl3 is 3002):
#   process.roles=controller
#   node.id=3000
#   listeners=CONTROLLER://ctrl1.{{domain}}:9093
#   controller.listener.names=CONTROLLER
#   controller.quorum.bootstrap.servers=ctrl1.{{domain}}:9093,ctrl2.{{domain}}:9093,ctrl3.{{domain}}:9093
#   log.dirs=/var/lib/kafka-controller
#   zookeeper.metadata.migration.enable=true
#   zookeeper.connect=zk1.{{domain}}:2181
#   inter.broker.listener.name=PLAINTEXT

# on each controller, with the SAME list each time:
bin/kafka-storage.sh format --cluster-id {{clusterid}} --initial-controllers "3000@ctrl1.{{domain}}:9093:UUID1,3001@ctrl2.{{domain}}:9093:UUID2,3002@ctrl3.{{domain}}:9093:UUID3" --config controller.properties

# then start it, or set up a service as you did for the brokers
bin/kafka-server-start.sh -daemon controller.properties` },
      watchOut: 'The numbers 3000 to 3002 must not match any broker’s ID. Copy zookeeper.connect exactly from a broker, including any folder at the end. If your brokers have password.encoder lines, or use TLS, sign-in or access rules, set those up on the controllers as well: these examples don’t.',
      verify: { shell: 'bash', code: 'bin/kafka-metadata-quorum.sh --bootstrap-controller ctrl1.{{domain}}:9093 describe --status', expected: 'With all three started, it shows one leader and three voters.' },
      rollback: 'Stop the controllers and delete their data. The brokers haven’t been told about them yet.',
      sources: [S.kraft39],
    },
    {
      key: 'migrate',
      title: 'Connect the brokers, and let the data copy',
      diagramFocus: ['brokers', 'ctrl', 'zk'],
      why: 'When the last broker restarts with these lines, the controllers copy everything from ZooKeeper by themselves.',
      cli: { tool: 'other', code: `# add to server.properties on every broker, and keep the ZooKeeper lines:
#   zookeeper.metadata.migration.enable=true
#   controller.quorum.bootstrap.servers=ctrl1.{{domain}}:9093,ctrl2.{{domain}}:9093,ctrl3.{{domain}}:9093
#   controller.listener.names=CONTROLLER
#   listener.security.protocol.map=PLAINTEXT:PLAINTEXT,CONTROLLER:PLAINTEXT

# restart one broker at a time, then look on the controllers:
grep -r "Completed migration of metadata" {{home}}/logs/` },
      watchOut: 'Each broker needs a fixed broker.id in its file, even if Kafka chose the number. If you already have a listener.security.protocol.map, add the CONTROLLER part to it instead of replacing it.',
      verify: { expected: 'The active controller’s log says Completed migration of metadata from Zookeeper to KRaft, and messages still flow.' },
      rollback: 'Stop the controllers. Straight away, run delete /controller and delete /migration in zookeeper-shell.sh, so that a broker can take charge again. Then take the new lines out of every broker and restart them one at a time.',
      sources: [S.kraft39],
    },
    {
      key: 'kraft',
      title: 'Restart the brokers in KRaft mode',
      diagramFocus: ['brokers', 'ctrl'],
      why: 'The brokers now take their instructions from the controllers. ZooKeeper is still kept up to date, so you can still go back.',
      cli: { tool: 'other', code: `# in server.properties on each broker:
#   add      process.roles=broker
#   change   broker.id=0   to   node.id=0     (same number)
#   remove   inter.broker.protocol.version
#   remove   zookeeper.metadata.migration.enable
#   remove   zookeeper.connect and every other zookeeper line
#   remove   control.plane.listener.name, if it's there
#   change   authorizer.class.name, if you use kafka.security.authorizer.AclAuthorizer, to
#            org.apache.kafka.metadata.authorizer.StandardAuthorizer

# restart one broker at a time, and check after each:
bin/kafka-topics.sh --bootstrap-server kafka1.{{domain}}:9092 --describe --under-replicated-partitions` },
      watchOut: 'Keep a copy of each broker’s file from before this step. The way back needs its ZooKeeper lines. The ID number must stay the same, or the broker won’t recognise its own data.',
      verify: { shell: 'bash', code: 'bin/kafka-metadata-quorum.sh --bootstrap-server kafka1.{{domain}}:9092 describe --status', expected: 'It lists three voters, and every broker is an observer. Applications send and read normally.' },
      rollback: 'Two rounds. First put back each broker’s file from step 4, with the migration line still true, and restart one at a time. Then stop the controllers, run delete /controller in zookeeper-shell.sh, take out the migration and controller lines, and restart one at a time again.',
      sources: [S.kraft39],
    },
    {
      key: 'finalise',
      title: 'Wait, then finish the migration',
      diagramFocus: ['ctrl', 'zk'],
      why: 'This stops Kafka writing to ZooKeeper. It can’t be undone, so give it a week or two of normal work first.',
      cli: { tool: 'other', code: `# in controller.properties on each controller, remove:
#   zookeeper.metadata.migration.enable=true
#   zookeeper.connect=...

# restart one controller at a time, and check after each:
bin/kafka-metadata-quorum.sh --bootstrap-controller ctrl1.{{domain}}:9093 describe --status
bin/kafka-features.sh --bootstrap-controller ctrl1.{{domain}}:9093 describe` },
      watchOut: 'Keep ZooKeeper running until this is done. Check that nothing else uses it before you switch it off.',
      verify: { expected: 'The quorum still has a leader and three voters, and metadata.version is 3.9.' },
      rollback: 'There’s no way back to ZooKeeper after this step.',
      sources: [S.kraft39],
    },
    {
      key: 'upgrade',
      title: 'Upgrade to 4.3, one server at a time',
      diagramFocus: ['brokers', 'ctrl'],
      why: 'With ZooKeeper gone this is an ordinary upgrade. The new features stay off until you run the last command.',
      portal: {
        settings: [
          { setting: 'Java', value: '17 or later on every broker and controller' },
          { setting: 'Logging', value: 'Kafka 4 uses Log4j 2. Start from the new log4j2.yaml and copy your changes across' },
          { setting: 'Configuration files', value: 'The examples moved from config/kraft to config. Check that your service uses the right path' },
          { setting: 'Order', value: 'Controllers first, then brokers' },
        ],
      },
      cli: { tool: 'other', code: `# on each server in turn: stop it, switch to the 4.3.2 files, start it, and check:
bin/kafka-metadata-quorum.sh --bootstrap-server kafka1.{{domain}}:9092 describe --replication
bin/kafka-topics.sh --bootstrap-server kafka1.{{domain}}:9092 --describe --under-replicated-partitions

# when every server runs 4.3.2 and everything works:
bin/kafka-features.sh --bootstrap-server kafka1.{{domain}}:9092 upgrade --release-version 4.3` },
      watchOut: 'Don’t run the last command on the same day. Once you have, you can’t go back to 3.9.',
      verify: { shell: 'bash', code: 'bin/kafka-features.sh --bootstrap-server kafka1.{{domain}}:9092 describe', expected: 'metadata.version shows a 4.3 level, and no partition is behind.' },
      rollback: 'Before the last command, put the 3.9.2 files and settings back one server at a time. Afterwards Kafka doesn’t support going back.',
      sources: [S.up43, S.order],
    },
    {
      key: 'finish',
      title: 'Test the applications and tidy up',
      diagramFocus: ['apps', 'brokers'],
      why: 'Old client libraries and scripts are what usually fail, and they fail in the application, not in Kafka.',
      portal: {
        settings: [
          { setting: 'Each application', value: 'Sends and reads, with no growing delay' },
          { setting: 'Scripts', value: 'The --zookeeper option has gone. Use --bootstrap-server' },
          { setting: 'Monitoring', value: 'Some measurements changed name. Add alerts for the controllers' },
          { setting: 'Access rules', value: 'An account that shouldn’t have access is still refused' },
          { setting: 'Client libraries', value: 'Upgrade them afterwards, one application at a time' },
        ],
      },
      watchOut: 'Kafka 4 clients wait up to 5 milliseconds before they send, so that they can group messages. Set linger.ms to 0 if an application can’t accept that.',
      verify: { expected: 'Every application works, and consumer delay looks the same as before the upgrade.' },
      rollback: 'Put the old client library back in the application that fails. Clients from 2.1 onwards can still connect.',
      sources: [S.up43, S.diff, S.compat],
    },
  ],
  finalChecks: 'Every server runs 4.3.2, the quorum has three voters, no partition is behind, every application works, and nothing connects to ZooKeeper.',
  teardown: 'Switch off the ZooKeeper servers and keep their disks for a few weeks. Remove the old Kafka files and the copies of server.properties that contain passwords.',
  related: {
    tools: ['sla-downtime-calculator', 'json-yaml-formatter'],
    walkthroughs: ['event-driven-pub-sub', 'change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['rabbitmq-43-to-44-upgrade', 'java-17-to-25-lts'],
  },
  nextSteps: [
    { label: 'Move a Java app from JDK 17 to JDK 25 LTS', href: '/guides/java-17-to-25-lts' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'Is Kafka 3.9 still supported?', answer: 'Not by the Apache project, which now looks after 4.2, 4.3 and 4.4. Confluent supports its own version, Confluent Platform 7.9, until 19 February 2027, or a year longer with Platinum support.' },
    { question: 'Can I upgrade straight from ZooKeeper to Kafka 4?', answer: 'No. Kafka 4 has no ZooKeeper mode at all. You have to migrate to KRaft on 3.9 first, and then upgrade.' },
    { question: 'Should I go to 4.3 or 4.4?', answer: 'This guide uses 4.3.2, which has had two rounds of fixes. 4.4.0 is newer. You can go straight to it from 3.9 in KRaft mode, but read its notes first: brokers with OAuth sign-in now refuse to start unless the expected audience and issuer are set.' },
    { question: 'Will messages be lost?', answer: 'They shouldn’t be. The migration moves the cluster’s settings, and your messages stay where they are on the brokers. The risk comes from restarting too quickly while copies are still catching up.' },
    { question: 'Can the brokers also be the controllers?', answer: 'Kafka allows it, but its documentation says to avoid it in important environments. Separate controllers can be restarted and upgraded without touching the brokers.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 25 Dec 2026 by build chat 2 (C2 proposal round 5, batch N) under the label-to-source check, from the docs folders in the Kafka repository. NOT run: Kafka’s downloads and Maven can’t be reached from here. Option names for kafka-storage, kafka-topics, kafka-metadata-quorum and kafka-features were checked in the tools’ source. Differs from Kafka’s 3.9 page on purpose: it says rmr in zookeeper-shell, but ZooKeeper 3.8.4, which ships with 3.9, has no rmr command (checked in its source), so the guide uses delete; neither entry has children. That the controllers need the brokers’ password.encoder settings comes from the source (ControllerServer and ZkConfigMigrationClient, 3.9.1), not from the page. Controllers before brokers is Confluent’s order; Kafka’s page doesn’t give one. Putting 3.9.2 back before the feature upgrade is our reading of Kafka’s two-stage procedure. Ours: three controllers numbered 3000 to 3002, checking under-replicated partitions between restarts, and waiting a day before the feature upgrade. Kafka’s page mentions a week or two before finishing.',
}
