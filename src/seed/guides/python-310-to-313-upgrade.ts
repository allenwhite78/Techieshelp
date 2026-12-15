/**
 * Upgrade guide (roadmap C2 item 2.8): move a Python app from Python 3.10 to Python 3.13. Unlocks the
 * /end-of-support/python page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 15 Dec 2026:
 * - devguide.python.org/versions: 3.10 end of life 2026-10-01 (3.9 2025-10-31); 3.11 security, end of life 2027-10;
 *   3.12 security, 2028-10; 3.13 security, 2029-10; 3.14 and 3.15 bugfix; the later dates are scheduled (month only).
 * - What's New in Python 3.11: binhex, @asyncio.coroutine, inspect.getargspec() and formatargspec() removed.
 * - What's New in Python 3.12: distutils removed (Setuptools still provides it); asynchat and asyncore removed (use
 *   asyncio); imp removed (use importlib); smtpd removed (aiosmtpd); unittest TestCase aliases such as assertEquals
 *   removed; venv no longer pre-installs setuptools; invalid backslash escapes now give SyntaxWarning.
 * - What's New in Python 3.13: the 19 PEP 594 modules removed (aifc, audioop, cgi, cgitb, chunk, crypt, imghdr,
 *   mailcap, msilib, nis, nntplib, ossaudiodev, pipes, sndhdr, spwd, sunau, telnetlib, uu, xdrlib); 2to3 and lib2to3
 *   removed; tkinter.tix removed; 3.13 and later get two years of full support then three of security fixes.
 * - Python Development Mode: -X dev adds the default warning filter, so DeprecationWarning is shown.
 * - venv: python -m venv <dir>; environments aren't movable or copyable, you recreate them.
 * - pip freeze (requirements format; install it into another environment with -r) and pip check (exit 0, "No broken
 *   requirements found.").
 * - Debian 13 release notes, what's new: Python 3 is 3.13 in trixie (3.11 in bookworm).
 * - systemctl: edit --full edits the main unit file and reloads the configuration afterwards; cat shows the unit files.
 * Run here with Python 3.11.x and 3.13.18: a test importing cgi and calling assertEquals prints two DeprecationWarnings
 *   under -X dev on 3.11 (pytest lists them in its summary), and fails on 3.13 with "No module named 'cgi'"; pip freeze
 *   from a 3.11 venv installed into a new 3.13 venv; pip check printed "No broken requirements found.".
 */
import type { GuideSeed } from '.'

const S = {
  versions: { title: 'Status of Python versions (Python Developer’s Guide)', url: 'https://devguide.python.org/versions/' },
  new311: { title: 'What’s New In Python 3.11 (Python docs)', url: 'https://docs.python.org/3/whatsnew/3.11.html' },
  new312: { title: 'What’s New In Python 3.12 (Python docs)', url: 'https://docs.python.org/3/whatsnew/3.12.html' },
  new313: { title: 'What’s New In Python 3.13 (Python docs)', url: 'https://docs.python.org/3/whatsnew/3.13.html' },
  devmode: { title: 'Python Development Mode (Python docs)', url: 'https://docs.python.org/3/library/devmode.html' },
  venv: { title: 'venv: creation of virtual environments (Python docs)', url: 'https://docs.python.org/3/library/venv.html' },
  freeze: { title: 'pip freeze (pip docs)', url: 'https://pip.pypa.io/en/stable/cli/pip_freeze/' },
  check: { title: 'pip check (pip docs)', url: 'https://pip.pypa.io/en/stable/cli/pip_check/' },
  debian: { title: 'What’s new in Debian 13 (Debian release notes)', url: 'https://www.debian.org/releases/trixie/release-notes/whats-new.en.html' },
  systemctl: { title: 'systemctl (systemd manual)', url: 'https://www.freedesktop.org/software/systemd/man/latest/systemctl.html' },
}

