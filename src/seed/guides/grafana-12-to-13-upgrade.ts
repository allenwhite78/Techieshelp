/**
 * Upgrade guide (C2 proposal round 2, batch E): Grafana 12 to 13 with Docker Compose. Brings the /end-of-support/grafana page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 21 Dec 2026 (grafana.com docs, and grafana/grafana on GitHub at v13.4.0):
 * - Upgrade to v13.0: back up config, plugins and database (stop Grafana before copying SQLite); latest patch, then plugins,
 *   then v13 (React 19); numeric data source ID APIs off, datasourceLegacyIdApi; Image Renderer plugin removed,
 *   renderer_token; unified storage migration at startup; roll back by restoring the database backup; grafana-cli and
 *   grafana-server removed; v13.0.0 withdrawn (Git Sync).
 * - Upgrade to v13.4: annotation table column and index, longer startup.
 * - Grafana CLI: grafana cli plugins ls, plugins update-all. Health API: GET /api/health.
 * - CHANGELOG.md: 12.4.17, 13.3.3 and 13.4.0 (8 Dec 2026) and the CVEs each one lists.
 * The backup, image change and rollback commands were run on 21 Dec 2026 with Docker 29.10.1 and Compose 5.8.1 on stand-in
 * images with the same data path and user ID. Grafana itself wasn't run (Docker Hub isn't reachable here).
 */
import type { GuideSeed } from '.'

const G = 'https://grafana.com/docs/grafana/latest'
const S = {
  v13: { title: 'Upgrade to Grafana v13.0 (Grafana Labs)', url: `${G}/upgrade-guide/upgrade-v13/upgrade-v13.0/` },
  v134: { title: 'Upgrade to Grafana v13.4 (Grafana Labs)', url: `${G}/upgrade-guide/upgrade-v13/upgrade-v13.4/` },
  when: { title: 'Strategies for upgrading your self-managed Grafana instance (Grafana Labs)', url: `${G}/upgrade-guide/when-to-upgrade/` },
  cli: { title: 'Grafana CLI (Grafana Labs)', url: `${G}/administration/cli/` },
  health: { title: 'Other HTTP API: Health API (Grafana Labs)', url: `${G}/developer-resources/api-reference/http-api/api-legacy/other/` },
  docker: { title: 'Run Grafana Docker image (Grafana Labs)', url: `${G}/setup-grafana/installation/docker/` },
  changelog: { title: 'Grafana changelog (GitHub)', url: 'https://github.com/grafana/grafana/blob/main/CHANGELOG.md' },
}

const setImage = (tag: string) => `sed -i -E 's#image: grafana/grafana(-oss)?(:.*)?$#image: grafana/grafana:${tag}#' compose.yaml`

