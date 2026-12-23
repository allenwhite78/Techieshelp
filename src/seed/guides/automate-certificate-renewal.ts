/**
 * 2027 guide YG1 (content plan section 7): automate public TLS certificate renewal before the 100-day limit (15 March 2027).
 * Sources checked 12 Dec 2026:
 * - Certbot documentation 5.11.0 (User Guide, Installation):
 *   - the snap is the recommended Linux install, with renewal preconfigured;
 *   - `certbot --nginx`; `certbot renew --dry-run` (uses the staging server); look for the renewal job in cron or `systemctl list-timers`;
 *   - `--deploy-hook`, and /etc/letsencrypt/renewal-hooks/deploy; `certbot certificates`;
 *   - files in /etc/letsencrypt/live/<name>/; renews when under a third of the lifetime is left (from 4.0.0);
 *   - `--preferred-profile` and `--required-profile`.
 * - `certbot --help all` (5.11.0, run here): -d, --nginx, --dry-run, --cert-name, --deploy-hook, --preferred-profile, and rollback
 *   (`--checkpoints N`, "Revert configuration N number of checkpoints").
 * - win-acme 2.2.9.1 manual (Getting started, Automatic renewal, Renewal management):
 *   - run wacs.exe as administrator and choose N for an IIS site; it creates or updates the IIS bindings;
 *   - a scheduled task runs daily at 9:00 as SYSTEM; the renewal period defaults to 55 days (settings.json);
 *   - test with --renew --force --verbose; logs go to Event Viewer and %programdata%\win-acme\<server>\Log;
 *   - email needs a mail server in settings.json; cancelling leaves the certificate and bindings in place.
 * - win-acme 2.4.1 release notes and source (checked 23 Dec 2026): new installs default to ZeroSSL; --baseuri picks another
 *   authority; renewals are kept per authority, and its own scheduled task passes --baseuri.
 * - Microsoft Learn, Key Vault certificate autorotation tutorial (8 Jul 2026): Issuance Policy → Lifetime Action Type → Automatically
 *   renew at a given time (default 80% of lifetime); autorotation only with partnered CAs (DigiCert, GlobalSign).
 *   Renewal overview (10 Apr 2026): certificate contacts are emailed before and after auto-renewal.
 * - `az keyvault certificate` (Azure CLI 2.94.1, run here): contact add (--vault-name, --email), show (--query), list-versions, and
 *   get-default-policy (lifetimeActions with action.actionType AutoRenew and trigger.daysBeforeExpiry).
 * - OpenSSL 3.0 (`openssl x509 -help`, `openssl s_client -help`, run here): -connect, -servername, -noout, -enddate, -checkend.
 */
import type { GuideSeed } from '.'

const CERTBOT = 'https://eff-certbot.readthedocs.io/en/stable'
const WACS = 'https://www.win-acme.com/manual'
const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  certbotUsing: { title: 'Certbot User Guide', url: `${CERTBOT}/using.html` },
  certbotInstall: { title: 'Certbot: Get Certbot', url: `${CERTBOT}/install.html` },
  wacsStart: { title: 'win-acme: Getting started', url: `${WACS}/getting-started` },
  wacsRenew: { title: 'win-acme: Automatic renewal', url: `${WACS}/automatic-renewal` },
  wacsManage: { title: 'win-acme: Renewal management', url: `${WACS}/renewal-management` },
  wacsRelease: { title: 'win-acme releases (2.4.1)', url: 'https://github.com/win-acme/win-acme/releases' },
  kvRotate: { title: 'Tutorial: Configure certificate autorotation in Key Vault', url: `${LEARN}/azure/key-vault/certificates/tutorial-rotate-certificates` },
  kvRenew: { title: 'Renew your Azure Key Vault certificates', url: `${LEARN}/azure/key-vault/certificates/overview-renew-certificate` },
  azCert: { title: 'az keyvault certificate', url: `${LEARN}/cli/azure/keyvault/certificate` },
  ballot: { title: 'CA/Browser Forum Ballot SC081v3', url: 'https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/' },
  openssl: { title: 'OpenSSL s_client', url: 'https://docs.openssl.org/3.0/man1/openssl-s_client/' },
}

const EXPIRY = 'echo | openssl s_client -connect {{domain}}:443 -servername {{domain}} 2>/dev/null | openssl x509 -noout -enddate'

