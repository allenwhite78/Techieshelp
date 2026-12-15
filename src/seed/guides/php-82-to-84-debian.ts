/**
 * Upgrade guide (roadmap C2 item 2.8): move a PHP site from PHP 8.2 (Debian 12) to PHP 8.4 (Debian 13) before 8.2's
 * security support ends on 31 Dec 2026. Unlocks the /end-of-support/php page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 15 Dec 2026:
 * - php.net supported versions: 8.2 security support until 31 Dec 2026; 8.4 active until 31 Dec 2026, security until
 *   31 Dec 2028; two years active plus two years security, then end of life.
 * - PHP manual migration guides 8.2 → 8.3 and 8.3 → 8.4: incompatibilities to test before switching in production;
 *   8.4 deprecates implicitly nullable parameter types (function foo(T1 $a = null)) and the E_STRICT constant; IMAP,
 *   OCI8, PDO_OCI and PSpell moved to PECL and are no longer part of PHP.
 * - PHP manual command-line options (php -v, php -m, php -i) and error handling configuration (error_reporting defaults
 *   to E_ALL; display_errors Off in production; log_errors strongly advised on production sites; error_log).
 * - PHP manual FPM configuration: the pool's listen directive (address or Unix socket); prefer a Unix socket when the
 *   web server is on the same host.
 * - Debian 13 release notes, what's new: PHP 8.2 in Debian 12 and 8.4 in Debian 13.
 * - nginx docs: fastcgi_pass with a unix: socket; nginx -t; nginx -s reload.
 * Not run on Debian here; the php.ini snippet was loaded with PHP 8.3 on Ubuntu 24.04 (php -c) and read back as set.
 */
import type { GuideSeed } from '.'

const M = 'https://www.php.net/manual/en'
const S = {
  versions: { title: 'Supported versions (PHP)', url: 'https://www.php.net/supported-versions.php' },
  mig83: { title: 'Migrating from PHP 8.2.x to PHP 8.3.x (PHP manual)', url: `${M}/migration83.php` },
  mig84: { title: 'Migrating from PHP 8.3.x to PHP 8.4.x (PHP manual)', url: `${M}/migration84.php` },
  deprecated84: { title: 'Deprecated features in PHP 8.4.x (PHP manual)', url: `${M}/migration84.deprecated.php` },
  removed84: { title: 'Removed extensions in PHP 8.4.x (PHP manual)', url: `${M}/migration84.removed-extensions.php` },
  cli: { title: 'Command line options (PHP manual)', url: `${M}/features.commandline.options.php` },
  errors: { title: 'Error handling runtime configuration (PHP manual)', url: `${M}/errorfunc.configuration.php` },
  fpm: { title: 'FPM configuration (PHP manual)', url: `${M}/install.fpm.configuration.php` },
  debian: { title: 'What’s new in Debian 13 (Debian release notes)', url: 'https://www.debian.org/releases/trixie/release-notes/whats-new.html' },
  fastcgi: { title: 'Module ngx_http_fastcgi_module (nginx)', url: 'https://nginx.org/en/docs/http/ngx_http_fastcgi_module.html' },
  switches: { title: 'Command-line parameters (nginx)', url: 'https://nginx.org/en/docs/switches.html' },
}