export const grafana12To13Upgrade: GuideSeed = {
  slug: 'grafana-12-to-13-upgrade',
  title: 'Upgrade Grafana 12 to Grafana 13 with Docker Compose',
  summary: 'Move a self-hosted Grafana from version 12 to 13: find what version 13 removes, copy the data while Grafana is stopped, move to the last 12.4 patch and update plugins, then upgrade. Includes a rollback that puts the old data back.',
  outcome: 'By the end Grafana runs a pinned, supported 13.x release with its dashboards, data sources, alerts and plugins working, and you have a copy of the version 12 data to go back to.',
  inShort: 'Check for scripts that call data sources by numeric ID and for the Image Renderer plugin, because version 13 stops both. Stop Grafana and copy /var/lib/grafana. Pin the image to the latest 12.4 patch, update every plugin and check they work. Then pin the image to a 13.x release and start it: Grafana moves folders and dashboards to new storage on first start. To go back, restore the copy as well as the old image, because version 12 can’t read what version 13 saved.',
  keyPoints: [
    { point: 'Go to the latest 12.4 patch first and update plugins there, then move to 13. Version 13 uses React 19, which old plugins may not support.' },
    { point: 'Changing the image back isn’t a rollback. You also need the data copy from before the upgrade.' },
    { point: 'API calls that use a data source’s numeric ID stop working by default; use its UID.' },
    { point: 'The Image Renderer no longer runs as a plugin; run it as a separate service.' },
    { point: 'Pin the image to a version. With no tag, the next pull can move you to a new major version unplanned.' },
  ],
  guideType: 'migrate',
  category: 'monitoring',
  vendors: ['grafana'],
  product: 'Grafana',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Free (the grafana/grafana image is the open-source edition)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Grafana 12.x to 13.x, in Docker Compose with the default SQLite database (December 2026)',
  roles: [{ role: 'A server account that can run docker and edit the Compose file' }, { role: 'Grafana server administrator, to check plugins and data sources' }],
  prerequisites: [
    { item: 'Grafana 12 running from a compose.yaml, with a service called grafana and /var/lib/grafana in a named volume (our Prometheus and Grafana guide sets it up this way).' },
    { item: 'Free disk space for a second copy of the Grafana data.' },
    { item: 'A short window: Grafana, and its alerts, stop during the copy and each restart.' },
  ],
  blastRadius: 'Everyone who uses this Grafana, and any alert rules it evaluates. Prometheus and your other data sources keep running.',
  productionWarning: 'Try it on a copy first if you rely on community plugins or Grafana-managed alerts. If you use MySQL or PostgreSQL instead of SQLite, back up that database with mysqldump or pg_dump as well.',
  sceneSlug: 'guide-grafana-13',
  variables: [
    { key: 'composeDir', label: 'Folder with compose.yaml, inside your home folder', default: 'monitoring', pattern: '^[A-Za-z0-9_.-][A-Za-z0-9/_.-]*$' },
    { key: 'current', label: 'Version you run today', default: '12.4.10', pattern: '^12\\.[0-9]+\\.[0-9]+$', help: 'From step 1. The rollback uses it.' },
    { key: 'patch', label: 'Latest 12.4 patch', default: '12.4.17', pattern: '^12\\.4\\.[0-9]+$' },
    { key: 'target', label: 'Grafana 13 version', default: '13.3.3', pattern: '^13\\.[0-9]+\\.[0-9]+$', help: 'Check the changelog for the newest patch. Not 13.0.0, which was withdrawn.' },
    { key: 'volume', label: 'Grafana data volume', default: 'monitoring_grafana-storage', pattern: '^[A-Za-z0-9_.-]+$', help: 'From docker volume ls' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check what version 13 will break',
      diagramFocus: ['v12'],
      why: 'Version 13 removes or turns off a few things Grafana 12 allowed. Note the version you run now, because the rollback needs it.',
      portal: {
        settings: [
          { setting: 'Data source API calls', value: 'Change scripts that use a numeric ID to use the UID' },
          { setting: 'Image Renderer plugin', value: 'Move to the separate renderer service, with a renderer_token set on both sides' },
          { setting: 'Scripts and entrypoints', value: 'Change grafana-cli to grafana cli, and grafana-server to grafana server' },
          { setting: 'Custom roles', value: 'Check roles with data source or annotation scopes: version 13 enforces them more strictly' },
        ],
      },
      cli: { tool: 'other', code: 'cd ~/{{composeDir}}\ncurl -s http://127.0.0.1:3000/api/health\ndocker compose exec grafana grafana cli plugins ls\ndocker volume ls' },
      watchOut: 'If a script can’t be changed in time, the datasourceLegacyIdApi feature flag turns the old API calls back on for now. Grafana will remove both in a later release.',
      verify: { expected: 'The health check shows "database": "ok" and a version starting with 12. You have a list of plugins and the name of the Grafana volume.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.v13, S.health, S.cli],
    },
    {
      key: 'backup',
      title: 'Stop Grafana and copy its data',
      diagramFocus: ['v12', 'backup'],
      why: '/var/lib/grafana holds the SQLite database (users, dashboards, data sources, alerts) and the plugins. Grafana says to shut it down before copying SQLite, so the file is complete.',
      cli: { tool: 'other', code: 'cd ~/{{composeDir}}\ncp compose.yaml compose-before-13.yaml\ndocker compose stop grafana\ndocker compose cp grafana:/var/lib/grafana ./grafana-backup-12\nchmod 700 grafana-backup-12\ndocker compose start grafana' },
      watchOut: 'The copy contains password hashes and encrypted data source credentials, so keep it off shared drives. If you set GF_SECURITY_SECRET_KEY, keep that value in your password manager: the credentials can’t be decrypted without it.',
      verify: { shell: 'bash', code: 'ls -l ~/{{composeDir}}/grafana-backup-12', expected: 'grafana.db is there and isn’t empty, and the plugins folder is there if you use any.' },
      rollback: 'Nothing to undo. Run docker compose start grafana if it’s still stopped.',
      sources: [S.v13],
    },
    {
      key: 'patch',
      title: 'Move to the latest 12.4 patch and update plugins',
      diagramFocus: ['v12', 'plugins'],
      why: 'Grafana’s order for version 13 is: latest patch of your current version, then update all plugins and check they work, then upgrade. That way a broken plugin shows up before the major change.',
      cli: { tool: 'other', code: `cd ~/{{composeDir}}\n${setImage('{{patch}}')}\ndocker compose config --images\ndocker compose pull grafana\ndocker compose up -d grafana\ndocker compose exec grafana grafana cli plugins update-all\ndocker compose restart grafana` },
      watchOut: 'The sed line covers the grafana/grafana and grafana/grafana-oss images. If you run grafana/grafana-enterprise, edit the tag by hand. The grafana-oss repository isn’t updated from 12.4.0.',
      verify: { shell: 'bash', code: 'curl -s http://127.0.0.1:3000/api/health', expected: 'Version {{patch}} and "database": "ok". Your main dashboards open and every plugin panel draws.' },
      rollback: 'Follow step 6: it puts back version {{current}} and its data.',
      sources: [S.v13, S.cli, S.docker, S.changelog],
    },
    {
      key: 'upgrade',
      title: 'Upgrade to Grafana 13',
      diagramFocus: ['plugins', 'v13'],
      why: 'On its first start, version 13 moves folders and dashboards to a new storage format. It does this once, so the first start takes longer.',
      cli: { tool: 'other', code: `cd ~/{{composeDir}}\n${setImage('{{target}}')}\ndocker compose config --images\ndocker compose pull grafana\ndocker compose up -d grafana\ndocker compose logs -f grafana` },
      watchOut: 'Don’t stop the container while it’s migrating. If the log shows “database is locked” on SQLite, Grafana suggests raising migration_cache_size_kb. Going to 13.4 or later also adds a column and an index to the annotation table, which takes longer if you have many annotations.',
      verify: { shell: 'bash', code: 'curl -s http://127.0.0.1:3000/api/health', expected: 'Version {{target}} and "database": "ok".' },
      rollback: 'Follow step 6: it puts back version {{current}} and the data copy. Changing only the image isn’t enough.',
      sources: [S.v13, S.v134, S.docker, S.changelog],
    },
    {
      key: 'verify',
      title: 'Check dashboards, alerts and plugins',
      diagramFocus: ['v13'],
      why: 'A healthy database doesn’t prove the dashboards moved or the plugins work with React 19. Look at them before you tell people it’s done.',
      cli: { tool: 'other', code: 'cd ~/{{composeDir}}\ndocker compose exec grafana grafana cli plugins update-all\ndocker compose restart grafana\ndocker compose logs --since 10m grafana | grep -i -E "error|migrat"' },
      watchOut: 'Test anything that calls Grafana from outside: provisioning scripts, Terraform and report jobs are where numeric IDs and the old command names turn up.',
      verify: { expected: 'Folders and dashboards are all there, panels show live data, a test alert notification arrives, and the log has no migration errors.' },
      rollback: 'Follow step 6 if dashboards are missing or a plugin you need doesn’t work.',
      sources: [S.v13, S.cli],
    },
    {
      key: 'go-back',
      title: 'Go back to version 12 (only if you need to)',
      diagramFocus: ['backup', 'v12'],
      why: 'Grafana’s way back is to restore the database backup from before the upgrade. An older version started on the upgraded data reads out-of-date copies of your dashboards. Skip this step if version 13 is working.',
      cli: { tool: 'other', code: `cd ~/{{composeDir}}\n# deletes the upgraded data, but only if the backup is there\ntest -s grafana-backup-12/grafana.db \\\n  && ${setImage('{{current}}')} \\\n  && docker compose rm -sf grafana \\\n  && docker volume rm {{volume}} \\\n  && docker compose create grafana \\\n  && docker compose cp -a ./grafana-backup-12/. grafana:/var/lib/grafana \\\n  && docker compose start grafana` },
      watchOut: 'Everything saved in Grafana since the backup is lost. If the command does nothing, the backup is missing or empty, and nothing has been deleted. Don’t just put back compose-before-13.yaml if its image had no version tag, because that could start version 13 again.',
      verify: { shell: 'bash', code: 'curl -s http://127.0.0.1:3000/api/health', expected: 'Version {{current}} and "database": "ok", and your dashboards as they were.' },
      rollback: 'To try version 13 again, start from step 3.',
      sources: [S.v13],
    },
  ],
  finalChecks: 'The health check shows {{target}} with "database": "ok", compose.yaml names that exact version, dashboards and alerts work, and scripts that call Grafana use data source UIDs.',
  teardown: 'Keep grafana-backup-12 until you’re sure you won’t go back, then delete it and compose-before-13.yaml.',
  related: {
    tools: ['alert-rule-builder', 'json-yaml-formatter', 'cron-task-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['prometheus-grafana-docker', 'docker-compose-ubuntu'],
  },
  nextSteps: [
    { label: 'Prometheus and Grafana with Docker Compose', href: '/guides/prometheus-grafana-docker' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'Can I downgrade from Grafana 13 to Grafana 12?', answer: 'Only by restoring the database backup from before the upgrade. Version 13 saves folders and dashboards in new storage, so an older version would show out-of-date copies.' },
    { question: 'Which Grafana 13 version should I install?', answer: 'The newest patch of a supported minor version. On 21 December 2026 the changelog lists fixes for CVE-2026-88965 and CVE-2026-111006 in 13.3.3; the entry for 13.4.0 lists only the first. Avoid 13.0.0, which Grafana withdrew.' },
    { question: 'How long is Grafana 12 supported?', answer: 'Grafana 12.4, the last version 12 release, gets patches until 24 May 2027. Earlier 12.x versions are already out of support.' },
    { question: 'How do I upgrade Grafana installed from a package?', answer: 'Use the same order, but back up /etc/grafana/grafana.ini and /var/lib/grafana, then update the package: apt-get update and apt-get upgrade on Debian and Ubuntu, or yum update grafana on Red Hat systems.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 21 Dec 2026 by build chat 2 (C2 proposal round 2, batch E) under the label-to-source check, roles sourced where Grafana states one. Backup, image change and rollback commands run on 21 Dec 2026 as an ordinary docker-group user with Docker 29.10.1 and Compose 5.8.1, on stand-in images with the same data path and user ID (472); Prometheus kept running and the restored files were writable. Grafana itself wasn’t run. Default target is 13.3.3 because the changelog lists both December CVEs there; move it on when 13.4 has a patch. Ours, not Grafana’s: copying the whole of /var/lib/grafana with docker compose cp, the sed line, the volume steps and backup test in step 6 (Grafana says only to restore the database backup), the restarts after plugin updates, pinning the image, the log filter, the server account role, the secret key warning and the disk space line. Rechecked 22 Dec 2026 (re-audit round 10, whole batch): no errors.',
}
