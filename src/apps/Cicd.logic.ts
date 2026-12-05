/** CI/CD pipeline YAML for GitHub Actions and Azure Pipelines. Pure functions. */

export type Stack = 'node' | 'dotnet' | 'python' | 'go' | 'docker' | 'terraform'
export type Platform = 'github' | 'azure'
export type Inputs = { platform: Platform; stack: Stack; version: string; branch: string; lint: boolean; test: boolean; cache: boolean; deploy: boolean; approvals: boolean; image: string; workdir: string }

export const VERSIONS: Record<Stack, string> = { node: '22', dotnet: '8.0.x', python: '3.12', go: '1.23', docker: '', terraform: '1.9.x' }
export const DEFAULTS: Inputs = { platform: 'github', stack: 'node', version: VERSIONS.node, branch: 'main', lint: true, test: true, cache: true, deploy: true, approvals: true, image: 'ghcr.io/contoso/app', workdir: '.' }

/** Build and test commands per stack. */
const STEPS: Record<Stack, { install: string; lint: string; test: string; build: string }> = {
  node: { install: 'npm ci', lint: 'npm run lint', test: 'npm test', build: 'npm run build' },
  dotnet: { install: 'dotnet restore', lint: 'dotnet format --verify-no-changes', test: 'dotnet test --no-restore --configuration Release', build: 'dotnet publish --no-restore --configuration Release --output ./publish' },
  python: { install: 'python -m pip install --upgrade pip && pip install -r requirements.txt', lint: 'pip install ruff && ruff check .', test: 'pip install pytest && pytest', build: 'python -m pip wheel . -w dist' },
  go: { install: 'go mod download', lint: 'go vet ./...', test: 'go test ./... -race', build: 'go build -o bin/app ./...' },
  docker: { install: '', lint: 'docker run --rm -i hadolint/hadolint < Dockerfile', test: '', build: '' },
  terraform: { install: 'terraform init -input=false', lint: 'terraform fmt -check -recursive && terraform validate', test: '', build: 'terraform plan -input=false -out=tfplan' },
}

export function check(i: Inputs): { field: keyof Inputs; msg: string }[] {
  const out: { field: keyof Inputs; msg: string }[] = []
  if (!/^[\w./-]+$/.test(i.branch)) out.push({ field: 'branch', msg: 'Branch names are letters, numbers and / . - _' })
  if (i.stack !== 'docker' && !/^[\w.x*-]+$/.test(i.version)) out.push({ field: 'version', msg: 'Enter a version such as 22, 8.0.x or 3.12' })
  if (i.stack === 'docker' && !/^[a-z0-9.-]+(?::\d+)?(\/[a-z0-9._-]+)+$/.test(i.image)) out.push({ field: 'image', msg: 'Use registry/owner/name, e.g. ghcr.io/contoso/app' })
  if (!/^[\w./-]+$/.test(i.workdir)) out.push({ field: 'workdir', msg: 'A relative folder such as . or src/api' })
  return out
}

function ghSetup(i: Inputs): string[] {
  const c = i.cache
  switch (i.stack) {
    case 'node': return ['      - uses: actions/setup-node@v4', '        with:', `          node-version: '${i.version}'`, ...(c ? ["          cache: npm"] : [])]
    case 'dotnet': return ['      - uses: actions/setup-dotnet@v4', '        with:', `          dotnet-version: '${i.version}'`, ...(c ? ['          cache: true', '          cache-dependency-path: "**/packages.lock.json"'] : [])]
    case 'python': return ['      - uses: actions/setup-python@v5', '        with:', `          python-version: '${i.version}'`, ...(c ? ['          cache: pip'] : [])]
    case 'go': return ['      - uses: actions/setup-go@v5', '        with:', `          go-version: '${i.version}'`, ...(c ? ['          cache: true'] : [])]
    case 'terraform': return ['      - uses: hashicorp/setup-terraform@v3', '        with:', `          terraform_version: '${i.version}'`]
    case 'docker': return ['      - uses: docker/setup-buildx-action@v3']
  }
}

const run = (name: string, cmd: string) => (cmd ? [`      - name: ${name}`, `        run: ${cmd}`] : [])

