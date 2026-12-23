/**
 * Upgrade guide (C2 proposal round 4, batch K): move GitHub Actions jobs off the ubuntu-22.04 hosted runners.
 * Brings the /end-of-support/github-actions-runners page. Label-to-source checked (npm run guides:labels).
 * Sources checked 23 Dec 2026:
 * - runner-images issue 14254 (read through two sites that copy it): brownouts 23 and 30 Mar, 6 and 13 Apr 2027 from
 *   14:00 UTC; retired 17 Apr 2027; also Azure Pipelines.
 * - GitHub changelog 17 Sep 2026: ubuntu-26.04 generally available; ubuntu-latest moved 19 Oct to 19 Nov 2026; pin to stay.
 * - runner-images software lists for 22.04, 24.04 and 26.04, compared here line by line.
 * - GitHub Docs: choosing the runner for a job.
 * The find and replace commands were run here on sample workflows. No jobs were run on GitHub.
 */
import type { GuideSeed } from '.'

const R = 'https://github.com/actions/runner-images'
const S = {
  retire: { title: 'Ubuntu 22.04 runner images: deprecation notice, issue 14254 (GitHub)', url: `${R}/issues/14254` },
  ga: { title: 'Ubuntu 26 generally available and latest migration (GitHub Changelog)', url: 'https://github.blog/changelog/2026-09-17-ubuntu-26-generally-available-and-latest-migration/' },
  sw22: { title: 'Software on the Ubuntu 22.04 image (GitHub)', url: `${R}/blob/main/images/ubuntu/Ubuntu2204-Readme.md` },
  sw24: { title: 'Software on the Ubuntu 24.04 image (GitHub)', url: `${R}/blob/main/images/ubuntu/Ubuntu2404-Readme.md` },
  sw26: { title: 'Software on the Ubuntu 26.04 image (GitHub)', url: `${R}/blob/main/images/ubuntu/Ubuntu2604-Readme.md` },
  policy: { title: 'GitHub Actions runner images: labels and support policy (GitHub)', url: `${R}#readme` },
  runsOn: { title: 'Choosing the runner for a job (GitHub Docs)', url: 'https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/choose-the-runner-for-a-job' },
  container: { title: 'Running jobs in a container (GitHub Docs)', url: 'https://docs.github.com/en/actions/how-tos/write-workflows/choose-where-workflows-run/run-jobs-in-a-container' },
}

