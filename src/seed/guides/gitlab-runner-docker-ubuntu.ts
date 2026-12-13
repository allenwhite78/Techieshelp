/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 4, guide 3: a self-managed GitLab Runner
 * on Ubuntu with the Docker executor, registered with a runner authentication token, and a first tagged pipeline.
 * Sources checked 13 Dec 2026:
 * - Install GitLab Runner using the official repositories: download script.deb.sh, inspect it, run it, apt install
 *   gitlab-runner; the gitlab-runner-helper-images package must match a pinned runner version.
 * - Register a runner: runner authentication tokens start glrt-; non-interactive example with --url, --token
 *   "$RUNNER_TOKEN", --executor docker, --docker-image alpine:latest; registration tokens deprecated, removal in 20.0.
 * - Runner scopes: Settings > CI/CD > Runners > Create project runner, tags or Run untagged jobs; the token shows in the
 *   UI only for a short time during registration.
 * - Commands: list, verify (can connect to GitLab), status (exit code), unregister --name / --all-runners; root config
 *   at /etc/gitlab-runner/config.toml.
 * - Security: privileged containers not advised (all root capabilities of the host); shell executor high risk; anyone
 *   with Developer role could compromise the runner host; shared non-ephemeral runners at greater risk.
 * - CI/CD quick start: a three-stage example; Build > Pipelines. CI/CD YAML: tags select a runner.
 * Run here: the .gitlab-ci.yml parses as YAML. Not run here: GitLab Runner (its package repository isn't reachable from
 * this workspace) or a GitLab instance.
 */
import type { GuideSeed } from '.'

const GL = 'https://docs.gitlab.com'
const S = {
  install: { title: 'Install GitLab Runner using the official repositories', url: `${GL}/runner/install/linux-repository/` },
  register: { title: 'Registering runners', url: `${GL}/runner/register/` },
  scopes: { title: 'Manage runners: project runners', url: `${GL}/ci/runners/runners_scope/` },
  commands: { title: 'GitLab Runner commands', url: `${GL}/runner/commands/` },
  security: { title: 'Security for self-managed runners', url: `${GL}/runner/security/` },
  quick: { title: 'Tutorial: create and run your first GitLab CI/CD pipeline', url: `${GL}/ci/quick_start/` },
  yaml: { title: 'CI/CD YAML syntax reference', url: `${GL}/ci/yaml/` },
  variables: { title: 'GitLab CI/CD variables', url: `${GL}/ci/variables/` },
  docker: { title: 'Docker executor', url: `${GL}/runner/executors/docker/` },
}

const INSTALL = `curl -L "https://packages.gitlab.com/install/repositories/runner/gitlab-runner/script.deb.sh" -o script.deb.sh
less script.deb.sh   # read it before running it
sudo bash script.deb.sh
sudo apt install gitlab-runner`

const REGISTER = `read -rsp "Runner authentication token (glrt-…): " RUNNER_TOKEN; echo
sudo gitlab-runner register --non-interactive \\
  --url "{{gitlabUrl}}" \\
  --token "$RUNNER_TOKEN" \\
  --executor "docker" \\
  --docker-image alpine:latest \\
  --description "{{runnerName}}"
unset RUNNER_TOKEN`

const PIPELINE = `default:
  tags:
    - {{runnerTag}}
  image: alpine:latest

stages:
  - build
  - test

build-job:
  stage: build
  script:
    - echo "Building $CI_PROJECT_NAME at $CI_COMMIT_SHORT_SHA"
    - mkdir -p dist && date > dist/built-at.txt
  artifacts:
    paths:
      - dist/

test-job:
  stage: test
  script:
    - test -f dist/built-at.txt
    - echo "Tests passed"`

