/** .gitignore building blocks for common languages, tools, editors and operating systems. */

export type Template = { key: string; label: string; group: 'Languages & frameworks' | 'Infrastructure' | 'Editors & IDEs' | 'Operating systems' | 'Safety'; rules: string[]; editor?: Record<string, Record<string, string>> }

export const TEMPLATES: Template[] = [
  { key: 'node', label: 'Node.js', group: 'Languages & frameworks', rules: ['node_modules/', 'npm-debug.log*', 'yarn-debug.log*', 'yarn-error.log*', 'pnpm-debug.log*', '.npm/', '.yarn/cache/', '.pnpm-store/', 'coverage/', '.nyc_output/', '*.tsbuildinfo', '.eslintcache'], editor: { '*.{js,jsx,ts,tsx,json}': { indent_size: '2' } } },
  { key: 'nextjs', label: 'Next.js', group: 'Languages & frameworks', rules: ['.next/', 'out/', 'next-env.d.ts', '.vercel/'] },
  { key: 'vite', label: 'React / Vite / Vue', group: 'Languages & frameworks', rules: ['dist/', 'dist-ssr/', '*.local', '.vite/'] },
  { key: 'python', label: 'Python', group: 'Languages & frameworks', rules: ['__pycache__/', '*.py[cod]', '*.egg-info/', '.eggs/', 'build/', 'dist/', '.venv/', 'venv/', 'env/', '.pytest_cache/', '.mypy_cache/', '.ruff_cache/', '.tox/', '.coverage', 'htmlcov/', '.ipynb_checkpoints/'], editor: { '*.py': { indent_size: '4' } } },
  { key: 'dotnet', label: '.NET / C#', group: 'Languages & frameworks', rules: ['bin/', 'obj/', '*.user', '*.suo', '*.rsuser', '.vs/', 'TestResults/', '*.nupkg', 'packages/', 'project.lock.json', 'artifacts/', 'appsettings.Development.json'], editor: { '*.{cs,csx}': { indent_size: '4' }, '*.{csproj,props,targets}': { indent_size: '2' } } },
  { key: 'java', label: 'Java (Maven / Gradle)', group: 'Languages & frameworks', rules: ['target/', '.gradle/', 'build/', '!gradle/wrapper/gradle-wrapper.jar', '*.class', '*.jar', '!**/src/**/*.jar', 'hs_err_pid*', '.mvn/timing.properties'], editor: { '*.java': { indent_size: '4' } } },
  { key: 'go', label: 'Go', group: 'Languages & frameworks', rules: ['*.exe', '*.exe~', '*.test', '*.out', 'go.work.sum', '/vendor/', '/bin/'], editor: { '*.go': { indent_style: 'tab' } } },
  { key: 'rust', label: 'Rust', group: 'Languages & frameworks', rules: ['target/', '**/*.rs.bk', '*.pdb'], editor: { '*.rs': { indent_size: '4' } } },
  { key: 'php', label: 'PHP / Laravel', group: 'Languages & frameworks', rules: ['vendor/', '.phpunit.result.cache', '.phpunit.cache/', 'storage/*.key', 'bootstrap/cache/*.php', 'public/storage', 'public/hot', 'Homestead.yaml'], editor: { '*.php': { indent_size: '4' } } },
  { key: 'ruby', label: 'Ruby / Rails', group: 'Languages & frameworks', rules: ['/.bundle/', '/vendor/bundle', '/log/*', '/tmp/*', '!/log/.keep', '!/tmp/.keep', '/storage/*', '/public/assets', '/coverage/', '.byebug_history'], editor: { '*.rb': { indent_size: '2' } } },
  { key: 'swift', label: 'Swift / Xcode', group: 'Languages & frameworks', rules: ['DerivedData/', 'xcuserdata/', '*.xcuserstate', '*.xcscmblueprint', '.build/', '.swiftpm/', 'Pods/', 'Carthage/Build/'] },
  { key: 'android', label: 'Android / Kotlin', group: 'Languages & frameworks', rules: ['.gradle/', 'build/', 'local.properties', '*.apk', '*.aab', '*.ap_', 'captures/', '.externalNativeBuild/', '.cxx/', '*.keystore', '*.jks'] },
  { key: 'unity', label: 'Unity', group: 'Languages & frameworks', rules: ['/[Ll]ibrary/', '/[Tt]emp/', '/[Oo]bj/', '/[Bb]uild/', '/[Bb]uilds/', '/[Ll]ogs/', '/[Uu]ser[Ss]ettings/', '/[Mm]emoryCaptures/', '*.csproj', '*.sln', '*.pidb', '*.booproj'] },
  { key: 'powershell', label: 'PowerShell', group: 'Languages & frameworks', rules: ['*.ps1xml.bak', 'TestResults.xml', 'out/'], editor: { '*.{ps1,psm1,psd1}': { indent_size: '4', end_of_line: 'crlf', charset: 'utf-8-bom' } } },

  { key: 'terraform', label: 'Terraform', group: 'Infrastructure', rules: ['.terraform/', '*.tfstate', '*.tfstate.*', 'crash.log', 'crash.*.log', '*.tfvars', '*.tfvars.json', '!example.tfvars', 'override.tf', 'override.tf.json', '*_override.tf', '*_override.tf.json', '.terraformrc', 'terraform.rc', '*.tfplan'], editor: { '*.{tf,tfvars,hcl}': { indent_size: '2' } } },
  { key: 'bicep', label: 'Bicep / ARM', group: 'Infrastructure', rules: ['*.parameters.local.json', '*.bicepparam.local', 'bin/'] },
  { key: 'ansible', label: 'Ansible', group: 'Infrastructure', rules: ['*.retry', '.vault_pass*', 'vault-password*', 'collections/ansible_collections/', 'roles/*/files/secrets/'] },
  { key: 'docker', label: 'Docker', group: 'Infrastructure', rules: ['.docker/', 'docker-compose.override.yml'] },
  { key: 'k8s', label: 'Kubernetes / Helm', group: 'Infrastructure', rules: ['charts/*.tgz', 'kubeconfig*', '*.kubeconfig', '.kube/'] },

  { key: 'vscode', label: 'VS Code', group: 'Editors & IDEs', rules: ['.vscode/*', '!.vscode/settings.json', '!.vscode/tasks.json', '!.vscode/launch.json', '!.vscode/extensions.json', '*.code-workspace', '.history/'] },
  { key: 'jetbrains', label: 'JetBrains (IntelliJ, Rider, PyCharm)', group: 'Editors & IDEs', rules: ['.idea/', '*.iml', '*.iws', 'out/', '.fleet/'] },
  { key: 'visualstudio', label: 'Visual Studio', group: 'Editors & IDEs', rules: ['.vs/', '*.suo', '*.user', '*.userosscache', '*.sln.docstates', 'ipch/', '*.VC.db', '*.VC.VC.opendb'] },
  { key: 'vim', label: 'Vim / Emacs', group: 'Editors & IDEs', rules: ['*.swp', '*.swo', '*~', '[._]*.un~', 'Session.vim', '.netrwhist', '\\#*\\#', '.\\#*'] },

  { key: 'macos', label: 'macOS', group: 'Operating systems', rules: ['.DS_Store', '.AppleDouble', '.LSOverride', '._*', '.Spotlight-V100', '.Trashes'] },
  { key: 'windows', label: 'Windows', group: 'Operating systems', rules: ['Thumbs.db', 'Thumbs.db:encryptable', 'ehthumbs.db', 'Desktop.ini', '$RECYCLE.BIN/', '*.lnk'] },
  { key: 'linux', label: 'Linux', group: 'Operating systems', rules: ['*~', '.fuse_hidden*', '.directory', '.Trash-*', '.nfs*'] },

  { key: 'secrets', label: 'Secrets and local config', group: 'Safety', rules: ['.env', '.env.*', '!.env.example', '*.pem', '*.key', '*.pfx', '*.p12', 'id_rsa*', 'id_ed25519*', '*.kdbx', 'secrets.*', '!secrets.example.*', 'credentials.json', '.aws/', 'local.settings.json'] },
  { key: 'logs', label: 'Logs and temp files', group: 'Safety', rules: ['*.log', 'logs/', 'tmp/', 'temp/', '*.tmp', '*.bak', '*.orig'] },
]

export const GROUPS = [...new Set(TEMPLATES.map((t) => t.group))]
