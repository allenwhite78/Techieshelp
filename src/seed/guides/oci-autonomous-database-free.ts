/**
 * G3 (OCI), guide 5: an Always Free Autonomous AI Database locked to your IP with mTLS, an instance wallet, an
 * application user instead of ADMIN, a Python connection, and the inactivity rules.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026:
 * - Always Free Resources: two Always Free Autonomous AI Databases, 1 OCPU, 20 GB, workload types.
 * - Always Free Autonomous AI Database: home region only; max 2; 20 GB; 30 sessions; stopped after 7 days inactive;
 *   stopped and inactive 90 days cumulative may be reclaimed; no manual backups; banner alerts and email notifications.
 * - Provision an Autonomous AI Database Instance: Oracle AI Database > Autonomous AI Database > Create Autonomous AI
 *   Database; Display name; Database name (letters and numbers, up to 30); Choose a workload type (Transaction
 *   Processing ...); Always Free; Choose database version; Create administrator credentials (Password, Confirm
 *   password); Choose network access; Add contact.
 * - Configuring Network Access with ACLs: Secure access from allowed IPs and VCNs only; IP notation type; Values;
 *   Add my IP address; Require mutual TLS (mTLS) authentication (only mTLS connections allowed).
 * - Download Database Connection Information: Database connection > Wallet type Instance wallet > Download wallet >
 *   Password / Confirm password > Download; password rules; protect the file; permissions 600; rotation and expiry.
 * - Create Users with Database Actions: Database Users > Create User; user name, password; Web Access; Quota on
 *   tablespace DATA; Granted Roles (e.g. CONNECT); Create User.
 * - Connect Python Applications with a Wallet (mTLS): oracledb.connect(config_dir, user, password, dsn,
 *   wallet_location, wallet_password); dsn from tnsnames.ora.
 * - python-oracledb installation: python -m pip install oracledb --upgrade --user; Python 3.10–3.15.
 * - Common Policies: ADB-Admins manage autonomous-database and autonomous-backup.
 * Not run here (no OCI tenancy).
 */
import type { GuideSeed } from '.'

const D = 'https://docs.oracle.com/en-us/iaas'
const S = {
  free: { title: 'Always Free Resources', url: `${D}/Content/FreeTier/freetier_topic-Always_Free_Resources.htm` },
  adbFree: { title: 'Always Free Autonomous AI Database', url: `${D}/autonomous-database-serverless/doc/autonomous-always-free.html` },
  provision: { title: 'Provision an Autonomous AI Database Instance', url: `${D}/autonomous-database-serverless/doc/autonomous-provision.html` },
  acl: { title: 'Configuring Network Access with Access Control Rules (ACLs)', url: `${D}/autonomous-database-serverless/doc/access-control-rules-autonomous.html` },
  wallet: { title: 'Download Database Connection Information', url: `${D}/autonomous-database-serverless/doc/connect-download-wallet.html` },
  users: { title: 'Create and Manage Users on Autonomous AI Database', url: 'https://docs.oracle.com/en/cloud/paas/autonomous-database/serverless/adbsb/manage-users-create.html' },
  python: { title: 'Connect Python Applications with a Wallet (mTLS)', url: `${D}/autonomous-database-serverless/doc/connecting-python-mtls.html` },
  pyInstall: { title: 'Installing python-oracledb', url: 'https://python-oracledb.readthedocs.io/en/latest/user_guide/installation.html' },
  common: { title: 'Common Policies', url: `${D}/Content/Identity/Concepts/commonpolicies.htm` },
}