export const python310To313Upgrade: GuideSeed = {
  slug: 'python-310-to-313-upgrade',
  title: 'Move a Python app from Python 3.10 to Python 3.13',
  summary: 'Python 3.10 reached end of life on 1 October 2026. Record what the app runs, read what 3.11, 3.12 and 3.13 removed, find deprecated code with development mode, build a new 3.13 virtual environment beside the old one, test, then point the service at it.',
  outcome: 'The app runs from a new Python 3.13 virtual environment with its dependencies checked and no deprecation warnings left, and the old 3.10 environment is kept for a quick rollback.',
  inShort: 'Python 3.10 has been end of life since 1 October 2026 and gets no more security fixes. Python 3.13 has security fixes until October 2029 and is the Python 3 in Debian 13. Going from 3.10 to 3.13 crosses three releases that removed modules such as distutils, imp, asyncore, cgi and telnetlib. Run your tests with python -X dev to see the deprecation warnings, build a new 3.13 virtual environment from pip freeze (don’t move or copy the old one), check it with pip check, test, then switch the service over.',
  keyPoints: [
    { point: 'Python 3.10 reached end of life on 1 October 2026; 3.13 gets security fixes until October 2029.' },
    { point: 'Python 3.12 removed distutils, imp, asynchat, asyncore and smtpd, and old unittest aliases such as assertEquals.' },
    { point: 'Python 3.13 removed 19 old modules (PEP 594), including cgi, crypt, pipes and telnetlib, plus 2to3.' },
    { point: 'python -X dev shows DeprecationWarning, which is hidden by default.' },
    { point: 'Virtual environments can’t be moved or copied: build a new one for 3.13 and keep the old one for rollback.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['python'],
  product: 'Python',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free',
  freeToTry: true,
  worksWith: 'Python 3.10 to Python 3.13 on Linux with a virtual environment and systemd (December 2026)',
  licences: 'None.',
  roles: [{ role: 'Access to the app’s code, tests and requirements' }, { role: 'sudo on the server that runs it' }],
  prerequisites: [
    { item: 'An app running from a Python 3.10 virtual environment at /srv/{{app}}/venv, started by a systemd service, here {{app}}.service, with a test suite.' },
    { item: 'Python 3.13 available on the server, for example from Debian 13 or your distribution’s packages.' },
  ],
  blastRadius: 'One app and the server it runs on.',
  productionWarning: 'Build and test the new environment on a test server first: some pinned packages may need newer versions before they install on 3.13.',
  sceneSlug: 'guide-python-upgrade',
  variables: [
    { key: 'app', label: 'App name', default: 'orders-api', pattern: '^[a-z0-9-]{1,40}$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Record what the app runs',
      diagramFocus: ['old'],
      why: 'Python 3.10 reached end of life on 1 October 2026. Record its exact version and the exact package versions in its environment, so the new environment starts from the same list.',
      cli: { tool: 'other', code: '/srv/{{app}}/venv/bin/python --version\n/srv/{{app}}/venv/bin/python -m pip freeze > /srv/{{app}}/requirements-310.txt' },
      watchOut: 'If the distribution supplies your Python, its own support dates apply to that package as well; check them too.',
      verify: { expected: 'Python 3.10.x, and a requirements-310.txt with one name==version line per package.' },
      rollback: 'Nothing has changed yet; delete requirements-310.txt if you don’t need it.',
      sources: [S.versions, S.freeze],
    },
    {
      key: 'notes',
      title: 'Read what 3.11, 3.12 and 3.13 removed',
      diagramFocus: ['old', 'app'],
      why: 'Moving from 3.10 to 3.13 crosses three feature releases. Each What’s New page lists what it removed and what to use instead.',
      portal: {
        settings: [
          { setting: 'Python 3.11', value: 'binhex, @asyncio.coroutine (use async def), inspect.getargspec() and formatargspec() removed' },
          { setting: 'Python 3.12', value: 'distutils removed (Setuptools still provides it); imp (use importlib); asynchat and asyncore (use asyncio); smtpd (aiosmtpd); unittest aliases such as assertEquals and failUnless' },
          { setting: 'Python 3.12, venv', value: 'setuptools no longer pre-installed in new virtual environments' },
          { setting: 'Python 3.13', value: '19 PEP 594 modules removed, including cgi, cgitb, crypt, imghdr, mailcap, nntplib, pipes, spwd, telnetlib and uu; 2to3 and lib2to3; tkinter.tix' },
        ],
      },
      watchOut: 'Search your dependencies too: a package that imports a removed module fails on 3.13 just as your own code would.',
      verify: { expected: 'A list of the removals that affect the app, with a fix for each.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.new311, S.new312, S.new313],
    },
    {
      key: 'warnings',
      title: 'Find deprecated code with development mode',
      diagramFocus: ['old', 'app'],
      why: 'Python hides DeprecationWarning by default. Development mode (-X dev) shows it, so running the tests on 3.10 this way lists the code that 3.13 will break.',
      cli: { tool: 'other', code: '/srv/{{app}}/venv/bin/python -X dev -m pytest' },
      watchOut: 'Run it from the app’s source folder, and use your own test command if you don’t use pytest. pytest lists the warnings in its summary.',
      verify: { expected: 'The tests pass and no DeprecationWarning is listed.' },
      rollback: 'Nothing has changed outside the test run.',
      sources: [S.devmode],
    },
    {
      key: 'venv',
      title: 'Build a new Python 3.13 environment',
      diagramFocus: ['new'],
      why: 'A virtual environment belongs to the Python that created it and can’t be moved or copied, so create a new one with 3.13 beside the old one and install the recorded packages into it.',
      cli: { tool: 'other', code: 'python3.13 --version\npython3.13 -m venv /srv/{{app}}/venv-313\n/srv/{{app}}/venv-313/bin/python -m pip install -r /srv/{{app}}/requirements-310.txt\n/srv/{{app}}/venv-313/bin/python -m pip check' },
      watchOut: 'If an old pinned version won’t install on 3.13, raise that pin to a release that supports 3.13 and test again. Since 3.12 a new environment has no setuptools, so add it to the requirements if the app imports setuptools or pkg_resources.',
      verify: { expected: 'Python 3.13.x, the install finishes, and pip check prints “No broken requirements found.”' },
      rollback: 'Delete /srv/{{app}}/venv-313; the running app still uses the old environment.',
      sources: [S.venv, S.check, S.new312, S.debian],
    },
    {
      key: 'test',
      title: 'Test on Python 3.13',
      diagramFocus: ['new', 'app'],
      why: 'Run the same tests in development mode from the new environment, on a test server, before the production service changes.',
      cli: { tool: 'other', code: '/srv/{{app}}/venv-313/bin/python -X dev -m pytest' },
      watchOut: 'A ModuleNotFoundError for cgi, imp, distutils or another removed module means code or a dependency still needs the fix from the release notes.',
      verify: { expected: 'The tests pass on 3.13 with no DeprecationWarning listed.' },
      rollback: 'Nothing has changed for the running service.',
      sources: [S.devmode, S.new313],
    },
    {
      key: 'switch',
      title: 'Point the service at the new environment',
      diagramFocus: ['new'],
      why: 'Change the service’s ExecStart to the 3.13 environment’s python. systemctl edit --full reloads systemd’s configuration when the editor closes; then restart the service.',
      cli: { tool: 'other', code: 'sudo systemctl edit --full {{app}}.service\nsudo systemctl restart {{app}}.service\nsystemctl cat {{app}}.service | grep ExecStart' },
      watchOut: 'In the editor, change only the path from /srv/{{app}}/venv/ to /srv/{{app}}/venv-313/. Keep the old environment until the app has run cleanly for a while.',
      verify: { expected: 'ExecStart points at /srv/{{app}}/venv-313/bin/python and systemctl status {{app}}.service shows it active (running).' },
      rollback: 'Edit ExecStart back to /srv/{{app}}/venv/ and restart the service; the 3.10 environment is unchanged.',
      sources: [S.systemctl],
    },
  ],
  finalChecks: '{{app}} runs from /srv/{{app}}/venv-313 on Python 3.13, pip check reports no broken requirements, the tests pass in development mode with no deprecation warnings, and the old 3.10 environment is kept until you retire it.',
  related: {
    tools: ['systemd-unit-generator', 'dockerfile-generator', 'cicd-pipeline-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['debian-12-to-13-upgrade', 'docker-compose-ubuntu'],
  },
  nextSteps: [
    { label: 'Upgrade Debian 12 to Debian 13', href: '/guides/debian-12-to-13-upgrade' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When did Python 3.10 reach end of life?', answer: 'On 1 October 2026. Python 3.11 follows in October 2027 and 3.12 in October 2028; those later dates are scheduled to the month.' },
    { question: 'Why Python 3.13 and not 3.12?', answer: 'Python 3.13 gets security fixes until October 2029, a year longer than 3.12, and it is the Python 3 in Debian 13.' },
    { question: 'Can I upgrade a virtual environment in place?', answer: 'No. Python’s docs say virtual environments aren’t movable or copyable and should be recreated, so build a new one with 3.13 from pip freeze.' },
    { question: 'What breaks most often going from 3.10 to 3.13?', answer: 'Code or dependencies that import modules removed in 3.12 or 3.13, such as distutils, imp, asyncore, cgi or telnetlib, and tests that use old unittest aliases such as assertEquals.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 15 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from devguide.python.org, the What’s New pages for 3.11, 3.12 and 3.13, the devmode and venv docs, pip’s freeze and check pages, the Debian 13 release notes and the systemctl manual. Run here with Python 3.11 and 3.13.18: -X dev showed the cgi and assertEquals DeprecationWarnings on 3.11 (unittest and pytest), 3.13 failed with “No module named ‘cgi’”, and a pip freeze from a 3.11 venv installed into a 3.13 venv with pip check clean. Not run: systemctl edit on a real service. Ours, not Python’s: the /srv/<app>/venv layout and a systemd service, pytest as the test command (and that it lists warnings in its summary, seen here), searching dependencies for removed modules, raising pins that won’t install on 3.13, changing only the ExecStart path, keeping the old environment for rollback, and checking the distribution’s own support dates for a distribution-supplied Python.',
}
