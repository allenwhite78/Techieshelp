/**
 * Upgrade guide (C2 proposal round 3, batch G): Redis 6.2 to Valkey 9.1 by replication, on a new server with Docker Compose.
 * Brings the /end-of-support/redis page. Written under the label-to-source check (npm run guides:labels).
 * Sources checked 22 Dec 2026:
 * - Redis Open Source version management: 6.2 (extended) ends 1 Apr 2027; 7.2 and 7.4 1 Dec 2029; 8.2 1 Sep 2030.
 * - Redis, Upgrade a standalone instance to Redis 8: supported paths start at 7.x.
 * - Redis licences: BSD-3-Clause to 7.2; RSALv2 or SSPLv1 for 7.4; those or AGPLv3 from 8.
 * - Valkey migration: compatible with Redis OSS 7.2 and earlier; REPLICAOF, wait for master_link_status:up, REPLICAOF NO ONE;
 *   not with data files from Redis 7.4 or later; INFO still reports redis_version 7.2.4; Redis clients, configuration and
 *   module API work.
 * - Valkey download: 9.1.5 (9 Dec 2026). valkey-container on GitHub: user ID 999, /data, protected mode off by default.
 * Run on 22 Dec 2026 with Redis 6.2.24 and Valkey 9.1.5 built from source: see reviewNotes for what was and wasn't run.
 */
import type { GuideSeed } from '.'

const S = {
  versions: { title: 'Redis Open Source version management (Redis)', url: 'https://redis.io/docs/latest/operate/oss_and_stack/install/version-mgmt/' },
  redis8: { title: 'Upgrade a standalone Redis instance to Redis 8 (Redis)', url: 'https://redis.io/docs/latest/operate/oss_and_stack/install/upgrade/standalone/' },
  licences: { title: 'Redis licences (Redis)', url: 'https://redis.io/legal/licenses/' },
  migration: { title: 'Migration from Redis to Valkey (Valkey)', url: 'https://valkey.io/topics/migration/' },
  download: { title: 'Download Valkey (Valkey)', url: 'https://valkey.io/download/' },
  container: { title: 'Valkey container image source (GitHub)', url: 'https://github.com/valkey-io/valkey-container' },
  persistence: { title: 'Persistence (Valkey)', url: 'https://valkey.io/topics/persistence/' },
  acl: { title: 'Access control lists (Valkey)', url: 'https://valkey.io/topics/acl/' },
  replication: { title: 'Replication (Valkey)', url: 'https://valkey.io/topics/replication/' },
}

