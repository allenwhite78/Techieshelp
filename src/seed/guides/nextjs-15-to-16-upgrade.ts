/**
 * Upgrade guide (C2 proposal round 3, batch I): Next.js 15 to Next.js 16.
 * Brings the /end-of-support/nextjs page. Label-to-source checked (npm run guides:labels).
 * Sources checked 22 Dec 2026:
 * - Next.js support policy: 15's Maintenance LTS extended from 21 Oct 2026 to 31 Jan 2027; no end date given for 16.
 * - Next.js, How to upgrade to version 16 (updated 15 Dec 2026): requirements, Turbopack by default, async request APIs,
 *   proxy, revalidateTag, images, default.js, next lint removed, runtime configuration removed.
 * - Next.js, Codemods: the individual codemods, and that the upgrade command accepts every default when it isn't in a terminal.
 * Run here on a sample app, 15.5.31 to 16.5.3 with Node.js 22: the upgrade tool (its defaults add an opt-out that stops the
 * build unless cacheComponents is on), the individual codemods, each build error and fix, lint, image quality (90 returns
 * 400), a header set in proxy.ts, and going back to 15.
 */
import type { GuideSeed } from '.'

const S = {
  v16: { title: 'How to upgrade to version 16 (Next.js documentation)', url: 'https://nextjs.org/docs/app/guides/upgrading/version-16' },
  codemods: { title: 'Codemods (Next.js documentation)', url: 'https://nextjs.org/docs/app/guides/upgrading/codemods' },
  policy: { title: 'Support policy (Next.js)', url: 'https://nextjs.org/support-policy' },
}