export const githubActionsUbuntu2204Runners: GuideSeed = {
  slug: 'github-actions-ubuntu-2204-runners',
  title: 'Move GitHub Actions off the ubuntu-22.04 runners',
  summary: 'GitHub retires its ubuntu-22.04 runners on 17 April 2027, and jobs start failing on test days from 23 March. Find every workflow that uses them, choose 24.04 or 26.04, install the tools that are no longer included, test on a branch, then switch.',
  outcome: 'By the end none of your workflows use ubuntu-22.04, each one installs the tools it needs, and your builds still run on the servers you deploy to.',
  inShort: 'GitHub removes the ubuntu-22.04 and ubuntu-22.04-arm runners on 17 April 2027. Before that, jobs that use them fail from 14:00 UTC on 23 and 30 March and 6 and 13 April. Search your workflows for the label and change it to ubuntu-24.04, the smaller step, or ubuntu-26.04. Several tools aren’t on the newer images, including Terraform, the Heroku and Vercel command lines, R and Mono, so install those in the workflow. Test on a branch first.',
  keyPoints: [
    { point: 'Retirement day is 17 April 2027. The first test failures are on 23 March.' },
    { point: 'ubuntu-latest isn’t affected: it already means Ubuntu 26.04.' },
    { point: 'Terraform isn’t on the 24.04 or 26.04 images. Add a step that installs it.' },
    { point: 'Programs compiled on a newer Ubuntu may not start on an older server.' },
    { point: 'The label appears in more places than runs-on: look in matrices, variables and shared workflows.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['github'],
  product: 'GitHub Actions',
  difficulty: 'beginner',
  timeMinutes: 60,
  costNote: 'Free. Test runs use your normal Actions minutes',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'GitHub-hosted runners: ubuntu-22.04 to ubuntu-24.04 or ubuntu-26.04 (December 2026)',
  roles: [{ role: 'Write access to each repository whose workflows you change' }],
  prerequisites: [
    { item: 'The GitHub command line (gh), signed in, if you want to search a whole organisation.' },
    { item: 'A copy of each repository.' },
    { item: 'The Ubuntu version of the servers you deploy compiled programs to.' },
  ],
  blastRadius: 'The builds, tests and deployments in each repository you change.',
  productionWarning: 'Switch your deployment workflows last. Check the new image on a build or test job first.',
  sceneSlug: 'guide-github-runners-ubuntu',
  variables: [
    { key: 'org', label: 'Your GitHub organisation', default: 'contoso-example', pattern: '^[A-Za-z0-9-]+$' },
    { key: 'target', label: 'New Ubuntu version', default: '24.04', pattern: '^(24\\.04|26\\.04)$', help: '24.04 is the smaller step. 26.04 will last longer' },
  ],
  steps: [
    {
      key: 'find',
      title: 'Find every use of ubuntu-22.04',
      diagramFocus: ['workflows'],
      why: 'The label can be in runs-on, a matrix, an input’s default value or a shared workflow in another repository.',
      cli: { tool: 'other', code: "# in one repository\ngrep -rnE 'ubuntu-22\\.04' .github\n\n# across an organisation (default branches only)\ngh search code 'ubuntu-22.04 path:.github' --owner {{org}} --limit 200" },
      watchOut: 'Look at your Actions variables too, under Settings, Secrets and variables, Actions. A workflow can take its runner from a variable, and then neither search finds it.',
      verify: { expected: 'A list of files and repositories to change.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.retire, S.runsOn],
    },
    {
      key: 'choose',
      title: 'Choose 24.04 or 26.04',
      diagramFocus: ['new'],
      why: 'Both are supported. GitHub supports two versions of Ubuntu at a time, so 24.04 will be the next to go when a newer one arrives.',
      portal: {
        settings: [
          { setting: 'Python (system)', value: '22.04 has 3.10, 24.04 has 3.12, 26.04 has 3.14' },
          { setting: 'Node.js (default)', value: '22.04 and 24.04 have 22, 26.04 has 24' },
          { setting: 'Java (default)', value: '22.04 has 11, 24.04 has 17, 26.04 has 25' },
          { setting: 'PHP', value: '22.04 has 8.1, 24.04 has 8.3, 26.04 has 8.5' },
          { setting: 'PostgreSQL', value: '22.04 has 14, 24.04 has 16, 26.04 has 18' },
          { setting: 'MySQL', value: '22.04 and 24.04 have 8.0, 26.04 has 8.4' },
          { setting: 'Helm', value: '22.04 and 24.04 have 3, 26.04 has 4' },
        ],
      },
      watchOut: 'These are the versions in December 2026, and GitHub updates the images often. If you compile programs, choose an Ubuntu version no newer than the oldest server they run on.',
      verify: { expected: 'A chosen version for each repository.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.sw22, S.sw24, S.sw26, S.policy],
    },
    {
      key: 'tools',
      title: 'Add the tools that are no longer included',
      diagramFocus: ['new', 'tools'],
      why: 'A “command not found” error is the most likely failure. Installing a tool in the workflow also fixes its version, so the next image change won’t break it.',
      portal: {
        settings: [
          { setting: 'Not on 24.04 or 26.04', value: 'Terraform, R, Mono, MSBuild, NuGet, Subversion, sbt, Leiningen, sqlcmd, SqlPackage' },
          { setting: 'Command lines not on 24.04 or 26.04', value: 'Heroku, Netlify, Vercel, OpenShift, ORAS, Alibaba Cloud' },
          { setting: 'Also not on 26.04', value: 'Pulumi, Miniconda, Mercurial, Fastlane, Julia, Newman, Lerna, Parcel' },
          { setting: 'Languages', value: 'Set the version with setup-python, setup-node or setup-java rather than using the system one' },
        ],
      },
      cli: { tool: 'other', code: "# find workflows that use the tools most people miss\ngrep -rnwE 'terraform|heroku|netlify|vercel|oc|oras|svn|sbt|nuget|msbuild|mono|sqlcmd|sqlpackage|Rscript' .github" },
      watchOut: 'On newer Ubuntu versions, pip can refuse to install into the system Python with an “externally managed environment” error. Use setup-python or a virtual environment. Tools that your scripts call won’t show up in this search.',
      verify: { expected: 'Every tool your workflows use is on the new image’s software list, or has its own install step.' },
      rollback: 'Extra install steps also work on 22.04 while it exists.',
      sources: [S.sw22, S.sw24, S.sw26],
    },
    {
      key: 'test',
      title: 'Change the label on a branch and test it',
      diagramFocus: ['workflows', 'new'],
      why: 'A branch shows you what fails without stopping anybody else’s builds.',
      cli: { tool: 'other', code: "git switch -c runners-ubuntu-{{target}}\ngrep -rlE 'ubuntu-22\\.04' .github | xargs sed -i 's/ubuntu-22\\.04/ubuntu-{{target}}/g'\ngit diff\n\ngit commit -am 'Move workflows to ubuntu-{{target}}'\ngit push -u origin runners-ubuntu-{{target}}\ngh pr create --fill" },
      watchOut: 'ubuntu-22.04-arm becomes ubuntu-{{target}}-arm, which is right. On a Mac, use sed -i \'\' instead of sed -i. Read the diff before you commit. Cache keys that don’t include the Ubuntu version can bring back files built on 22.04, so change those keys.',
      verify: { expected: 'The diff changes only runner labels, and the pull request’s checks pass. Each job’s Set up job log names the new image.' },
      rollback: 'Close the pull request and delete the branch.',
      sources: [S.runsOn, S.retire, S.policy],
    },
    {
      key: 'compiled',
      title: 'Check anything you compile',
      diagramFocus: ['new', 'servers'],
      why: 'A program built on Ubuntu 24.04 can need a newer system C library (glibc) than an older server has. The build passes, and the program then fails to start.',
      cli: { tool: 'other', code: "# on the server you deploy to\nldd --version | head -1\n\n# on the built program: the newest version listed must not be higher\nobjdump -T ./your-program | grep -oE 'GLIBC_[0-9.]+' | sort -Vu | tail -1" },
      watchOut: 'This doesn’t affect most Java, Node.js and Python code, but it does affect their compiled extensions. Containers bring their own system libraries, so they aren’t affected either.',
      verify: { expected: 'The program’s number is the same as the server’s or lower, and it starts on a test server.' },
      rollback: 'Build inside an older container on the new runner: add container: ubuntu:22.04 to the job.',
      sources: [S.container],
    },
    {
      key: 'merge',
      title: 'Merge, then watch the first real runs',
      diagramFocus: ['workflows', 'new', 'servers'],
      why: 'Scheduled, release and deployment workflows don’t run on a pull request, so the first real test comes after you merge.',
      cli: { tool: 'other', code: "gh pr merge --squash\n\n# start a workflow that has a manual trigger, then watch it\ngh workflow run YOUR-WORKFLOW.yml\ngh run watch" },
      watchOut: 'Do this before 23 March 2027. After that, the test failures and the retirement leave you little time to go back.',
      verify: { code: "grep -rnE 'ubuntu-22\\.04' .github || echo none left", shell: 'bash', expected: 'none left, and a successful run of every workflow, including the scheduled ones.' },
      rollback: 'Until 17 April 2027, revert the merge. After that, use a container: ubuntu:22.04 job on a newer runner for anything that still needs it.',
      sources: [S.retire, S.container],
    },
  ],
  finalChecks: 'Neither search finds ubuntu-22.04, every workflow has run successfully on the new image, and compiled programs start on your servers.',
  teardown: 'Delete the test branches. Once nothing uses 22.04, remove caches that were built on it.',
  related: {
    tools: ['cicd-pipeline-generator', 'dockerfile-generator'],
    walkthroughs: ['cicd-pipeline-stages'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['github-actions-pull-only-deploy'],
  },
  nextSteps: [
    { label: 'Deploy with GitHub Actions safely', href: '/guides/github-actions-pull-only-deploy' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does GitHub remove ubuntu-22.04?', answer: 'On 17 April 2027. Jobs that use it also fail from 14:00 UTC until midnight on 23 March, 30 March, 6 April and 13 April 2027, as a warning.' },
    { question: 'I use ubuntu-latest. Do I need to do anything?', answer: 'Not for this. ubuntu-latest moved from 24.04 to 26.04 between 19 October and 19 November 2026. If that broke a job, use ubuntu-24.04 for it.' },
    { question: 'Does this affect self-hosted runners?', answer: 'No. You choose the operating system on those. Ubuntu 22.04 itself leaves standard support in 2027, though, so plan their upgrade too.' },
    { question: 'Does it affect Azure Pipelines?', answer: 'Yes. Azure Pipelines uses the same images and the same retirement date. Change vmImage in your pipeline files.' },
    { question: 'Can I keep building on Ubuntu 22.04?', answer: 'Yes, in a container. Run the job on ubuntu-24.04 and add container: ubuntu:22.04. That image is almost empty, so install what you need.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 23 Dec 2026 by build chat 2 (C2 proposal round 4, batch K) under the label-to-source check. The find, replace and glibc commands were run here on sample files; no jobs were run on GitHub, and gh search code wasn’t tried across an organisation. Issue 14254 couldn’t be opened from here, so its dates were read on two sites that copy it: open it at the next review. Tool lists come from comparing the three images’ published software lists on 23 Dec 2026, and they change weekly. Ours, not GitHub’s: the order of steps, the glibc check, the pip warning, the cache key advice, Actions variables, and using an older container as a way back.',
}