export function github(i: Inputs): string {
  const s = STEPS[i.stack]
  const wd = i.workdir !== '.' ? ['    defaults:', '      run:', `        working-directory: ${i.workdir}`] : []
  const ci = [
    'jobs:',
    '  build:',
    '    runs-on: ubuntu-latest',
    ...wd,
    ...(i.stack === 'docker' ? ['    permissions:', '      contents: read', '      packages: write'] : []),
    '    steps:',
    '      - uses: actions/checkout@v4',
    ...ghSetup(i),
    ...run('Install dependencies', s.install),
    ...(i.lint ? run('Lint', s.lint) : []),
    ...(i.test ? run('Test', s.test) : []),
    ...(i.stack === 'docker' ? [
      '      - uses: docker/login-action@v3',
      `        if: github.event_name == 'push'`,
      '        with:',
      '          registry: ghcr.io',
      '          username: ${{ github.actor }}',
      '          password: ${{ secrets.GITHUB_TOKEN }}',
      '      - uses: docker/build-push-action@v6',
      '        with:',
      `          context: ${i.workdir}`,
      "          push: ${{ github.event_name == 'push' }}",
      `          tags: ${i.image}:\${{ github.sha }},${i.image}:latest`,
      ...(i.cache ? ['          cache-from: type=gha', '          cache-to: type=gha,mode=max'] : []),
    ] : run('Build', s.build)),
    ...(i.deploy && i.stack !== 'docker' && i.stack !== 'terraform' ? ['      - uses: actions/upload-artifact@v4', '        with:', '          name: app', `          path: ${artifactPath(i)}`] : []),
  ]
  const deploy = i.deploy ? deployJobsGh(i) : []
  return [
    `name: ${i.stack === 'terraform' ? 'Terraform' : 'CI'}`,
    '',
    'on:',
    '  push:',
    `    branches: [${i.branch}]`,
    '  pull_request:',
    `    branches: [${i.branch}]`,
    '',
    'permissions:',
    '  contents: read',
    '',
    'concurrency:',
    '  group: ${{ github.workflow }}-${{ github.ref }}',
    '  cancel-in-progress: true',
    '',
    ...ci,
    ...deploy,
    '',
  ].join('\n')
}

function artifactPath(i: Inputs) {
  return { node: 'dist/', dotnet: 'publish/', python: 'dist/', go: 'bin/', docker: '', terraform: '' }[i.stack]
}

function deployJobsGh(i: Inputs): string[] {
  const env = (name: string, needs: string) => [
    '',
    `  deploy-${name}:`,
    `    needs: ${needs}`,
    `    if: github.ref == 'refs/heads/${i.branch}' && github.event_name == 'push'`,
    '    runs-on: ubuntu-latest',
    `    environment: ${name}`,
    ...(i.stack === 'terraform' ? ['    permissions:', '      contents: read', '      id-token: write'] : []),
    '    steps:',
    ...(i.stack === 'terraform'
      ? ['      - uses: actions/checkout@v4', ...ghSetup(i), '      - run: terraform init -input=false', `        working-directory: ${i.workdir}`, `      - run: terraform apply -input=false -auto-approve -var-file=${name}.tfvars`, `        working-directory: ${i.workdir}`]
      : i.stack === 'docker'
        ? [`      - run: echo "Deploy ${i.image}:\${{ github.sha }} to ${name} (e.g. az containerapp update --image ...)"`]
        : ['      - uses: actions/download-artifact@v4', '        with:', '          name: app', `      - run: echo "Deploy to ${name} here (e.g. azure/webapps-deploy, aws s3 sync, scp)"`]),
  ]
  return [...env('staging', 'build'), ...env('production', 'deploy-staging')]
}

