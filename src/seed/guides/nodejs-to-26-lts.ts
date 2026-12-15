/**
 * Upgrade guide (roadmap C2 item 2.8): move a Node.js app from Node.js 20 or 22 to Node.js 26 LTS. Unlocks the
 * /end-of-support/nodejs page.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 15 Dec 2026:
 * - nodejs.org previous releases: v26 Lithium (first released 5 May 2026), v24 Krypton and v22 Jod are LTS; v20 Iron is
 *   end of life; Current for six months, LTS fixes critical bugs for a total of 30 months; production applications should
 *   only use Active LTS or Maintenance LTS releases; from Node.js 27 the cycle is annual.
 * - nodejs.org download: v26.15.0 (LTS) is the default download; package manager install scripts aren't maintained by
 *   the Node.js project.
 * - Node.js 24.0.0 release notes: V8 13.6, npm 11; tls.createSecurePair removed; url.parse() runtime-deprecated (use
 *   the WHATWG URL API); SlowBuffer end of life; --experimental-permission becomes --permission; macOS 13.5 minimum.
 * - Node.js 26.0.0 release notes: http writeHeader() and the _stream_* modules removed; --experimental-transform-types
 *   removed; module.register() runtime-deprecated; V8 14.6; NODE_MODULE_VERSION 147.
 * - Node.js CLI docs: --trace-deprecation, --throw-deprecation, --pending-deprecation.
 * - Node.js README, verifying binaries: SHASUMS256.txt.asc, gpgv with the release keyring, shasum --check --ignore-missing.
 * Run here with Node.js 22.23.5: NODE_OPTIONS="--trace-deprecation --pending-deprecation" prints DEP0169 for url.parse() with a stack
 *   trace; --throw-deprecation accepted in NODE_OPTIONS. gpgv and shasum exist here, but nodejs.org isn't reachable from the shell.
 */
import type { GuideSeed } from '.'

const S = {
  releases: { title: 'Previous releases (Node.js)', url: 'https://nodejs.org/en/about/previous-releases' },
  download: { title: 'Download Node.js (Node.js)', url: 'https://nodejs.org/en/download' },
  v24: { title: 'Node.js 24.0.0 release notes (Node.js)', url: 'https://nodejs.org/en/blog/release/v24.0.0' },
  v26: { title: 'Node.js 26.0.0 release notes (Node.js)', url: 'https://nodejs.org/en/blog/release/v26.0.0' },
  cli: { title: 'Command-line API (Node.js docs)', url: 'https://nodejs.org/api/cli.html' },
  verify: { title: 'Verifying binaries, Node.js README (GitHub)', url: 'https://github.com/nodejs/node/blob/main/README.md#verifying-binaries' },
}