export const php82To84Debian: GuideSeed = {
  slug: 'php-82-to-84-debian',
  title: 'Move a PHP site from PHP 8.2 to PHP 8.4 on Debian',
  summary: 'PHP 8.2 stops getting security fixes on 31 December 2026. Check your site against PHP’s 8.3 and 8.4 migration guides, test it on PHP 8.4 with every error logged, move the server to Debian 13 (which ships PHP 8.4), point nginx at the PHP 8.4 FPM pool, then check and tidy up.',
  outcome: 'The site runs on PHP 8.4, which has security support until 31 December 2028, with no deprecation warnings left in the log, and the old PHP 8.2 packages are gone.',
  inShort: 'Debian 12 ships PHP 8.2, whose security support ends on 31 December 2026; Debian 13 ships PHP 8.4, supported until 31 December 2028. Read PHP’s 8.3 and 8.4 migration guides, list your loaded extensions (IMAP, OCI8, PDO_OCI and PSpell left PHP in 8.4), and test the site on a Debian 13 copy with errors logged, not displayed. Then upgrade the server to Debian 13, set nginx’s fastcgi_pass to the PHP 8.4 pool’s socket, test with nginx -t and reload.',
  keyPoints: [
    { point: 'PHP 8.2’s security support ends on 31 December 2026; PHP 8.4’s runs to 31 December 2028.' },
    { point: 'Debian 12 ships PHP 8.2 and Debian 13 ships PHP 8.4, so the Debian upgrade brings the new PHP.' },
    { point: 'PHP 8.4 moved the IMAP, OCI8, PDO_OCI and PSpell extensions to PECL.' },
    { point: 'Implicitly nullable parameters such as function foo(T1 $a = null) are deprecated in 8.4.' },
    { point: 'Log errors in production; never display them.' },
  ],
  guideType: 'migrate',
  category: 'linux',
  vendors: ['php', 'debian'],
  product: 'PHP',
  difficulty: 'intermediate',
  timeMinutes: 120,
  costNote: 'Free',
  freeToTry: true,
  worksWith: 'PHP 8.2 on Debian 12 to PHP 8.4 on Debian 13, with nginx and PHP-FPM (December 2026)',
  licences: 'None.',
  roles: [{ role: 'root on the web server' }, { role: 'Someone who knows the application, to test it' }],
  prerequisites: [
    { item: 'A Debian 12 web server running the site on PHP 8.2 with PHP-FPM and nginx, here {{host}}.' },
    { item: 'A copy of the site you can test on a Debian 13 server.' },
    { item: 'A backup or snapshot of the server.' },
  ],
  blastRadius: 'Every PHP site on the server: the Debian upgrade moves them all to PHP 8.4 at once.',
  productionWarning: 'Test on a copy first; a deprecation is only a warning in 8.4, but a removed extension stops the code that uses it.',
  sceneSlug: 'guide-php-upgrade',
  variables: [
    { key: 'host', label: 'Web server name', default: 'web01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'socket', label: 'PHP 8.4 pool socket (from the pool’s listen line)', default: '/run/php/php8.4-fpm.sock', pattern: '^/[A-Za-z0-9._/-]+$', help: 'Copy it from the listen line you find in step 5.' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check what you run',
      diagramFocus: ['php82'],
      why: 'PHP supports each version for two years, then for critical security fixes for two more. PHP 8.2 reaches the end of that on 31 December 2026. List the version and the extensions the site loads before you plan the move.',
      cli: { tool: 'other', code: 'php -v\nphp -m' },
      watchOut: 'php on the command line can load different settings from PHP-FPM. Check the extensions the site uses in both.',
      verify: { expected: 'PHP 8.2.x, and a list of loaded modules saved for the next step.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.versions, S.cli, S.debian],
    },
    {
      key: 'review',
      title: 'Read the migration guides against your code',
      diagramFocus: ['php82', 'app'],
      why: 'Going from 8.2 to 8.4 crosses two releases. PHP’s migration guides list the incompatibilities to test before switching in production, and 8.4 removed four extensions from PHP itself.',
      portal: {
        settings: [
          { setting: 'Migration guides', value: 'Migrating from PHP 8.2.x to 8.3.x, then 8.3.x to 8.4.x' },
          { setting: 'Removed in 8.4 (moved to PECL)', value: 'IMAP, OCI8, PDO_OCI, PSpell' },
          { setting: 'Deprecated in 8.4', value: 'Implicitly nullable parameters (function foo(T1 $a = null)); the E_STRICT constant' },
        ],
      },
      watchOut: 'If php -m listed imap, oci8, pdo_oci or pspell, the site needs that extension from PECL or a code change before it can run on 8.4.',
      verify: { expected: 'A list of the incompatibilities and extensions that affect your code, with a fix for each.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.mig83, S.mig84, S.deprecated84, S.removed84],
    },
    {
      key: 'test',
      title: 'Test the site on PHP 8.4',
      diagramFocus: ['php84', 'app'],
      why: 'Run the copy on a Debian 13 server, which ships PHP 8.4, with every error reported and logged. Deprecations show up in the log, not on the page.',
      cli: { tool: 'other', code: '; in the PHP 8.4 FPM php.ini on the test server\nerror_reporting = E_ALL\ndisplay_errors = Off\nlog_errors = On\nerror_log = /var/log/php/app-test.log' },
      watchOut: 'Keep display_errors Off even on the test copy if it’s reachable from the internet. The log file must be writable by the web server’s user.',
      verify: { expected: 'The site works on the copy and the error log has no deprecations or errors left after a full test run.' },
      rollback: 'It’s a copy: discard it.',
      sources: [S.errors],
    },
    {
      key: 'upgrade',
      title: 'Move the server to Debian 13',
      diagramFocus: ['php82', 'php84'],
      why: 'Debian 13 ships PHP 8.4 in place of 8.2, so upgrading the server brings the supported PHP with the rest of the system.',
      portal: { settings: [{ setting: 'Follow', value: 'Upgrade Debian 12 (bookworm) to Debian 13 (trixie) in place, on this site' }] },
      watchOut: 'Back up first, as that guide says. Don’t run its clean-up step yet: here it comes last, once the site is confirmed on 8.4.',
      verify: { shell: 'bash', code: 'php -v', expected: 'PHP 8.4.x on the command line.' },
      rollback: 'Restore the backup or snapshot; the Debian upgrade has no undo.',
      sources: [S.debian],
    },
    {
      key: 'switch',
      title: 'Point nginx at the PHP 8.4 pool',
      diagramFocus: ['nginx', 'php84'],
      why: 'nginx hands PHP requests to the FPM pool named in fastcgi_pass. Each pool listens where its listen line says; on the same host a Unix socket is preferred.',
      cli: { tool: 'other', code: "grep -R '^listen' /etc/php/8.4/fpm/pool.d/\n\n# in the site's nginx location block for PHP:\nfastcgi_pass unix:{{socket}};\n\nnginx -t\nnginx -s reload" },
      watchOut: 'Use the socket from the 8.4 pool’s listen line, not the old 8.2 one. If nginx -t reports an error, fix it before reloading.',
      verify: { expected: 'nginx -t reports the configuration test is successful, and the site loads.' },
      rollback: 'Put the old fastcgi_pass line back, run nginx -t and reload.',
      sources: [S.fpm, S.fastcgi, S.switches],
    },
    {
      key: 'verify',
      title: 'Check, then tidy up',
      diagramFocus: ['php84', 'app'],
      why: 'Watch the PHP error log through real traffic before removing the old version, then remove what Debian 13 no longer ships.',
      cli: { tool: 'other', code: "php -v\nphp -m\napt list '?obsolete'" },
      watchOut: 'Leave display_errors Off and log_errors On in production. Remove the old PHP 8.2 packages only once the site has run cleanly on 8.4.',
      verify: { expected: 'PHP 8.4.x, the extensions you need, a quiet error log, and no PHP 8.2 packages left once you purge them.' },
      rollback: 'Before the purge, point fastcgi_pass back at the 8.2 pool if it’s still installed and running.',
      sources: [S.cli, S.errors],
    },
  ],
  finalChecks: '{{host}} serves the site through PHP 8.4’s FPM pool, php -v reports 8.4, the error log shows no deprecations, errors are logged and not displayed, and no PHP 8.2 packages remain.',
  teardown: 'Delete the test copy and its log once the live site has run cleanly on PHP 8.4.',
  related: {
    tools: ['reverse-proxy-generator', 'security-header-builder', 'regex-tester'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['debian-12-to-13-upgrade', 'mysql-80-to-84-upgrade'],
  },
  nextSteps: [
    { label: 'Upgrade Debian 12 to Debian 13 in place', href: '/guides/debian-12-to-13-upgrade' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does PHP 8.2 reach end of life?', answer: 'Its security support ends on 31 December 2026. PHP gives each version two years of active support and two years of security fixes.' },
    { question: 'Which PHP version does Debian 13 ship?', answer: 'PHP 8.4. Debian 12 ships PHP 8.2.' },
    { question: 'What breaks most often going from PHP 8.2 to 8.4?', answer: 'Code that needs the IMAP, OCI8, PDO_OCI or PSpell extensions, which PHP 8.4 moved to PECL, and the incompatibilities in PHP’s 8.3 and 8.4 migration guides. Implicitly nullable parameters only raise a deprecation in 8.4.' },
    { question: 'How long is PHP 8.4 supported?', answer: 'Active support to 31 December 2026 and security support to 31 December 2028.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 15 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from php.net (supported versions, the 8.3 and 8.4 migration guides, command-line options, error and FPM configuration), the Debian 13 release notes and nginx.org. Not run on Debian here; the php.ini lines were loaded with PHP 8.3.6 on Ubuntu 24.04 (php -c) and read back as set (E_ALL = 32767). Ours, not the vendors’: the /etc/php/8.4/fpm/pool.d/ path in the grep and the /run/php/php8.4-fpm.sock default (Debian’s layout, which packages.debian.org would confirm but blocked us with a browser check); the error_log path; the warning that the CLI and FPM can load different settings; and running the test on a Debian 13 copy. Apache with PHP-FPM isn’t covered.',
}
