/**
 * G8 (enterprise apps), guide 2: a SnapLogic Groundplex (self-managed Snaplex) on Linux: sizing and firewall, the
 * installer and configuration file from Admin Manager, the package install, the .slpropz file locked to snapuser,
 * starting the JCC, a systemd service, /tmp, and a second node.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026 (docs.snaplogic.com; each article sits at the end of a ~490k-character page and was read
 * from there):
 * - Groundplex requirements, hardware and OS: 1 node minimum, 2+ recommended; node sizes Medium 2 vCPU/8 GB to
 *   2X-Large 16 vCPU/64 GB; 8 GB RAM and 2 cores minimum; disk 80 GB minimum, 100 GB recommended; Debian- and Red
 *   Hat-based packages; move temp files off /tmp; time sync (NTP).
 * - Groundplex requirements, network: TCP 443 outbound required; 8081 between JCC nodes; 8090 default JCC HTTP port;
 *   8084/8089/8091 for FeedMaster; snaplogic.com and the SLDB S3 hosts; TLS 1.3 to the control plane.
 * - Download Groundplex installation files: Admin Manager (Mission Control, waffle menu), Add Snaplex, Settings, Save;
 *   Downloads tab: Linux/RPM, Linux/DEB, Windows/ZIP, Docker Image, Configuration (.slpropz).
 * - Install a Groundplex on Linux: fontconfig and zip, rpm -i or dpkg -i; the snapuser service account with
 *   /usr/sbin/nologin; .slpropz in /opt/snaplogic/etc owned by snapuser with mode 600; sudo /opt/snaplogic/bin/jcc.sh
 *   start; the node appears in Monitor's infrastructure view; nproc/nofile limits; noexec on /tmp; FeedMaster for
 *   Ultra Tasks.
 * - Start or stop a Groundplex on Linux: /etc/systemd/system/snaplogic.service (mode 664), Description=SnapLogic JVM,
 *   After=network.target, Type=forking, ExecStart/ExecReload/ExecStop jcc.sh start/restart/stop,
 *   WantedBy=default.target; systemctl enable / start.
 * The unit was checked here with systemd-analyze verify; the package install wasn't run (no SnapLogic account).
 */
import type { GuideSeed } from '.'

const D = 'https://docs.snaplogic.com/snaplexes'
const S = {
  hw: { title: 'Groundplex requirements: hardware and OS (SnapLogic)', url: `${D}/groundplex-requirements-hardware-os.html` },
  net: { title: 'Groundplex requirements: network (SnapLogic)', url: `${D}/groundplex-requirements-network.html` },
  download: { title: 'Download Groundplex installation files (SnapLogic)', url: `${D}/groundplex-download-installation-files.html` },
  install: { title: 'Install a Groundplex on Linux (SnapLogic)', url: `${D}/groundplex-install-on-linux.html` },
  service: { title: 'Start or stop a Groundplex on Linux (SnapLogic)', url: `${D}/groundplex-start-stop-on-linux.html` },
}