export const nodejsTo26Lts: GuideSeed = {
  slug: 'nodejs-to-26-lts',
  title: 'Move a Node.js app to Node.js 26 LTS',
  summary: 'Node.js 20 is end of life and Node.js 22 ends on 30 April 2027. Check what you run, read the 24 and 26 release notes for the changes that affect you, find deprecated API use with Node’s deprecation flags, install Node.js 26 and verify the download, test, then deploy.',
  outcome: 'The app runs on Node.js 26 (Lithium), the newest LTS line, with no deprecation warnings left, installed from a download whose checksums and signature you verified.',
  inShort: 'Node.js 20 has reached end of life, and Node.js 22’s support ends on 30 April 2027. Production apps should only run LTS releases, and Node.js 26 is the newest. Read the 24.0.0 and 26.0.0 release notes (url.parse() and module.register() are deprecated; http writeHeader() and the _stream_* modules are gone). Run your tests with --trace-deprecation, install Node.js 26, verify the SHASUMS256 file’s signature and the checksums, test again and deploy.',
  keyPoints: [
    { point: 'Node.js 20 is end of life; Node.js 22’s support ends on 30 April 2027.' },
    { point: 'Production apps should only run Active LTS or Maintenance LTS releases.' },
    { point: 'Node.js 26 removed http writeHeader() and the _stream_* modules, and deprecated module.register().' },
    { point: 'Node.js 24 runtime-deprecated url.parse(); use the WHATWG URL API.' },
    { point: 'Verify a nodejs.org download against its signed SHASUMS256 file before installing it.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['nodejs'],
  product: 'Node.js',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free',
  freeToTry: true,
  worksWith: 'Node.js 20 or 22 to Node.js 26 LTS on Linux (December 2026)',
  licences: 'None.',
  roles: [{ role: 'Access to the app’s code, tests and deployment' }, { role: 'Admin rights on the servers or images that run it' }],
  prerequisites: [
    { item: 'An app running on Node.js 20 or 22, here {{app}}, with a test suite.' },
    { item: 'A test environment you can install Node.js 26 into.' },
  ],
  blastRadius: 'One app and the servers or container images it runs on.',
  productionWarning: 'Upgrade a test environment first and run the full test suite: native add-ons must be rebuilt for the new Node.js version.',
  sceneSlug: 'guide-nodejs-upgrade',
  variables: [
    { key: 'app', label: 'App name', default: 'orders-api', pattern: '^[a-z0-9-]{1,40}$' },
    { key: 'version', label: 'Node.js 26 release', default: 'v26.15.0', pattern: '^v26\\.[0-9]+\\.[0-9]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check what you run',
      diagramFocus: ['old'],
      why: 'Each Node.js LTS line gets critical fixes for about 30 months. Node.js 20 is end of life, Node.js 22 runs out on 30 April 2027, and Node.js 26 is the newest LTS.',
      cli: { tool: 'other', code: 'node -v' },
      watchOut: 'Check every place the app runs: servers, container base images and CI runners can each have their own Node.js.',
      verify: { expected: 'A v20 or v22 version, and a list of where the app runs.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.releases],
    },
    {
      key: 'notes',
      title: 'Read the 24 and 26 release notes',
      diagramFocus: ['old', 'app'],
      why: 'Moving to 26 crosses two major releases. Each release’s notes list the APIs removed or deprecated and the platform changes.',
      portal: {
        settings: [
          { setting: 'Node.js 24', value: 'tls.createSecurePair removed; url.parse() and SlowBuffer deprecated; npm 11; --experimental-permission is now --permission' },
          { setting: 'Node.js 26', value: 'http writeHeader() and the _stream_* modules removed; --experimental-transform-types removed; module.register() deprecated' },
        ],
      },
      watchOut: 'Search the code and its dependencies for each removed API. Dependencies matter as much as your own code.',
      verify: { expected: 'A list of the changes that affect the app, with a fix for each.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.v24, S.v26],
    },
    {
      key: 'deprecations',
      title: 'Find deprecated API use',
      diagramFocus: ['old', 'app'],
      why: 'Node.js prints deprecation warnings, and its flags make them visible: --trace-deprecation prints a stack trace for each, and --pending-deprecation also shows deprecations that are still pending.',
      cli: { tool: 'other', code: 'NODE_OPTIONS="--trace-deprecation --pending-deprecation" npm test' },
      watchOut: 'Use --throw-deprecation once the list is clear, so a new deprecation fails the test run instead of scrolling past.',
      verify: { expected: 'The test run prints no deprecation warnings.' },
      rollback: 'Nothing has changed outside the test run.',
      sources: [S.cli],
    },
    {
      key: 'install',
      title: 'Install Node.js 26 and verify the download',
      diagramFocus: ['new'],
      why: 'If you download Node.js from nodejs.org, check the release’s SHASUMS256 file is signed by the release team, then check your download against it.',
      cli: { tool: 'other', code: 'curl -fsLo nodejs-keyring.kbx https://github.com/nodejs/release-keys/raw/HEAD/gpg/pubring.kbx\ncurl -fsO https://nodejs.org/dist/{{version}}/SHASUMS256.txt.asc\ngpgv --keyring=./nodejs-keyring.kbx --output SHASUMS256.txt < SHASUMS256.txt.asc \\\n  && shasum --check SHASUMS256.txt --ignore-missing' },
      watchOut: 'Run the check in the folder that holds your downloaded file. If you install through a package manager or a container image instead, that’s fine, but nodejs.org notes it doesn’t maintain those install scripts.',
      verify: { expected: 'gpgv reports a good signature and shasum reports OK for your file.' },
      rollback: 'Delete the download; nothing is installed yet.',
      sources: [S.verify, S.download],
    },
    {
      key: 'test',
      title: 'Test on Node.js 26',
      diagramFocus: ['new', 'app'],
      why: 'Run the full test suite on Node.js 26 in the test environment before any production server changes.',
      cli: { tool: 'other', code: 'node -v\nNODE_OPTIONS="--trace-deprecation" npm test' },
      watchOut: 'Rebuild native add-ons for Node.js 26: they’re built for one Node.js version’s module ABI, and 26 has a new one.',
      verify: { expected: 'node -v reports {{version}} and the tests pass with no deprecation warnings.' },
      rollback: 'Switch the test environment back to the old Node.js version.',
      sources: [S.v26, S.cli],
    },
    {
      key: 'deploy',
      title: 'Deploy and confirm',
      diagramFocus: ['new'],
      why: 'Roll Node.js 26 out the way you deploy everything else, one environment at a time, then confirm each one reports the new version.',
      cli: { tool: 'other', code: 'node -v' },
      watchOut: 'Update container base images and CI runners too, or the next build quietly goes back to the old version.',
      verify: { expected: 'Every place the app runs reports {{version}} or a later 26.x release.' },
      rollback: 'Redeploy the previous release with the old Node.js version.',
      sources: [S.releases],
    },
  ],
  finalChecks: '{{app}} runs on Node.js 26 in every environment, the tests pass with no deprecation warnings, and the installed release was verified against its signed checksums.',
  related: {
    tools: ['dockerfile-generator', 'cicd-pipeline-generator', 'systemd-unit-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['gitlab-runner-docker-ubuntu', 'docker-compose-ubuntu'],
  },
  nextSteps: [
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
    { label: 'Docker Engine and Compose on Ubuntu', href: '/guides/docker-compose-ubuntu' },
  ],
  faqs: [
    { question: 'Which Node.js versions are still supported?', answer: 'The LTS lines 22 (Jod), 24 (Krypton) and 26 (Lithium). Node.js 20 is end of life, and Node.js 22’s support ends on 30 April 2027.' },
    { question: 'Should I run an odd-numbered or Current release in production?', answer: 'No. Node.js says production applications should only use Active LTS or Maintenance LTS releases.' },
    { question: 'What breaks most often going to Node.js 26?', answer: 'Code or dependencies that use APIs removed in 24 or 26, such as tls.createSecurePair, http writeHeader() or the _stream_* modules, and native add-ons that haven’t been rebuilt.' },
    { question: 'How do I check a Node.js download is genuine?', answer: 'Fetch the release’s SHASUMS256.txt.asc, check its signature with gpgv and the Node.js release keyring, then check your file with shasum --check.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 15 Dec 2026 by build chat 2 (roadmap item 2.8) under the label-to-source check, from nodejs.org (previous releases, download, the 24.0.0 and 26.0.0 release notes, the CLI docs) and the Node.js README. The deprecation flags were run here with Node.js 22.23.5 (url.parse() printed DEP0169 with a stack trace); the download check wasn't (nodejs.org isn't reachable from this workspace's shell). Ours, not Node.js’s: running npm test with NODE_OPTIONS (assumes the app tests with npm), checking every place the app runs, the native add-on rebuild warning (from NODE_MODULE_VERSION changing to 147 in 26.0.0), and deploying one environment at a time. Default version v26.15.0 is nodejs.org’s default download today; recheck at each review.',
}