export const gitlabRunnerDockerUbuntu: GuideSeed = {
  slug: 'gitlab-runner-docker-ubuntu',
  title: 'GitLab Runner on Ubuntu with the Docker executor',
  summary: 'Install GitLab Runner from GitLab’s package repository on an Ubuntu server with Docker. Create a project runner with a tag, and register it with its authentication token typed at a hidden prompt. Keep jobs in unprivileged containers, then run a first two-stage pipeline that only this runner picks up.',
  outcome: 'By the end your project’s pipelines run on your own Ubuntu server, each job in a fresh unprivileged container, picked up only when the job carries your runner’s tag.',
  inShort: 'Add GitLab’s repository with script.deb.sh (read it first) and apt install gitlab-runner. In the project, Settings → CI/CD → Runners → Create project runner with a tag, then copy the glrt- token. Run gitlab-runner register --non-interactive with --url, the token from a hidden prompt, --executor docker and --docker-image alpine:latest. Don’t turn on privileged mode. Add a .gitlab-ci.yml whose jobs carry the tag, and check them under Build → Pipelines.',
  keyPoints: [
    { point: 'Register with a runner authentication token (glrt-…). Registration tokens are deprecated and due to be removed in GitLab 20.0.' },
    { point: 'The token shows only briefly when you create the runner, and it lets anything that holds it pick up your jobs. Type it at a prompt; don’t put it in scripts or tickets.' },
    { point: 'Use the Docker executor, not the shell executor: shell jobs run directly on the host with the runner user’s rights.' },
    { point: 'Don’t enable privileged mode: a privileged container has all the root capabilities of the host.' },
    { point: 'Anyone who can push to a project that uses the runner can run code on it, so keep a runner to projects and people you trust.' },
  ],
  guideType: 'deploy',
  category: 'linux-devops',
  vendors: ['gitlab', 'canonical'],
  product: 'GitLab Runner',
  difficulty: 'intermediate',
  timeMinutes: 30,
  costNote: 'Free (GitLab Runner is open source); you pay only for the server it runs on',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'GitLab Runner 19.x with GitLab.com or GitLab Self-Managed 19.x, Docker Engine 29 on Ubuntu Server 22.04, 24.04 and 26.04 LTS (December 2026)',
  licences: 'None.',
  roles: [{ role: 'Maintainer (or Owner) on the GitLab project, to create a project runner' }, { role: 'sudo on the Ubuntu server' }],
  prerequisites: [
    { item: 'An Ubuntu server with Docker Engine installed (see the Docker guide), used only as a build runner.' },
    { item: 'Outbound HTTPS from the server to {{gitlabUrl}}; the runner polls GitLab, so no inbound ports are needed.' },
  ],
  blastRadius: 'Installs the gitlab-runner package and service on {{runnerHost}} and registers one runner with one GitLab project. Jobs run in containers on that server.',
  productionWarning: 'Don’t run this runner on a server that holds anything else of value: anyone who can push to the project can run code on it. Keep it as a dedicated build machine.',
  sceneSlug: 'guide-gitlab-runner',
  variables: [
    { key: 'gitlabUrl', label: 'GitLab URL', default: 'https://gitlab.com/', pattern: '^https://[^\\s]+$' },
    { key: 'runnerHost', label: 'Runner server name', default: 'ci01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'runnerName', label: 'Runner description', default: 'ci01-docker', pattern: '^[A-Za-z0-9._-]{1,60}$' },
    { key: 'runnerTag', label: 'Runner tag', default: 'ubuntu-docker', pattern: '^[a-z0-9._-]{1,40}$' },
  ],
  steps: [
    {
      key: 'install',
      title: 'Install GitLab Runner from GitLab’s repository',
      diagramFocus: ['runner'],
      why: 'GitLab’s package repository gives you signed packages and updates through apt. GitLab’s own instructions say to download the repository script and read it before running it.',
      cli: { tool: 'other', code: INSTALL },
      watchOut: 'If you pin a runner version with apt, install the gitlab-runner-helper-images package at the same version too; with the latest version apt handles it.',
      verify: { shell: 'bash', code: 'gitlab-runner --version | head -1\nsudo gitlab-runner status; echo "exit $?"', expected: 'A Version line, and a status saying the service is running with exit 0.' },
      rollback: 'sudo apt remove gitlab-runner, and remove the GitLab Runner source the script added under /etc/apt/sources.list.d/.',
      sources: [S.install, S.commands],
    },
    {
      key: 'create',
      title: 'Create a project runner with a tag',
      diagramFocus: ['gitlab'],
      why: 'A project runner serves one project, which keeps its blast radius small. The tag lets jobs choose this runner, and leaving “Run untagged jobs” off means only jobs that ask for it land here.',
      portal: {
        breadcrumb: [{ item: 'Your project' }, { item: 'Settings' }, { item: 'CI/CD' }, { item: 'Runners' }, { item: 'Create project runner' }],
        settings: [
          { setting: 'Operating system', value: 'Linux' },
          { setting: 'Tags', value: '{{runnerTag}}' },
          { setting: 'Run untagged jobs', value: 'Off' },
          { setting: 'Runner description', value: '{{runnerName}}' },
          { setting: 'Create runner', value: 'Click it, then copy the glrt- token into your password manager' },
        ],
      },
      watchOut: 'The token is only shown briefly during registration. If you lose it before registering, delete the runner and create a new one.',
      verify: { expected: 'The runner appears under Assigned project runners as never contacted.' },
      rollback: 'Delete the runner from Settings → CI/CD → Runners.',
      sources: [S.scopes, S.register],
    },
    {
      key: 'register',
      title: 'Register it with the Docker executor',
      diagramFocus: ['runner', 'gitlab'],
      why: 'This is GitLab’s non-interactive registration with the token from a hidden prompt, so it never lands in your shell history. The Docker executor runs every job in a new container from the job’s image (alpine:latest by default).',
      cli: { tool: 'other', code: REGISTER },
      watchOut: 'Check that [runners.docker] in /etc/gitlab-runner/config.toml has privileged = false: privileged mode disables container security mechanisms and can lead to container breakout. If a project needs to build container images, use a separate, dedicated runner for that rather than loosening this one.',
      verify: { shell: 'bash', code: 'sudo gitlab-runner list\nsudo gitlab-runner verify', expected: 'The runner listed with the docker executor, and verify reporting that it can connect to GitLab. In GitLab it shows as online.' },
      rollback: 'sudo gitlab-runner unregister --name {{runnerName}}, then delete it in GitLab.',
      sources: [S.register, S.commands, S.docker, S.security],
    },
    {
      key: 'pipeline',
      title: 'Run a first pipeline on the runner',
      diagramFocus: ['gitlab', 'runner', 'job'],
      why: 'default: tags sends every job to the runner with {{runnerTag}}, and image sets the container. The build job saves an artifact and the test job checks it, so you see both stages and artifact passing work.',
      cli: { tool: 'other', code: `cat > .gitlab-ci.yml <<'EOF'\n${PIPELINE}\nEOF\ngit add .gitlab-ci.yml && git commit -m "Add first pipeline" && git push` },
      watchOut: 'Put secrets in CI/CD variables (Settings → CI/CD → Variables), never in .gitlab-ci.yml, which everyone with repository access can read. Protected variables only reach pipelines on protected branches or tags; masking hides values in job logs but isn’t a guarantee against a malicious job.',
      verify: { expected: 'Build → Pipelines shows the pipeline passed, with both jobs run by {{runnerName}} (the job log’s first lines name the runner).' },
      rollback: 'git rm .gitlab-ci.yml and push.',
      sources: [S.quick, S.yaml, S.variables],
    },
    {
      key: 'operate',
      title: 'Keep the runner patched and contained',
      diagramFocus: ['runner'],
      why: 'Jobs run code from everyone who can push to the project. Keeping the runner updated, unprivileged and limited to one project is GitLab’s security guidance in practice.',
      cli: { tool: 'other', code: 'sudo apt update && sudo apt install --only-upgrade gitlab-runner\nsudo gitlab-runner status\ndocker system df' },
      watchOut: 'Old job images and volumes fill the disk over time: check docker system df and prune on a schedule. Before adding another project to this runner, check who can push to it.',
      verify: { expected: 'The service running on the latest 19.x, and enough free disk.' },
      rollback: 'sudo apt install gitlab-runner=<previous version> (with the matching gitlab-runner-helper-images version).',
      sources: [S.security, S.install],
    },
  ],
  finalChecks: 'The runner is online in GitLab and locked to one project with the {{runnerTag}} tag. A pipeline passes on it. config.toml has privileged = false, and the token isn’t in any script or history.',
  teardown: 'sudo gitlab-runner unregister --all-runners, delete the runner in GitLab, then sudo apt purge gitlab-runner and remove its apt source.',
  related: {
    tools: ['cicd-pipeline-generator', 'dockerfile-generator', 'secrets-scanner', 'json-yaml-formatter'],
    walkthroughs: ['container-build-deploy', 'gitops-reconcile-loop'],
    articles: ['secure-cicd-pipelines-github-actions-azure-devops', 'finding-secrets-in-code-and-logs'],
    cheatSheets: ['git', 'docker'],
    guides: ['docker-compose-ubuntu', 'github-actions-pull-only-deploy', 'terraform-s3-remote-state'],
  },
  nextSteps: [
    { label: 'Secure CI/CD pipelines', href: '/articles/secure-cicd-pipelines-github-actions-azure-devops' },
    { label: 'CI/CD pipeline generator', href: '/apps/cicd-pipeline-generator' },
    { label: 'GitHub Actions pull-only deploy', href: '/guides/github-actions-pull-only-deploy' },
  ],
  faqs: [
    { question: 'Should I use a registration token or an authentication token?', answer: 'An authentication token (glrt-…), created with the runner in GitLab. Registration tokens are deprecated and scheduled for removal in GitLab 20.0.' },
    { question: 'Does the runner need inbound ports?', answer: 'No. The runner connects out to GitLab to ask for jobs, so it only needs outbound HTTPS.' },
    { question: 'Why not the shell executor?', answer: 'Shell jobs run directly on the server with the runner user’s permissions and can reach other projects’ files there. GitLab rates it high risk; use it only for builds you fully trust.' },
    { question: 'Can I build Docker images on this runner?', answer: 'Not without loosening it: building images usually needs privileged mode or the host’s Docker socket. Use a separate runner dedicated to image builds, or a daemonless builder.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 4) from GitLab’s runner install, registration, scope, commands and security pages and the CI/CD quick start and YAML reference. The pipeline is our own two-stage example with a default tag; it parses as YAML here. Not run here: GitLab Runner (packages.gitlab.com isn’t reachable from this workspace) or a GitLab instance.',
}