export const automateCertificateRenewal: GuideSeed = {
  slug: 'automate-certificate-renewal',
  title: 'Automate TLS certificate renewal before the 2027 100-day limit',
  summary: 'From 15 March 2027 public TLS certificates last at most 100 days, and 47 from 2029, so renewing by hand stops being workable. Find every certificate, then automate renewal with Certbot on Linux, win-acme on Windows and IIS, and Key Vault lifetime actions in Azure, prove each one renews, and alert when one doesn’t.',
  outcome: 'By the end every public certificate you run renews on its own: Certbot and win-acme renew ahead of expiry and you’ve watched a test renewal succeed, Key Vault renews before the deadline, and an independent check warns you if any certificate gets close to expiring.',
  inShort: 'Public TLS certificates issued from 15 March 2027 can last at most 100 days, falling to 47 days from 15 March 2029. Find every certificate first, then automate: on Linux, certbot --nginx issues and installs one, and certbot renew --dry-run proves renewal works. On Windows and IIS, win-acme’s scheduled task renews daily, tested with wacs.exe --renew --force. In Azure Key Vault, set the Lifetime Action to Automatically renew for DigiCert or GlobalSign certificates. Then add an independent expiry check that alerts you.',
  keyPoints: [
    { point: 'From 15 March 2027 public certificates last at most 100 days; from 15 March 2029, 47 days.' },
    { point: 'Find every certificate first: the one nobody knows about is the one that expires.' },
    { point: 'Certbot (Linux) and win-acme (Windows/IIS) renew automatically once set up.' },
    { point: 'Key Vault auto-renews only with its partnered CAs, DigiCert and GlobalSign.' },
    { point: 'Test each renewal and keep an independent expiry alert: automation fails silently.' },
  ],
  guideType: 'operate',
  category: 'linux-devops',
  vendors: ['lets-encrypt', 'azure'],
  product: 'Certbot, win-acme, Azure Key Vault',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free with Let’s Encrypt; Key Vault certificates from DigiCert or GlobalSign are billed by the CA',
  costGbp: null,
  freeToTry: true,
  worksWith: 'Certbot 5.11 with nginx on Linux, win-acme 2.2.9 and 2.4.1 with IIS on Windows Server, Azure Key Vault (December 2026)',
  licences: 'None for Certbot or win-acme. Key Vault auto-renewal needs a DigiCert or GlobalSign account linked to the vault as an issuer.',
  roles: [{ role: 'sudo on the Linux web server' }, { role: 'Local administrator on the IIS server' }, { role: 'Key Vault Certificates Officer (or equivalent) on the vault' }],
  prerequisites: [
    { item: 'Public DNS for {{domain}} pointing at the server, and port 80 reachable from the internet for HTTP validation.' },
    { item: 'nginx already serving {{domain}} on Linux, or an IIS site bound to {{domain}} on Windows.' },
    { item: 'For Key Vault: a certificate issued through a DigiCert or GlobalSign issuer configured in {{vault}}.' },
  ],
  blastRadius: 'The HTTPS configuration of the sites you set up. Certbot’s nginx plugin and win-acme edit the web server’s TLS settings and bindings; a mistake can break HTTPS for that site until it’s rolled back.',
  productionWarning: 'Try each method on a test site first. Certbot’s --dry-run uses Let’s Encrypt’s staging server, so it can’t hit the production rate limits.',
  sceneSlug: 'guide-cert-renewal',
  variables: [
    { key: 'domain', label: 'Site name', default: 'www.contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'vault', label: 'Key Vault name', default: 'kv-contoso-certs', pattern: '^[A-Za-z0-9-]{3,24}$' },
    { key: 'certName', label: 'Key Vault certificate name', default: 'www-contoso-example', pattern: '^[A-Za-z0-9-]{1,127}$' },
    { key: 'alertEmail', label: 'Alert email address', default: 'certificates@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'inventory',
      title: 'Find every public certificate and when it expires',
      diagramFocus: ['linux', 'iis', 'keyvault'],
      why: 'Shorter lifetimes mean more renewals, and the certificate that causes the outage is usually one nobody listed: an appliance, a load balancer, a forgotten subdomain.',
      cli: { tool: 'other', code: EXPIRY },
      watchOut: 'Check certificate transparency logs for your domains too: they list every public certificate issued, including ones on systems you didn’t know about.',
      verify: { shell: 'bash', code: EXPIRY, expected: 'notAfter=… for each site. List every certificate with its host, issuer, expiry and how it’s renewed today.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.ballot, S.openssl],
    },
    {
      key: 'certbot',
      title: 'Linux and nginx: issue and install with Certbot',
      diagramFocus: ['linux', 'acme'],
      why: 'Certbot gets the certificate, edits the nginx configuration to use it, and sets up automatic renewal in one go.',
      portal: {
        breadcrumb: [{ item: 'certbot.eff.org/instructions' }],
        settings: [
          { setting: 'Install', value: 'The Certbot snap (recommended for Linux; it sets up automatic renewal)' },
        ],
      },
      cli: { tool: 'other', code: 'sudo certbot --nginx -d {{domain}}' },
      watchOut: 'Certbot asks for an email address and for you to agree to the terms the first time. Let’s Encrypt no longer sends expiry warning emails, so don’t rely on that address for alerts.',
      verify: { shell: 'bash', code: 'sudo certbot certificates', expected: '{{domain}} listed with an expiry date and paths under /etc/letsencrypt/live/.' },
      rollback: 'sudo certbot rollback reverts the nginx configuration changes Certbot made (one checkpoint by default). Delete the certificate afterwards with sudo certbot delete --cert-name {{domain}} if you don’t want it.',
      sources: [S.certbotInstall, S.certbotUsing],
    },
    {
      key: 'certbot-test',
      title: 'Prove Certbot renewal works',
      diagramFocus: ['linux'],
      why: 'Renewal runs unattended for months; a dry run now shows it will work then, without touching your live certificate.',
      cli: { tool: 'other', code: 'sudo certbot renew --dry-run\nsystemctl list-timers | grep -i certbot' },
      watchOut: 'If the service using the certificate isn’t nginx (a mail server, say), add a deploy hook so it picks up each new certificate: put an executable script in /etc/letsencrypt/renewal-hooks/deploy/. Deploy hooks run only after a successful renewal.',
      verify: { shell: 'bash', code: 'sudo certbot renew --dry-run', expected: 'The dry run reports that all simulated renewals succeeded, and a Certbot timer or cron job is listed.' },
      rollback: 'Nothing to undo: --dry-run saves nothing.',
      sources: [S.certbotUsing],
    },
    {
      key: 'wacs',
      title: 'Windows and IIS: issue and bind with win-acme',
      diagramFocus: ['iis', 'acme'],
      why: 'win-acme gets the certificate, creates or updates the HTTPS binding on the IIS site, and schedules its own renewals.',
      portal: {
        breadcrumb: [{ item: 'win-acme.com' }, { item: 'Download' }],
        settings: [
          { setting: 'Download', value: 'The current x64 trimmed release, unzipped to %programfiles%\\win-acme (not a temporary folder)' },
          { setting: 'Run', value: 'In an administrator terminal, in that folder: .\\wacs.exe --baseuri https://acme-v02.api.letsencrypt.org/' },
          { setting: 'Main menu', value: 'N: create a certificate with default settings' },
          { setting: 'Domains', value: 'Pick {{domain}} from the IIS site bindings' },
          { setting: 'First run', value: 'Agree to the terms and give an email address for the ACME account' },
        ],
      },
      watchOut: 'From version 2.4.1, new installs use ZeroSSL unless you choose another certificate authority; --baseuri chooses Let’s Encrypt. win-acme keeps each authority’s renewals separately, so use the same address every time you run it. Validation uses HTTP by default, so port 80 must reach the server. Note which certificate the HTTPS binding used before, in case you need to put it back.',
      verify: { expected: 'The IIS site has an HTTPS binding for {{domain}} using the new certificate, and the browser shows a certificate issued by Let’s Encrypt.' },
      rollback: 'In IIS Manager, edit the site’s https binding and select the previous certificate. Cancel the renewal under Manage renewals, after starting wacs.exe with the same --baseuri (cancelling leaves the certificate and bindings as they are).',
      sources: [S.wacsStart, S.wacsManage, S.wacsRelease],
    },
    {
      key: 'wacs-test',
      title: 'Prove win-acme renewal works',
      diagramFocus: ['iis'],
      why: 'win-acme’s scheduled task runs every day from 9:00, with a random delay of up to four hours, and renews when due (55 days by default); forcing one now shows the whole chain works.',
      powershell: '& "$env:ProgramFiles\\win-acme\\wacs.exe" --renew --force --verbose --baseuri https://acme-v02.api.letsencrypt.org/',
      watchOut: 'A forced renewal issues a real certificate, so don’t loop it: Let’s Encrypt has rate limits. To get emails on failure, set a mail server in settings.json and use More options → Test email notification.',
      verify: { expected: 'The run ends without errors, the binding shows a certificate issued today, and the renewal is logged in Event Viewer and %programdata%\\win-acme\\…\\Log.' },
      rollback: 'Nothing to undo: the forced renewal replaces the certificate with an equivalent one.',
      sources: [S.wacsRenew, S.wacsRelease],
    },
    {
      key: 'keyvault',
      title: 'Azure Key Vault: renew automatically before expiry',
      diagramFocus: ['keyvault'],
      why: 'Key Vault can renew certificates from its partnered CAs on its own, and every app that reads the certificate from the vault picks up the new version.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: '{{vault}}' }, { item: 'Certificates' }, { item: '{{certName}}' }, { item: 'Issuance Policy' }],
        settings: [
          { setting: 'Lifetime Action Type', value: 'Automatically renew at a given time' },
          { setting: 'Trigger', value: 'A percentage of lifetime (default 80%) or a number of days before expiry' },
        ],
      },
      cli: { tool: 'az', code: 'az keyvault certificate contact add --vault-name {{vault}} --email {{alertEmail}}' },
      watchOut: 'Autorotation works only for certificates from Key Vault’s partnered CAs, DigiCert and GlobalSign. Certificates from any other CA need a new version created and its signed request merged by hand, so automate those another way.',
      verify: { shell: 'bash', code: 'az keyvault certificate show --vault-name {{vault}} --name {{certName}} --query policy.lifetimeActions', expected: 'An action with actionType AutoRenew and its trigger.' },
      rollback: 'Set Lifetime Action Type back to Email all contacts at a given time. Earlier versions of the certificate are listed by az keyvault certificate list-versions.',
      sources: [S.kvRotate, S.kvRenew, S.azCert],
    },
    {
      key: 'alert',
      title: 'Add an independent expiry alert',
      diagramFocus: ['monitor'],
      why: 'Automation fails silently: a firewall change blocks port 80, a deploy hook breaks, a CA account lapses. A check that looks at the live site from outside catches all of them.',
      cli: { tool: 'other', code: 'echo | openssl s_client -connect {{domain}}:443 -servername {{domain}} 2>/dev/null | openssl x509 -noout -checkend 1209600' },
      watchOut: 'Run the check from your monitoring system on a schedule and alert on failure. -checkend 1209600 fails if the certificate expires within 14 days; for 47-day certificates in 2029, Certbot renews about a third of the way from the end, so keep the alert window well inside that.',
      verify: { shell: 'bash', code: 'echo | openssl s_client -connect {{domain}}:443 -servername {{domain}} 2>/dev/null | openssl x509 -noout -checkend 1209600', expected: '"Certificate will not expire" and exit code 0.' },
      rollback: 'Nothing to undo.',
      sources: [S.openssl],
    },
  ],
  finalChecks: 'Go back to your list from the first step: every certificate should now have an automated renewal and an alert. Anything that can’t be automated (an appliance that only takes a PFX through a web page, say) goes on a list with an owner and a plan before March 2027.',
  related: {
    tools: ['ssl-certificate-csr-toolkit', 'tls-config-generator'],
    walkthroughs: ['tls-13-handshake'],
    articles: ['tls-certificates-200-day-validity-san-csr', 'tls-configuration-best-practice'],
    guides: ['caddy-reverse-proxy-automatic-https', 'azure-key-vault-managed-identity'],
  },
  nextSteps: [
    { label: 'Get the SANs right in every certificate request', href: '/articles/tls-certificates-200-day-validity-san-csr' },
    { label: 'Decode a certificate and check its SANs and expiry', href: '/apps/ssl-certificate-csr-toolkit' },
  ],
  faqs: [
    { question: 'How long do TLS certificates last in 2027?', answer: 'Public TLS certificates issued from 15 March 2027 can be valid for at most 100 days, down from 200 days. The CA/Browser Forum schedule then cuts it to 47 days from 15 March 2029.' },
    { question: 'Does Let’s Encrypt still email me before a certificate expires?', answer: 'No. Let’s Encrypt ended its expiry notification emails in 2025, so you need your own monitoring.' },
    { question: 'When does Certbot renew?', answer: 'From Certbot 4.0 it renews a certificate when less than a third of its lifetime is left (half, for certificates of 10 days or less).' },
    { question: 'Can Azure Key Vault renew a Let’s Encrypt certificate?', answer: 'Not by itself. Key Vault autorotates only certificates from its partnered CAs, DigiCert and GlobalSign; anything else needs its own automation.' },
    { question: 'How do I test renewal without using up rate limits?', answer: 'With Certbot, run certbot renew --dry-run: it uses the Let’s Encrypt staging server and saves nothing.' },
  ],
  status: 'published',
  reviewIntervalDays: 30,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan YG1). Every command checked with the tool’s own help: certbot 5.11.0 (--help all: --nginx, -d, renew, --dry-run, certificates, delete, rollback, --deploy-hook), Azure CLI 2.94.1 (az keyvault certificate contact add, show --query, list-versions, get-default-policy for the lifetimeActions shape) and OpenSSL 3.0 (s_client -connect/-servername, x509 -enddate/-checkend). win-acme options are from its 2.2.9.1 manual (Windows-only, so not run here). Updated 23 Dec 2026: win-acme 2.4.1 makes ZeroSSL the default for new installs, so both commands now pass --baseuri for Let’s Encrypt. That its renewals are kept per authority comes from its settings page and source code. The snap install commands aren’t in Certbot’s docs (they point to certbot.eff.org/instructions), so the guide links there rather than copying commands. The IIS binding rollback is the standard binding edit; win-acme documents that cancelling leaves bindings untouched.',
}