export const nextjs15To16Upgrade: GuideSeed = {
  slug: 'nextjs-15-to-16-upgrade',
  title: 'Upgrade a Next.js app from version 15 to version 16',
  summary: 'Move an app off Next.js 15 before its security fixes stop on 31 January 2027: update to the last 15 release, install 16, run three small automatic fixes, clear the build errors one by one, then check the changes that don’t show up as errors.',
  outcome: 'By the end your app builds and runs on Next.js 16, linting works again, you’ve checked images, redirects and caching, and version 15 is one deploy away if you need it.',
  inShort: 'Next.js 15 gets security fixes only until 31 January 2027. To move to 16, work on a branch, update to the newest 15 release, and check you have Node.js 20.9 or later. Install next@16, then run three codemods: middleware-to-proxy, next-async-request-api and next-lint-to-eslint-cli. Build, and fix what it reports: usually a webpack setting, a missing default file or an old revalidateTag call. Then test images and cookies, because some changes don’t cause an error.',
  keyPoints: [
    { point: 'Next.js 15 gets its last security fixes by 31 January 2027. The date moved from 21 October 2026.' },
    { point: 'Next.js 16 builds with Turbopack. A custom webpack setting stops the build until you deal with it.' },
    { point: 'If you use the all-in-one upgrade tool, untick cache-components-instant-false. In our test, leaving it on broke the build.' },
    { point: 'next build no longer checks your code with ESLint, so add linting to your pipeline as its own step.' },
    { point: 'Images at any quality other than 75 change without warning, unless you list the qualities you use.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['nextjs'],
  product: 'Next.js',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free (open source)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Next.js 15 apps moving to 16.5, with npm (December 2026). The commands also work with pnpm, yarn and bun in their own form',
  roles: [{ role: 'Write access to the app’s Git repository' }, { role: 'Permission to deploy it' }],
  prerequisites: [
    { item: 'A Next.js 15 app in Git that builds today.' },
    { item: 'Node.js 20.9 or later everywhere the app is built or run, including your pipeline and Docker image.' },
    { item: 'TypeScript 5.1 or later, if you use TypeScript.' },
    { item: 'A test site to deploy to first.' },
  ],
  blastRadius: 'One app. Nothing changes for visitors until you deploy the branch.',
  productionWarning: 'Deploy to a test site before production. If your app uses the experimental ppr setting, stop: Next.js says to stay on the version you have for now.',
  sceneSlug: 'guide-nextjs-16',
  variables: [{ key: 'branch', label: 'Branch name', default: 'next-16', pattern: '^[A-Za-z0-9._/-]+$' }],
  steps: [
    {
      key: 'prepare',
      title: 'Update to the last version 15 on a branch',
      diagramFocus: ['v15'],
      why: 'Starting from the newest version 15 keeps the two jobs apart. If something breaks now, version 16 isn’t the cause.',
      cli: { tool: 'other', code: 'node -v\ngit switch -c {{branch}}\nnpm install next@15 eslint-config-next@15\nnpm run build\ngit commit -am "Next.js 15: latest release"' },
      watchOut: 'Leave out eslint-config-next if you don’t use it. Deploy this version by itself if you can’t finish the upgrade soon, because it has the latest security fixes.',
      verify: { shell: 'bash', code: 'npx next --version\ngit status --short', expected: 'Next.js v15.5 with the newest patch, a build that works, and nothing uncommitted.' },
      rollback: 'git switch back to your main branch. It hasn’t changed.',
      sources: [S.policy, S.v16],
    },
    {
      key: 'install',
      title: 'Install Next.js 16',
      diagramFocus: ['v15', 'v16'],
      why: 'Next.js, React and their TypeScript types need to move together.',
      cli: { tool: 'other', code: 'npm install next@16 react@latest react-dom@latest\nnpm install -D eslint-config-next@16 @types/react@latest @types/react-dom@latest' },
      watchOut: 'eslint-config-next 16 needs ESLint 9 or later. There’s also an all-in-one command, npx @next/codemod upgrade. If you use it, untick cache-components-instant-false. It’s ticked by default, and is applied without asking in a pipeline or by a coding agent. It’s only for apps that turn on Cache Components.',
      verify: { shell: 'bash', code: 'npx next --version', expected: 'Next.js v16.' },
      rollback: 'git restore package.json package-lock.json && npm ci',
      sources: [S.v16, S.codemods],
    },
    {
      key: 'codemods',
      title: 'Run the three automatic fixes',
      diagramFocus: ['codemods', 'v16'],
      why: 'Next.js provides small programs, called codemods, that rewrite your code. These rename middleware to proxy, make cookies, headers, params and searchParams asynchronous, and replace next lint, which has been removed.',
      cli: { tool: 'other', code: 'git add -A && git commit -m "Install Next.js 16"\nnpx @next/codemod@latest middleware-to-proxy .\nnpx @next/codemod@latest next-async-request-api . --force\nnpx @next/codemod@latest next-lint-to-eslint-cli . --force\ngit diff\ngrep -rnE "@next-codemod-error|UnsafeUnwrapped" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" --exclude-dir=node_modules --exclude-dir=.next .' },
      watchOut: 'proxy always runs on Node.js. If your middleware needs the edge runtime, undo that change and keep the middleware file, which still works. The --force option lets the second and third run while the first one’s changes are uncommitted.',
      verify: { expected: 'You’ve read the diff, and grep finds nothing. Anything it does find is a place you need to finish by hand.' },
      rollback: 'git reset --hard && git clean -fd app src proxy.ts',
      sources: [S.codemods, S.v16],
    },
    {
      key: 'build',
      title: 'Build, and fix what it reports',
      diagramFocus: ['v16', 'build'],
      why: 'Most breaking changes stop the build with a clear message. Fix one, build again, and repeat.',
      portal: {
        settings: [
          { setting: '“webpack config and no turbopack config”', value: 'Remove the webpack setting if you don’t need it, or move it to turbopack. To keep webpack, use next build --webpack' },
          { setting: '“missing a matching page or default.tsx”', value: 'Add a default.tsx to that parallel route (the @folder) that returns null or calls notFound()' },
          { setting: '“Expected 2 arguments, but got 1” on revalidateTag', value: 'Add a second argument: revalidateTag(\'posts\', \'max\'). To show a user their own change at once, use updateTag in a Server Action' },
          { setting: '“instant requires cacheComponents”', value: 'Remove the instant lines that the all-in-one upgrade tool added' },
          { setting: 'Module not found: ~something, in Sass', value: 'Remove the ~ from the import' },
        ],
      },
      cli: { tool: 'other', code: 'npm run build\nnpm run lint' },
      watchOut: 'Remove settings that no longer exist from next.config: eslint, amp, serverRuntimeConfig and publicRuntimeConfig. Use environment variables for the last two. The new lint rules are stricter, so code that passed before may now fail.',
      verify: { expected: 'The build finishes, and lint has no errors.' },
      rollback: 'git restore the file you changed.',
      sources: [S.v16],
    },
    {
      key: 'silent',
      title: 'Check the changes that don’t cause errors',
      diagramFocus: ['v16', 'checks'],
      why: 'These defaults changed too, but the build won’t tell you.',
      portal: {
        settings: [
          { setting: 'Image quality', value: 'Only 75 is allowed now. If you use others, list them: images: { qualities: [75, 90] }' },
          { setting: 'Local images with ?v=1 in the address', value: 'Add them to images.localPatterns, with the search value' },
          { setting: 'Images from private IP addresses', value: 'Blocked. Only allow them on a private network' },
          { setting: 'Image cache', value: 'Kept for at least 4 hours, up from 60 seconds' },
          { setting: 'Smooth scrolling', value: 'If your CSS sets it, add data-scroll-behavior="smooth" to the html tag to keep page changes instant' },
          { setting: 'Linting in your pipeline', value: 'next build no longer does it. Add npm run lint as its own step' },
        ],
      },
      cli: { tool: 'other', code: 'grep -rnE "quality=|next/legacy/image" --include="*.tsx" --include="*.jsx" app src components 2>/dev/null\nnpm start' },
      watchOut: 'Test sign-in, redirects and anything else your middleware did. Open pages that use parallel routes directly by their address, not only by clicking through to them.',
      verify: { expected: 'Images look right, sign-in and redirects work, and the server log has no new errors.' },
      rollback: 'Undo the setting you changed, or go back to version 15 as the next step shows.',
      sources: [S.v16],
    },
    {
      key: 'deploy',
      title: 'Deploy, and know how to go back',
      diagramFocus: ['checks', 'live'],
      why: 'Version 16 doesn’t change your data, so going back means deploying the previous version again.',
      cli: { tool: 'other', code: 'git add -A && git commit -m "Next.js 16"\ngit push -u origin {{branch}}\n\n# only if you need to go back after merging\n# git revert -m 1 <merge commit>\n# npm ci && rm -rf .next && npm run build' },
      watchOut: 'Update the Node.js version in your Dockerfile and pipeline first if it’s older than 20.9. When you go back, delete .next and install again, so nothing from version 16 is left behind. Use git revert without -m 1 if you squash your merges.',
      verify: { expected: 'The test site works, then production does, with no rise in errors.' },
      rollback: 'Redeploy the last version 15 build, or revert the merge and deploy again.',
      sources: [S.v16],
    },
  ],
  finalChecks: 'npx next --version says 16 in the live build, next build and lint both pass in your pipeline, images and sign-in work, and no @next-codemod-error comments are left.',
  teardown: 'After a week or so without problems, delete the {{branch}} branch.',
  related: {
    tools: ['dockerfile-generator', 'cicd-pipeline-generator', 'systemd-unit-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['nodejs-to-26-lts', 'docker-compose-ubuntu', 'github-actions-pull-only-deploy'],
  },
  nextSteps: [
    { label: 'Move a Node.js app to Node.js 26 LTS', href: '/guides/nodejs-to-26-lts' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Next.js 15 support end?', answer: 'On 31 January 2027. The Next.js team extended it from 21 October 2026, so many pages still show the old date. After that, version 15 gets no more security fixes.' },
    { question: 'Do I have to switch from webpack to Turbopack?', answer: 'No. Add --webpack to your build command to keep using webpack. Next.js recommends Turbopack, so treat it as a way to finish the upgrade first and switch later.' },
    { question: 'Do I have to rename middleware to proxy?', answer: 'Not yet. The old name still works but is deprecated. Keep it if you need the edge runtime, which proxy doesn’t support.' },
    { question: 'Should I turn on Cache Components at the same time?', answer: 'No. It’s optional, and it changes how pages load their data. Finish the upgrade, then look at it as its own project.' },
    { question: 'Can I go straight from Next.js 14 to 16?', answer: 'It’s easier in two steps. Version 15 still runs the old synchronous cookies and params code, so you can fix it while the app works. Version 16 doesn’t.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 3, batch I) under the label-to-source check. Run here on a sample app from 15.5.31 to 16.5.3 with Node.js 22 and npm: the codemods, the webpack, default.tsx, revalidateTag and instant build errors with their fixes, lint, image quality 90 returning 400, a header set by proxy.ts, and going back to 15. Not run: the Sass, local image, private IP and scroll changes, and a deploy. The upgrade tool’s defaults come from its source (16.6.0-canary.30) as well as our run. Ours, not Next.js’s: updating to the last 15 first, the order of the steps, the grep commands, the rollback commands, the advice on Next.js 14, and the teardown timing. Review again soon after 31 January 2027.',
}