export const ociAutonomousDatabaseFree: GuideSeed = {
  slug: 'oci-autonomous-database-free',
  title: 'OCI Always Free Autonomous AI Database: locked down and connected from Python',
  summary: 'Create one of the two Always Free Autonomous AI Databases on Oracle Cloud Infrastructure, reachable only from your IP address and only with mutual TLS, then download an instance wallet, create an application user so ADMIN stays unused, connect from Python, and know the inactivity rules that stop and reclaim free databases.',
  outcome: 'By the end you have an Always Free Autonomous AI Database in your home region that accepts connections only from your address with the wallet, an application user with a quota, and a working Python connection.',
  inShort: 'In Autonomous AI Database, create a Transaction Processing database with Always Free selected. Choose Secure access from allowed IPs and VCNs only, add your IP, and tick Require mutual TLS (mTLS) authentication. Download an Instance wallet with its own password and keep it at mode 600. In Database Actions, create an application user with a DATA quota and CONNECT, then connect with python-oracledb using the wallet. Use it at least weekly, or it stops after 7 days.',
  keyPoints: [
    { point: 'Every tenancy gets two Always Free Autonomous AI Databases, in the home region only, each with 20 GB of storage.' },
    { point: 'An Always Free database inactive for 7 days is stopped; one stopped and inactive for 90 days in total may be reclaimed and deleted.' },
    { point: 'Always Free databases don’t support manual or long-term backups, so export anything you need.' },
    { point: 'Allowed IPs plus Require mutual TLS means only listed addresses with the wallet can connect.' },
    { point: 'The wallet, with a user and password, gives access to your data: protect it like a password.' },
  ],
  guideType: 'deploy',
  category: 'oci',
  vendors: ['oracle'],
  product: 'Oracle Autonomous AI Database',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Free as an Always Free database (up to two per tenancy)',
  freeToTry: true,
  worksWith: 'Autonomous AI Database Serverless (Always Free), python-oracledb with Python 3.10 or later (December 2026)',
  licences: 'None beyond an OCI account.',
  roles: [{ role: 'A group allowed to manage autonomous-database (and autonomous-backup) in the compartment' }],
  prerequisites: [
    { item: 'An OCI account with the Console switched to your home region, and a compartment ({{compartment}}).' },
    { item: 'Your public IP address ({{myIp}}).' },
    { item: 'A password manager for the ADMIN password, the wallet password and the application user’s password; you’ll type each one at a prompt or into a form.' },
    { item: 'Python 3.10 or later on your machine.' },
  ],
  blastRadius: 'One new database in one compartment. Nothing existing changes.',
  productionWarning: 'Always Free databases can be stopped and reclaimed when inactive, and can’t take manual backups. Don’t keep data in one you can’t recreate.',
  sceneSlug: 'guide-oci-adb',
  variables: [
    { key: 'compartment', label: 'Compartment name', default: 'contoso-dev', pattern: '^[A-Za-z0-9._:-]{1,100}$' },
    { key: 'dbName', label: 'Database name (letters and numbers)', default: 'contosoapp', pattern: '^[A-Za-z][A-Za-z0-9]{0,29}$' },
    { key: 'appUser', label: 'Application user', default: 'CONTOSO_APP', pattern: '^[A-Za-z][A-Za-z0-9_]{0,29}$' },
    { key: 'myIp', label: 'Your public IP address', default: '203.0.113.10', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'walletDir', label: 'Wallet folder', default: '/home/you/oci/contosoapp-wallet', pattern: '^[^\\s]+$' },
    { key: 'email', label: 'Contact email', default: 'dba@contoso.example', pattern: '^[^\\s@]+@[^\\s@]+$' },
  ],
  steps: [
    {
      key: 'limits',
      title: 'Know the Always Free limits and rules',
      diagramFocus: ['db'],
      why: 'The free databases come with limits that shape how you use them: home region only, 20 GB, 30 sessions, no manual backups, and automatic stop and reclaim when idle.',
      portal: {
        settings: [
          { setting: 'Per tenancy', value: '2 Always Free databases, home region only' },
          { setting: 'Per database', value: '20 GB storage, 30 simultaneous sessions' },
          { setting: 'Inactivity', value: 'Stopped after 7 days; may be reclaimed after 90 days stopped and inactive' },
        ],
      },
      verify: { expected: 'You know your home region and have a free database slot left.' },
      rollback: 'Nothing to undo.',
      sources: [S.adbFree, S.free],
    },
    {
      key: 'create',
      title: 'Create the database with IP-restricted, mTLS-only access',
      diagramFocus: ['db', 'acl'],
      why: 'Secure access from allowed IPs and VCNs only gives the database a public endpoint that accepts only listed addresses. Ticking Require mutual TLS (mTLS) authentication means every connection also needs the wallet.',
      portal: {
        breadcrumb: [{ item: 'Oracle AI Database' }, { item: 'Autonomous AI Database' }, { item: 'Create Autonomous AI Database' }],
        settings: [
          { setting: 'Display name / Database name', value: '{{dbName}}' },
          { setting: 'Choose a workload type', value: 'Transaction Processing' },
          { setting: 'Always Free', value: 'Selected' },
          { setting: 'Create administrator credentials', value: 'Password and Confirm password from your password manager' },
          { setting: 'Choose network access', value: 'Secure access from allowed IPs and VCNs only' },
          { setting: 'IP notation type / Values', value: '{{myIp}} (or Add my IP address)' },
          { setting: 'Require mutual TLS (mTLS) authentication', value: 'Ticked' },
          { setting: 'Add contact', value: '{{email}}' },
        ],
      },
      watchOut: 'Always Free only appears in the home region. The database name can only contain letters and numbers, up to 30 characters.',
      verify: { expected: 'The database leaves the Provisioning state and its details page shows the access control list and mTLS setting.' },
      rollback: 'Terminate the database from its details page.',
      sources: [S.provision, S.acl, S.adbFree],
    },
    {
      key: 'wallet',
      title: 'Download an instance wallet and protect it',
      diagramFocus: ['wallet'],
      why: 'Oracle recommends an instance wallet (one database) for applications, not a regional wallet (every database in the region). The wallet, with a user and password, gives access to the data.',
      portal: {
        breadcrumb: [{ item: '{{dbName}}' }, { item: 'Database connection' }],
        settings: [
          { setting: 'Wallet type', value: 'Instance wallet' },
          { setting: 'Download wallet', value: 'Password and Confirm password (8+ characters, a letter, a number and a special character)' },
        ],
      },
      cli: { tool: 'other', code: 'mkdir -p {{walletDir}} && cd {{walletDir}}\nunzip ~/Downloads/Wallet_{{dbName}}.zip\nchmod 600 {{walletDir}}/*' },
      watchOut: 'Never email the wallet and its password together. If a wallet leaks, rotate it; and download a new one before it expires.',
      verify: { shell: 'bash', code: 'ls -l {{walletDir}}', expected: 'tnsnames.ora, sqlnet.ora and the wallet files, each readable only by you.' },
      rollback: 'Delete the folder and rotate the wallet from the Database connection page.',
      sources: [S.wallet],
    },
    {
      key: 'user',
      title: 'Create an application user instead of using ADMIN',
      diagramFocus: ['db'],
      why: 'ADMIN can do everything. An application user with only CONNECT and a quota on DATA limits what a leaked application password can do.',
      portal: {
        breadcrumb: [{ item: '{{dbName}}' }, { item: 'Database Actions' }, { item: 'Database Users' }, { item: 'Create User' }],
        settings: [
          { setting: 'User name', value: '{{appUser}}' },
          { setting: 'Password', value: 'From your password manager' },
          { setting: 'Quota on tablespace DATA', value: 'A limit that fits the app, for example 1 GB' },
          { setting: 'Web Access', value: 'Off unless the app needs REST' },
          { setting: 'Granted Roles', value: 'CONNECT' },
        ],
      },
      watchOut: 'Turning on Web Access also grants CONNECT and RESOURCE. Add only the roles the app needs.',
      verify: { expected: '{{appUser}} appears under Database Users.' },
      rollback: 'Delete the user in Database Users.',
      sources: [S.users],
    },
    {
      key: 'python',
      title: 'Connect from Python with the wallet',
      diagramFocus: ['you', 'db'],
      why: 'python-oracledb’s Thin mode connects with the wallet files directly, with no Oracle client to install. The dsn is a network alias from the wallet’s tnsnames.ora.',
      cli: { tool: 'other', code: 'python -m pip install oracledb --upgrade --user\npython - <<\'EOF\'\nimport getpass, oracledb\nconn = oracledb.connect(\n    config_dir="{{walletDir}}",\n    user="{{appUser}}",\n    password=getpass.getpass("Database password: "),\n    dsn="{{dbName}}_low",\n    wallet_location="{{walletDir}}",\n    wallet_password=getpass.getpass("Wallet password: "))\nprint(conn.version)\nEOF' },
      watchOut: 'Pick the dsn from the aliases in tnsnames.ora. From an address not in the access list, the connection is refused.',
      verify: { expected: 'The database version is printed.' },
      rollback: 'Nothing to undo.',
      sources: [S.python, S.pyInstall],
    },
  ],
  finalChecks: 'The database is Always Free in the home region, allows only {{myIp}} with mTLS, the instance wallet is at mode 600, the app connects as {{appUser}} and not ADMIN, and you’ll use it at least weekly or accept that it stops.',
  teardown: 'Delete the wallet folder, then terminate the database from its details page. Always Free databases can’t take manual backups, so export any data first.',
  related: {
    tools: ['sql-formatter', 'password-policy-checker'],
    walkthroughs: ['oci-autonomous-database', 'oci-tenancy-compartments'],
    articles: ['password-passphrase-api-key-strength-entropy', 'finding-secrets-in-code-and-logs'],
    cheatSheets: [],
    guides: ['oci-vault-secrets', 'oci-always-free-vm', 'postgresql-ubuntu-automated-backups'],
  },
  nextSteps: [
    { label: 'How Autonomous Database works', href: '/walkthroughs/oci-autonomous-database' },
    { label: 'Store the passwords in OCI Vault', href: '/guides/oci-vault-secrets' },
  ],
  faqs: [
    { question: 'How many Always Free Autonomous AI Databases can I have?', answer: 'Two per tenancy, in the home region, each with 20 GB of storage.' },
    { question: 'Why did my free database stop?', answer: 'Always Free databases are stopped automatically after 7 days of inactivity. Start it again from the Console; if it stays stopped and inactive for 90 days in total, it may be reclaimed and deleted.' },
    { question: 'Should I use an instance wallet or a regional wallet?', answer: 'Oracle recommends an instance wallet for applications; regional wallets cover every database in the region and are for administration.' },
    { question: 'Can I back up an Always Free database?', answer: 'Not with manual or long-term backups; export the data you need instead.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, OCI) under the label-to-source check. Not run (no OCI tenancy). Oracle’s Always Free resources page says 1 OCPU while the Always Free Autonomous AI Database page doesn’t give a CPU count, so the guide doesn’t state one. The Users page is on the docs.oracle.com/en/cloud host (the en-us/iaas copy wasn’t fetched). The `_low` dsn is an example; Oracle’s Python page uses db2024_low. The unzip and chmod lines are ours, following Oracle’s 600-permissions advice. Re-audit round 7 (14 Dec 2026): the Always Free resources page says 20 simultaneous sessions, the Always Free Autonomous AI Database page says 30; the guide follows the database page.',
}