export const snaplogicGroundplexLinux: GuideSeed = {
  slug: 'snaplogic-groundplex-linux',
  title: 'SnapLogic Groundplex on Linux: install, lock down and run as a service',
  summary: 'Run a self-managed SnapLogic Snaplex (a Groundplex) on your own Linux servers so pipelines can reach systems inside your network. Size the nodes, open only the outbound and node-to-node ports SnapLogic lists, install the package, lock the configuration file to the service account, start the node, make it a systemd service, and add a second node.',
  outcome: 'By the end two Linux nodes run as one Groundplex, start on boot under the snapuser service account, reach the SnapLogic control plane over outbound HTTPS only, and show up in SnapLogic’s Monitor.',
  inShort: 'Size each node at 2 or more cores, 8 GB or more and 100 GB disk, with outbound TCP 443 and 8081/8090 between nodes. In Admin Manager, add a Snaplex and download the Linux package and the .slpropz configuration file. Install fontconfig and zip, then the package. Put the .slpropz in /opt/snaplogic/etc owned by snapuser with mode 600, start the node with jcc.sh, check it in Monitor, and create the snaplogic systemd service. Repeat on a second server.',
  keyPoints: [
    { point: 'Only outbound TCP 443 is required to the control plane; nodes also talk to each other on 8081 and 8090.' },
    { point: 'SnapLogic recommends at least two nodes, sized alike, for high availability.' },
    { point: 'The .slpropz configuration file belongs to snapuser with mode 600.' },
    { point: 'The installer creates a snapuser service account; give it the nologin shell.' },
    { point: 'Move temp files off /tmp and keep /tmp executable, or some Snaps fail.' },
  ],
  guideType: 'deploy',
  category: 'enterprise-apps',
  vendors: ['snaplogic'],
  product: 'SnapLogic Groundplex',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Needs a SnapLogic subscription; the servers are yours to pay for',
  freeToTry: false,
  worksWith: 'Ubuntu Server 24.04 or Red Hat Enterprise Linux 9, SnapLogic Groundplex (December 2026)',
  licences: 'A SnapLogic subscription that includes self-managed Snaplexes.',
  roles: [{ role: 'SnapLogic Environment admin' }, { role: 'sudo on the Linux servers' }],
  prerequisites: [
    { item: 'Two Linux servers ({{node1}}, {{node2}}) in the same network, each with 2+ cores, 8+ GB memory and 100 GB disk, with time sync running.' },
    { item: 'Outbound TCP 443 from both to snaplogic.com, and TCP 8081 and 8090 open between them.' },
    { item: 'A SnapLogic project to associate the Groundplex with.' },
  ],
  blastRadius: 'Two new servers and a new Snaplex. Pipelines only run there once you point them at it.',
  productionWarning: 'Keep both nodes on the same size and version. A single node is a single point of failure for every pipeline that runs on it.',
  sceneSlug: 'guide-snaplogic-groundplex',
  variables: [
    { key: 'node1', label: 'First node', default: 'slgp01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'node2', label: 'Second node', default: 'slgp02.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'snaplex', label: 'Snaplex name', default: 'contoso-groundplex-prod', pattern: '^[A-Za-z0-9 ._-]{1,64}$' },
    { key: 'pkg', label: 'Downloaded package file', default: 'snaplogic-snaplex.deb', pattern: '^[A-Za-z0-9._-]+\\.(deb|rpm)$' },
  ],
  steps: [
    {
      key: 'size',
      title: 'Size the nodes and open the ports',
      diagramFocus: ['node1', 'node2', 'cp'],
      why: 'Pipelines run in memory on the nodes, so size matters, and a Groundplex works only if it can reach the control plane. SnapLogic needs outbound TCP 443, plus 8081 (HTTPS) and 8090 (HTTP) between JCC nodes; no inbound access from the internet.',
      portal: {
        settings: [
          { setting: 'Nodes', value: '2, sized alike (Medium is 2 vCPU and 8 GB; Large 4 vCPU and 16 GB)' },
          { setting: 'Disk', value: '100 GB (80 GB minimum)' },
          { setting: 'Outbound', value: 'TCP 443 to snaplogic.com and SnapLogic’s SLDB S3 hosts' },
          { setting: 'Between nodes', value: 'TCP 8081 and 8090' },
        ],
      },
      watchOut: 'Ultra Tasks need FeedMaster nodes too, with their own ports (8084, 8089, 8091). Plan them separately if you use Ultra.',
      verify: { shell: 'bash', code: 'curl -sS -o /dev/null -w "%{http_code}\\n" https://snaplogic.com', expected: 'An HTTP status code (not a timeout), showing outbound 443 is open.' },
      rollback: 'Nothing to undo.',
      sources: [S.hw, S.net],
    },
    {
      key: 'download',
      title: 'Create the Snaplex and download the files',
      diagramFocus: ['cp'],
      why: 'The Snaplex is created in the control plane first. Its Downloads tab gives you the installer for your Linux family and the configuration file that ties the node to it.',
      portal: {
        breadcrumb: [{ item: 'Admin Manager' }, { item: 'Add Snaplex' }],
        settings: [
          { setting: 'Settings tab', value: 'Name {{snaplex}}, then Save' },
          { setting: 'Downloads tab', value: 'Linux/DEB (Ubuntu) or Linux/RPM (Red Hat), and Configuration (.slpropz)' },
        ],
      },
      verify: { expected: '{{snaplex}} exists in Admin Manager and both files are downloaded.' },
      rollback: 'Nothing has changed on the servers yet.',
      sources: [S.download],
    },
    {
      key: 'install',
      title: 'Install the package',
      diagramFocus: ['node1'],
      why: 'The package needs fontconfig and zip, and creates the snapuser service account the node runs as. That account has no reason to log in, so give it the nologin shell.',
      cli: { tool: 'other', code: '# Ubuntu or Debian\nsudo apt-get install fontconfig zip\nsudo dpkg -i {{pkg}}\n# Red Hat: sudo yum install fontconfig zip && sudo rpm -i snaplogic-snaplex.rpm\nsudo usermod -s /usr/sbin/nologin snapuser' },
      verify: { shell: 'bash', code: 'getent passwd snapuser\nls /opt/snaplogic/bin/jcc.sh', expected: 'snapuser with /usr/sbin/nologin as its shell, and jcc.sh in place.' },
      rollback: 'Remove the package with your package manager.',
      sources: [S.install],
    },
    {
      key: 'config',
      title: 'Lock the configuration file to snapuser',
      diagramFocus: ['node1'],
      why: 'The .slpropz file holds the settings that join the node to your Snaplex. SnapLogic says to keep it in /opt/snaplogic/etc, owned by snapuser, readable only by that account.',
      cli: { tool: 'other', code: 'sudo cp ~/Downloads/*.slpropz /opt/snaplogic/etc/\nsudo chown snapuser /opt/snaplogic/etc/*.slpropz\nsudo chmod 600 /opt/snaplogic/etc/*.slpropz' },
      watchOut: 'Don’t leave a copy in a home folder, email or a repository. Delete the download once it’s in place.',
      verify: { shell: 'bash', code: 'sudo ls -l /opt/snaplogic/etc/*.slpropz', expected: '-rw------- with owner snapuser.' },
      rollback: 'Download a fresh configuration file from the Downloads tab.',
      sources: [S.install],
    },
    {
      key: 'start',
      title: 'Start the node and check it in Monitor',
      diagramFocus: ['node1', 'cp'],
      why: 'Starting the JCC connects the node to the control plane. Monitor’s infrastructure view is where SnapLogic shows it has joined the Snaplex.',
      cli: { tool: 'other', code: 'sudo /opt/snaplogic/bin/jcc.sh start' },
      watchOut: 'If the log shows “unable to create new native thread”, raise snapuser’s nproc and nofile limits in /etc/security/limits.conf and restart the node.',
      verify: { expected: 'The node appears in the Snaplex’s node list in Monitor’s infrastructure view.' },
      rollback: 'sudo /opt/snaplogic/bin/jcc.sh stop',
      sources: [S.install],
    },
    {
      key: 'service',
      title: 'Run it as a systemd service',
      diagramFocus: ['node1'],
      why: 'A service starts the node again after a reboot. SnapLogic gives the unit file; it calls jcc.sh to start, restart and stop.',
      cli: { tool: 'other', code: 'sudo tee /etc/systemd/system/snaplogic.service >/dev/null <<\'EOF\'\n[Unit]\nDescription=SnapLogic JVM\nAfter=network.target\n\n[Service]\nType=forking\nExecStart=/opt/snaplogic/bin/jcc.sh start\nExecReload=/opt/snaplogic/bin/jcc.sh restart\nExecStop=/opt/snaplogic/bin/jcc.sh stop\n\n[Install]\nWantedBy=default.target\nEOF\nsudo chmod 664 /etc/systemd/system/snaplogic.service\nsudo systemctl enable snaplogic.service\nsudo systemctl start snaplogic.service' },
      watchOut: 'Stop the node you started by hand in step 5 first (jcc.sh stop), so systemd starts and tracks it.',
      verify: { shell: 'bash', code: 'systemctl is-enabled snaplogic.service\nsystemctl is-active snaplogic.service', expected: 'enabled, then active.' },
      rollback: 'sudo systemctl disable --now snaplogic.service, then delete the unit file.',
      sources: [S.service],
    },
    {
      key: 'second',
      title: 'Fix /tmp and add the second node',
      diagramFocus: ['node2'],
      why: 'Some Snaps need to run files from the temp folder, so the mount can’t be noexec, and a busy /tmp can run out of space. With one node working, repeat steps 3 to 6 on {{node2}} so the Snaplex has no single point of failure.',
      portal: {
        settings: [
          { setting: '/tmp', value: 'Not mounted noexec; temp files on a larger partition if /tmp is small' },
          { setting: '{{node2}}', value: 'Same size, same package version, same .slpropz' },
        ],
      },
      verify: { expected: 'Monitor shows two nodes in {{snaplex}}, and a test pipeline runs on the Snaplex.' },
      rollback: 'Stop and disable the service on {{node2}}.',
      sources: [S.hw, S.install],
    },
  ],
  finalChecks: 'Two nodes in {{snaplex}}, both running under snapuser as an enabled systemd service, the .slpropz at mode 600, only outbound 443 to SnapLogic and 8081/8090 between nodes, and /tmp not noexec.',
  teardown: 'On each node: sudo systemctl disable --now snaplogic.service, remove the package, and delete /opt/snaplogic.',
  related: {
    tools: ['port-lookup', 'integration-retry-builder'],
    walkthroughs: ['ipaas-integration-flow', 'integration-styles-evolution'],
    articles: ['data-integration-patterns'],
    cheatSheets: [],
    guides: ['power-bi-on-premises-data-gateway', 'ubuntu-server-hardening', 'docker-compose-ubuntu'],
  },
  nextSteps: [
    { label: 'How an iPaaS integration flow works', href: '/walkthroughs/ipaas-integration-flow' },
    { label: 'Data integration patterns', href: '/articles/data-integration-patterns' },
  ],
  faqs: [
    { question: 'Which ports does a SnapLogic Groundplex need?', answer: 'Outbound TCP 443 to the control plane is required. Nodes in the same Snaplex also talk on 8081 (HTTPS) and 8090 (HTTP); FeedMaster nodes add 8084, 8089 and 8091.' },
    { question: 'How big should a Groundplex node be?', answer: 'At least 2 cores and 8 GB of memory, with 80 GB of disk (100 GB recommended). SnapLogic recommends two or more nodes of the same size.' },
    { question: 'Where does the configuration file go?', answer: 'In /opt/snaplogic/etc, with the .slpropz extension, owned by snapuser with permissions 600.' },
    { question: 'How do I start the Groundplex on boot?', answer: 'Create SnapLogic’s snaplogic.service systemd unit, which runs jcc.sh, then enable and start it with systemctl.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G8) under the label-to-source check. SnapLogic’s articles sit at the end of very long pages (navigation first) and were read from there. SnapLogic’s systemd section uses /etc/snaplogic/bin/jcc.sh while its install and init.d sections use /opt/snaplogic/bin/jcc.sh; the guide uses /opt, where the package installs jcc.sh. The unit file passes systemd-analyze verify here; the package install wasn’t run (no SnapLogic account). The pages read don’t cover removing a Snaplex from Admin Manager, so the guide doesn’t name that path. The curl reachability check, the stop-before-systemd note and deleting the downloaded .slpropz are ours. Nothing here comes from any employer’s set-up.',
}