export function azure(i: Inputs): string {
  const s = STEPS[i.stack]
  const tool: Record<Stack, string[]> = {
    node: ['  - task: UseNode@1', '    inputs:', `      version: '${i.version}.x'`],
    dotnet: ['  - task: UseDotNet@2', '    inputs:', `      version: '${i.version}'`],
    python: ['  - task: UsePythonVersion@0', '    inputs:', `      versionSpec: '${i.version}'`],
    go: ['  - task: GoTool@0', '    inputs:', `      version: '${i.version.replace(/\.x$/, '')}'`],
    terraform: ['  - script: |', `      curl -fsSL https://releases.hashicorp.com/terraform/${i.version.replace('.x', '.0')}/terraform_${i.version.replace('.x', '.0')}_linux_amd64.zip -o tf.zip`, '      unzip -o tf.zip -d $(Agent.ToolsDirectory) && echo "##vso[task.prependpath]$(Agent.ToolsDirectory)"', '    displayName: Install Terraform'],
    docker: [],
  }
  const cache: Record<Stack, string[]> = {
    node: ['  - task: Cache@2', '    inputs:', '      key: \'npm | "$(Agent.OS)" | package-lock.json\'', '      path: $(npm_config_cache)', '    displayName: Cache npm'],
    dotnet: ['  - task: Cache@2', '    inputs:', '      key: \'nuget | "$(Agent.OS)" | **/packages.lock.json\'', '      path: $(NUGET_PACKAGES)', '    displayName: Cache NuGet'],
    python: ['  - task: Cache@2', '    inputs:', '      key: \'pip | "$(Agent.OS)" | requirements.txt\'', '      path: $(PIP_CACHE_DIR)', '    displayName: Cache pip'],
    go: ['  - task: Cache@2', '    inputs:', '      key: \'go | "$(Agent.OS)" | go.sum\'', '      path: $(GOMODCACHE)', '    displayName: Cache Go modules'],
    terraform: [], docker: [],
  }
  const vars: Record<Stack, string[]> = { node: ['  npm_config_cache: $(Pipeline.Workspace)/.npm'], dotnet: ['  NUGET_PACKAGES: $(Pipeline.Workspace)/.nuget/packages'], python: ['  PIP_CACHE_DIR: $(Pipeline.Workspace)/.pip'], go: ['  GOMODCACHE: $(Pipeline.Workspace)/.gomod'], terraform: [], docker: [] }
  const sc = (name: string, cmd: string) => (cmd ? [`  - script: ${cmd}`, `    displayName: ${name}`, ...(i.workdir !== '.' ? [`    workingDirectory: ${i.workdir}`] : [])] : [])
  const buildSteps = [
    ...tool[i.stack],
    ...(i.cache ? cache[i.stack] : []),
    ...sc('Install dependencies', s.install),
    ...(i.lint ? sc('Lint', s.lint) : []),
    ...(i.test ? sc('Test', s.test) : []),
    ...(i.stack === 'docker'
      ? ['  - task: Docker@2', '    inputs:', '      command: buildAndPush', '      containerRegistry: my-registry-connection', `      repository: ${i.image.split('/').slice(1).join('/')}`, `      Dockerfile: ${i.workdir}/Dockerfile`, '      tags: |', '        $(Build.SourceVersion)', '        latest']
      : sc('Build', s.build)),
    ...(i.deploy && i.stack !== 'docker' && i.stack !== 'terraform' ? ['  - publish: ' + (i.workdir === '.' ? '' : `${i.workdir}/`) + artifactPath(i), '    artifact: app'] : []),
  ]
  const stages = i.deploy
    ? [
        'stages:',
        '- stage: Build',
        '  jobs:',
        '  - job: Build',
        '    steps:',
        ...buildSteps.map((l) => `    ${l}`),
        ...['staging', 'production'].flatMap((env, k) => [
          `- stage: ${env === 'staging' ? 'Staging' : 'Production'}`,
          `  dependsOn: ${k === 0 ? 'Build' : 'Staging'}`,
          `  condition: and(succeeded(), eq(variables['Build.SourceBranch'], 'refs/heads/${i.branch}'))`,
          '  jobs:',
          `  - deployment: Deploy${env === 'staging' ? 'Staging' : 'Production'}`,
          `    environment: ${env}${i.approvals && env === 'production' ? '   # add an approval check on this environment' : ''}`,
          '    strategy:',
          '      runOnce:',
          '        deploy:',
          '          steps:',
          `          - script: echo "Deploy to ${env} here"`,
        ]),
      ]
    : ['steps:', ...buildSteps]
  return [
    'trigger:',
    '  branches:',
    `    include: [${i.branch}]`,
    'pr:',
    '  branches:',
    `    include: [${i.branch}]`,
    '',
    'pool:',
    '  vmImage: ubuntu-latest',
    '',
    ...(vars[i.stack].length && i.cache ? ['variables:', ...vars[i.stack], ''] : []),
    ...stages,
    '',
  ].join('\n')
}

export const generate = (i: Inputs) => (i.platform === 'github' ? github(i) : azure(i))
export const filename = (i: Inputs) => (i.platform === 'github' ? '.github/workflows/ci.yml' : 'azure-pipelines.yml')

export function dependabot(i: Inputs): string {
  const eco: Record<Stack, string> = { node: 'npm', dotnet: 'nuget', python: 'pip', go: 'gomod', docker: 'docker', terraform: 'terraform' }
  return ['version: 2', 'updates:', '  - package-ecosystem: github-actions', '    directory: /', '    schedule:', '      interval: weekly', `  - package-ecosystem: ${eco[i.stack]}`, `    directory: /${i.workdir === '.' ? '' : i.workdir}`, '    schedule:', '      interval: weekly', ''].join('\n')
}