export const redis62ToValkeyMigration: GuideSeed = {
  slug: 'redis-62-to-valkey-migration',
  title: 'Move from Redis 6.2 to Valkey with replication',
  summary: 'Replace a Redis 6.2 server before support ends on 1 April 2027: choose between Valkey and newer Redis versions, start Valkey beside the old server, let it copy the data as a replica, then switch your applications over with only a short pause in writes.',
  outcome: 'By the end your applications use Valkey with all their data, and the old Redis server is stopped but untouched, in case you need it.',
  inShort: 'Redis Open Source 6.2 support ends on 1 April 2027. Valkey, the BSD-licensed fork, accepts data straight from 6.2, and Redis clients work with it unchanged. Redis’s own documented upgrade to version 8 starts from 7.x, so staying with Redis means going to 7.2 or 7.4 first. To move, start Valkey on a new server as a replica of Redis 6.2 and wait for it to catch up. Stop your applications writing, promote Valkey, and point them at it. Redis 6.2 can’t read Valkey 9 files, so leave the old server as it is until you’re sure.',
  keyPoints: [
    { point: 'Valkey can copy data directly from Redis 7.2 or earlier. It can’t load data files from Redis 7.4 or later.' },
    { point: 'Your applications keep their Redis client libraries; only the address changes.' },
    { point: 'Replication copies every database and expiry time, but not ACL users. Create those again.' },
    { point: 'The official Valkey container turns protected mode off, so turn it on in your own configuration and set a password.' },
    { point: 'Once Valkey takes writes, going back to Redis 6.2 means losing them.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['valkey', 'redis'],
  product: 'Valkey',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Free (Valkey is open source under the BSD licence)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'A single Redis 6.2 server to Valkey 9.1 in Docker Compose (December 2026). Not Redis Cluster or Sentinel',
  roles: [{ role: 'A server account that can use sudo and docker on the new server' }, { role: 'The Redis password, or a user allowed to run replication and administration commands' }],
  prerequisites: [
    { item: 'A new Linux server with Docker Compose that can reach the old one on port {{port}} over a private network. Replication isn’t encrypted here.' },
    { item: 'At least as much memory on the new server as Redis uses now, with room to spare.' },
    { item: 'redis-cli on the old server.' },
    { item: 'A way to stop your applications writing for a few minutes.' },
  ],
  blastRadius: 'Every application that uses this Redis server. They pause while you switch over; the old server keeps serving them until then.',
  productionWarning: 'Test your application against the Valkey copy before you switch. Commands changed between Redis 6.2 and 7.2, and Lua scripts and modules are where problems usually show.',
  sceneSlug: 'guide-redis-valkey',
  variables: [
    { key: 'oldHost', label: 'Old Redis server IP', default: '192.0.2.10', pattern: '^[0-9.]+$' },
    { key: 'newHost', label: 'New Valkey server IP', default: '192.0.2.20', pattern: '^[0-9.]+$', help: 'Its private address. Valkey listens only here.' },
    { key: 'port', label: 'Port', default: '6379', pattern: '^[0-9]{2,5}$' },
    { key: 'version', label: 'Valkey version', default: '9.1.5', pattern: '^9\\.[0-9]+\\.[0-9]+$', help: 'Check valkey.io/download for the newest patch.' },
  ],
  steps: [
    {
      key: 'choose',
      title: 'Check what you have and choose where to go',
      diagramFocus: ['old'],
      why: 'Valkey is the shortest route from 6.2. Redis is a good choice too, but takes two moves. Modules matter most: Valkey only helps if there’s a Valkey version of each one you use.',
      portal: {
        settings: [
          { setting: 'Valkey 9.1', value: 'One move from 6.2. BSD licence' },
          { setting: 'Redis 7.2', value: 'BSD licence, supported until 1 December 2029' },
          { setting: 'Redis 7.4', value: 'RSALv2 or SSPLv1 licence, supported until 1 December 2029' },
          { setting: 'Redis 8.2', value: 'RSALv2, SSPLv1 or AGPLv3 licence, supported until 1 September 2030. Go to 7.x first' },
        ],
      },
      cli: { tool: 'other', code: '# on the old server; leave out --askpass if there is no password\nredis-cli -p {{port}} --askpass\n\n# then, at the prompt:\nINFO server\nINFO memory\nINFO keyspace\nMODULE LIST\nACL LIST\nCONFIG GET maxmemory*\nCONFIG GET notify-keyspace-events' },
      watchOut: 'If redis_version is 7.4 or higher, stop here: Valkey can’t read its data. Licences are a question for whoever handles legal matters where you work, especially if you offer Redis to customers as part of a service.',
      verify: { expected: 'redis_version is 6.2.x, MODULE LIST is empty (or you have a plan for each module), and you’ve saved the output of ACL LIST and both CONFIG GET commands somewhere private.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.versions, S.redis8, S.licences, S.migration],
    },
    {
      key: 'backup',
      title: 'Take a backup of Redis',
      diagramFocus: ['old', 'backup'],
      why: 'You won’t change the old server’s data, but a backup protects you from mistakes during the switch. BGSAVE writes a complete copy without stopping Redis.',
      cli: { tool: 'other', code: '# at the redis-cli prompt on the old server\nLASTSAVE\nBGSAVE\nINFO persistence\nLASTSAVE\nCONFIG GET dir\nCONFIG GET dbfilename' },
      watchOut: 'BGSAVE needs spare memory while it runs, so choose a quiet time. Then copy the file off the server; it holds everything Redis does.',
      verify: { expected: 'INFO persistence shows rdb_bgsave_in_progress:0 and rdb_last_bgsave_status:ok, and the second LASTSAVE number is higher than the first.' },
      rollback: 'Nothing to undo.',
      sources: [S.persistence],
    },
    {
      key: 'start',
      title: 'Start Valkey on the new server',
      diagramFocus: ['valkey'],
      why: 'The container image turns protected mode off, so this configuration turns it back on: until you set a password, Valkey refuses connections from other machines. The port is published only on the server’s private address.',
      cli: { tool: 'other', code: "mkdir -p ~/valkey/conf ~/valkey/data && cd ~/valkey\n\ncat > conf/valkey.conf <<'EOF'\nbind * -::*\nport 6379\nprotected-mode yes\ndir /data\nappendonly yes\nEOF\n\ncat > compose.yaml <<'EOF'\nservices:\n  valkey:\n    image: valkey/valkey:{{version}}\n    command: [\"valkey-server\", \"/etc/valkey/valkey.conf\"]\n    restart: unless-stopped\n    ports:\n      - \"{{newHost}}:{{port}}:6379\"\n    volumes:\n      - ./conf:/etc/valkey\n      - ./data:/data\nEOF\n\n# the container runs as user 999, and must be able to rewrite its configuration\nsudo chown -R 999:999 conf data\nsudo chmod 700 conf data\ndocker compose up -d\n\n# use the same password as the old Redis server\nread -rsp 'Redis password: ' P; echo\nprintf 'CONFIG SET primaryauth \"%s\"\\nCONFIG SET requirepass \"%s\"\\nCONFIG REWRITE\\n' \"$P\" \"$P\" | docker compose exec -T valkey valkey-cli\nunset P" },
      watchOut: 'If your password contains \" or \\, set it at the valkey-cli prompt instead. If your old Redis has no password, choose a new one, and set only requirepass. Add any maxmemory settings you saved in step 1 to valkey.conf before you start the container. Allow only your application servers through the firewall; Docker’s published ports bypass ufw.',
      verify: { shell: 'bash', code: 'cd ~/valkey\ndocker compose exec valkey valkey-cli PING\ndocker compose exec valkey valkey-cli --askpass INFO server', expected: 'The first command says NOAUTH, so the password is on. The second shows valkey_version:{{version}}. It also shows redis_version:7.2.4, which is normal: Valkey reports it for older clients.' },
      rollback: 'docker compose down, then delete ~/valkey.',
      sources: [S.download, S.container, S.migration],
    },
    {
      key: 'replicate',
      title: 'Copy the data by replication',
      diagramFocus: ['old', 'valkey'],
      why: 'As a replica, Valkey takes a full copy and then follows every change. Your applications carry on using the old server, and you can practise against live data.',
      cli: { tool: 'other', code: 'cd ~/valkey\ndocker compose exec valkey valkey-cli --askpass\n\n# then, at the prompt:\nREPLICAOF {{oldHost}} {{port}}\nINFO replication\nINFO keyspace' },
      watchOut: 'The first copy makes the old server save its data in the background, so start it at a quiet time. Don’t restart the old server while Valkey is copying from it: if it isn’t set to save its data, it comes back empty and Valkey copies that. If the link stays down, check that the old server listens on its private address and that the password is right.',
      verify: { expected: 'INFO replication shows role:slave and master_link_status:up. INFO keyspace shows the same databases as the old server, with nearly the same number of keys.' },
      rollback: 'Run REPLICAOF NO ONE at the Valkey prompt. The old server isn’t affected.',
      sources: [S.migration, S.replication],
    },
    {
      key: 'users',
      title: 'Create ACL users again and test',
      diagramFocus: ['valkey', 'apps'],
      why: 'Replication copies data, not users, so any ACL users you saved in step 1 are missing. This is also the moment to try your application against the copy, while nothing depends on it.',
      cli: { tool: 'other', code: "# at the valkey-cli prompt, for each user in your saved ACL LIST except default.\n# Paste the user's own line after ACL SETUSER, for example:\nACL SETUSER app on #PASSWORD-HASH-FROM-ACL-LIST ~app:* &* -@all +@read +@write\nCONFIG REWRITE\nACL LIST" },
      watchOut: 'If you don’t use ACL users, just test. A replica is read-only, so your application’s reads should work and its writes should fail with READONLY. To test writes, make a second Valkey from your backup file, not this one, and leave appendonly off for its first start, or it ignores the file.',
      verify: { expected: 'ACL LIST matches the old server, and a test copy of your application reads its data from {{newHost}}.' },
      rollback: 'ACL DELUSER and the user name removes a user you got wrong.',
      sources: [S.acl, S.migration],
    },
    {
      key: 'switch',
      title: 'Switch over',
      diagramFocus: ['valkey', 'apps'],
      why: 'Stopping writes first means nothing can be lost between the two servers. Then you make Valkey independent and point the applications at it.',
      cli: { tool: 'other', code: '# 1. stop the applications, or put them in read-only mode\n\n# 2. at the redis-cli prompt on the old server: note master_repl_offset, twice.\n#    If it only creeps up, that is the replication heartbeat, not your applications.\nINFO replication\nCLIENT LIST\n\n# 3. at the valkey-cli prompt on the new server: slave_repl_offset should match\nINFO replication\nREPLICAOF NO ONE\nCONFIG REWRITE\n\n# 4. change the applications to {{newHost}}:{{port}} and start them' },
      watchOut: 'Look at CLIENT LIST for anything you forgot, such as scheduled jobs and queue workers. One client still writing to the old server means lost data. Stop the old server afterwards, so nothing can use it by mistake.',
      verify: { expected: 'INFO replication on Valkey shows role:master, new keys appear there, and your applications show no errors.' },
      rollback: 'Point the applications back at {{oldHost}}. You lose anything written to Valkey since the switch, so decide quickly. Don’t copy Valkey’s files to the old server: Redis 6.2 can’t read them and won’t start.',
      sources: [S.migration, S.replication],
    },
    {
      key: 'tidy',
      title: 'Check that it survives a restart',
      diagramFocus: ['valkey'],
      why: 'Find out now, not after a power cut, whether the data, password and users come back by themselves.',
      cli: { tool: 'other', code: 'cd ~/valkey\ndocker compose restart valkey\ndocker compose logs --since 5m valkey\ndocker compose exec valkey valkey-cli --askpass INFO keyspace' },
      watchOut: 'Restart at a quiet time, because applications are disconnected for a moment. Then move your monitoring and backups to the new server.',
      verify: { expected: 'The same databases and number of keys as before the restart, and the applications reconnect.' },
      rollback: 'If data is missing, look in the log for errors about /data, and check who owns the data folder. The old server still has everything up to the switch.',
      sources: [S.persistence, S.container],
    },
  ],
  finalChecks: 'Valkey {{version}} on {{newHost}} is the primary, needs a password, can only be reached by your application servers, and keeps its data through a restart. ACL users are back, backups and monitoring point to it, and the old Redis server is stopped.',
  teardown: 'Keep the old server, stopped, until you’re sure. Then wipe its data and the backup copies, and remove it.',
  related: {
    tools: ['docker-compose-builder', 'database-storage-selector', 'secrets-scanner'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['docker-compose-ubuntu', 'mongodb-7-to-8-replica-set-upgrade', 'mysql-80-to-84-upgrade'],
  },
  nextSteps: [
    { label: 'Docker and Compose on Ubuntu', href: '/guides/docker-compose-ubuntu' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Redis 6.2 support end?', answer: 'Redis lists 1 April 2027 for Redis Open Source 6.2. Your Linux distribution may support its own Redis package for longer, so check with it if that’s where yours came from.' },
    { question: 'Can I upgrade Redis 6.2 straight to Redis 8?', answer: 'Not by Redis’s documented route: its upgrade page for Redis 8 lists 7.x as the starting point. Go to 7.2 or 7.4 first, then to 8.' },
    { question: 'Do I need to change my application to use Valkey?', answer: 'Usually only the address. Valkey speaks the same protocol, and existing Redis client libraries should work without code changes. Test Lua scripts and anything that uses modules.' },
    { question: 'Is Redis open source again?', answer: 'Redis 8 and later can be used under the AGPLv3, which is an open-source licence, or under two source-available licences. Redis 7.4 has only the source-available ones. Redis 7.2 and earlier, and Valkey, use the more permissive BSD licence.' },
    { question: 'Can I go back from Valkey to Redis 6.2?', answer: 'Only to the old server as you left it. We tested it: Redis 6.2 stops with an error if you give it a file saved by Valkey 9.1. That’s why this guide leaves the old server untouched.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 3, batch G) under the label-to-source check. Run on 22 Dec 2026 with Redis 6.2.24 and Valkey 9.1.5 built from source on Ubuntu 24.04: the inventory, BGSAVE, the password commands through standard input (including a password with a space), CONFIG REWRITE, replication of two databases with an expiry time, a restart as a replica, the switch, recreating an ACL user from its hash, and Redis 6.2 refusing a Valkey 9.1 RDB file. Not run: the container image (Docker Hub can’t be reached here), so the user ID, /data and protected mode come from its source on GitHub. A quick test loaded a 6.2 file into Redis 8.10 without trouble, but Redis’s page lists only 7.x as a starting point, so we don’t recommend it. Ours, not Valkey’s: using a new server, the Compose file, publishing on the private address, setting passwords through standard input, recreating ACL users, comparing offsets, stopping the old server and the restart check. Re-audit round 11 (22 Dec 2026): 0 errors; the warning about restarting the old server added.',
}
