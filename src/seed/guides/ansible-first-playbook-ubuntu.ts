/**
 * Linux and self-hosting wave (content plan order 5, G7 pulled forward), batch 4, guide 1: Ansible from a control node,
 * an inventory, a ping test, and a first playbook that patches Ubuntu servers one at a time with a dry run first.
 * Sources checked 13 Dec 2026:
 * - Ansible installation guide: pipx install --include-deps ansible (or pip --user); control node is nearly any UNIX-like
 *   machine with Python; Windows without WSL isn't supported as a control node.
 * - Getting started, inventory: INI and YAML examples, ansible-inventory -i inventory.ini --list, ansible myhosts -m ping.
 * - Getting started, playbook: ansible-playbook -i inventory.ini playbook.yaml.
 * - Check mode and diff: --check makes no changes and modules that support it report what they would change; modules
 *   without support report nothing; --diff shows before/after; diff can expose sensitive data.
 * - ansible-doc ansible.builtin.apt (ansible-core 2.22.1): update_cache, cache_valid_time (sets update_cache), upgrade
 *   safe (aptitude safe-upgrade, apt-get fallback), autoremove, state present. ansible-doc ansible.builtin.reboot: msg,
 *   reboot_timeout.
 * Run here (ansible-core 2.22.1): ansible-inventory --list, the ping module, --syntax-check, and the playbook in
 * --check --diff against this Ubuntu 24.04 workspace as a local host. Finding: the apt module's check mode needs
 * python3-apt for the target's Python (the module installs it itself on a normal run); the guide says so.
 */
import type { GuideSeed } from '.'

const AD = 'https://docs.ansible.com/projects/ansible/latest'
const S = {
  install: { title: 'Installing Ansible', url: `${AD}/installation_guide/intro_installation.html` },
  inventory: { title: 'Building an inventory', url: `${AD}/getting_started/get_started_inventory.html` },
  playbook: { title: 'Creating a playbook', url: `${AD}/getting_started/get_started_playbook.html` },
  check: { title: 'Validating tasks: check mode and diff mode', url: `${AD}/playbook_guide/playbooks_checkmode.html` },
  apt: { title: 'ansible.builtin.apt module', url: `${AD}/collections/ansible/builtin/apt_module.html` },
  reboot: { title: 'ansible.builtin.reboot module', url: `${AD}/collections/ansible/builtin/reboot_module.html` },
  strategies: { title: 'Controlling playbook execution: serial', url: `${AD}/playbook_guide/playbooks_strategies.html` },
  stat: { title: 'ansible.builtin.stat module', url: `${AD}/collections/ansible/builtin/stat_module.html` },
}

const INVENTORY = `mkdir -p ~/ansible-ubuntu && cd ~/ansible-ubuntu
cat > inventory.ini <<'EOF'
[ubuntu_servers]
{{host1}} ansible_host={{host1Ip}}
{{host2}} ansible_host={{host2Ip}}

[ubuntu_servers:vars]
ansible_user={{adminUser}}
EOF
ansible-inventory -i inventory.ini --list`

const PLAYBOOK = `cat > patch.yaml <<'EOF'
- name: Patch and baseline Ubuntu servers
  hosts: ubuntu_servers
  become: true
  serial: 1
  tasks:
    - name: Install security and bug-fix updates
      ansible.builtin.apt:
        update_cache: true
        cache_valid_time: 3600
        upgrade: safe

    - name: Make sure the baseline packages are present
      ansible.builtin.apt:
        name:
          - unattended-upgrades
          - chrony
        state: present

    - name: Remove packages that are no longer needed
      ansible.builtin.apt:
        autoremove: true

    - name: Check whether a reboot is required
      ansible.builtin.stat:
        path: /var/run/reboot-required
      register: reboot_required

    - name: Reboot if an update asked for it
      ansible.builtin.reboot:
        msg: Rebooting after updates (Ansible)
        reboot_timeout: 600
      when: reboot_required.stat.exists
EOF
ansible-playbook -i inventory.ini patch.yaml --syntax-check`

export const ansibleFirstPlaybookUbuntu: GuideSeed = {
  slug: 'ansible-first-playbook-ubuntu',
  title: 'Ansible first playbook: patch Ubuntu servers safely',
  summary: 'Install Ansible on a Linux or WSL control node, write an inventory of your Ubuntu servers and test it with the ping module, then write a first playbook that patches servers one at a time and reboots only those that need it. A check-mode dry run on one server comes first.',
  outcome: 'By the end one command patches every Ubuntu server in your inventory, one server at a time, keeps unattended-upgrades and time sync installed, and reboots only the servers that asked for it, with a dry run you can read first.',
  inShort: 'pipx install --include-deps ansible on a Linux or WSL machine. List servers in inventory.ini with ansible_host and ansible_user, check with ansible-inventory --list and ansible ubuntu_servers -m ping. Write patch.yaml with become: true and serial: 1: apt with upgrade: safe, the baseline packages, autoremove, a stat of /var/run/reboot-required and a conditional reboot. Run it with --check --diff --limit on one server, then for real.',
  keyPoints: [
    { point: 'Ansible needs no agent: it connects over SSH with your existing key, so the servers only need SSH and Python.' },
    { point: 'serial: 1 patches one server at a time, so a bad update stops at the first server instead of taking out the whole group.' },
    { point: 'Run --check --diff on one server first. It changes nothing; modules that support check mode report what they would change.' },
    { point: 'Reboot only when /var/run/reboot-required exists, so servers without kernel or library updates stay up.' },
    { point: 'Windows can’t be the control node without WSL. Use a Linux machine, WSL or a small admin VM.' },
  ],
  guideType: 'operate',
  category: 'linux',
  vendors: ['ansible', 'canonical'],
  product: 'Ansible',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'Free (Ansible and ansible-core are open source under the GPL v3)',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'ansible-core 2.22 (Ansible community package), Ubuntu Server 22.04, 24.04 and 26.04 LTS targets, a Linux or WSL control node (December 2026)',
  licences: 'None.',
  roles: [{ role: 'An admin account on each server with your SSH key and sudo rights' }],
  prerequisites: [
    { item: 'A Linux machine or WSL with Python and pipx (sudo apt install pipx on Ubuntu).' },
    { item: 'SSH key access to each server as {{adminUser}}, ideally set up with the Ubuntu Server hardening guide.' },
    { item: 'A maintenance window, or servers behind a load balancer, since a server may reboot.' },
  ],
  blastRadius: 'Installs updates, two packages and removes unused dependencies on every server in ubuntu_servers, one at a time, and may reboot each one. The check-mode run changes nothing.',
  productionWarning: 'Patch a test or pilot server first. A reboot drops that server’s connections; with serial: 1 only one server is down at a time, but a single server running a service on its own will have an outage.',
  sceneSlug: 'guide-ansible-patching',
  variables: [
    { key: 'adminUser', label: 'Admin user on the servers', default: 'itadmin', pattern: '^[a-z_][a-z0-9_-]{0,31}$' },
    { key: 'host1', label: 'First server name', default: 'web01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'host1Ip', label: 'First server address', default: '192.0.2.21', pattern: '^[0-9a-zA-Z.:-]+$' },
    { key: 'host2', label: 'Second server name', default: 'web02', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'host2Ip', label: 'Second server address', default: '192.0.2.22', pattern: '^[0-9a-zA-Z.:-]+$' },
  ],
  steps: [
    {
      key: 'install',
      title: 'Install Ansible on the control node',
      diagramFocus: ['control'],
      why: 'pipx puts Ansible in its own virtual environment, so it doesn’t clash with the system’s Python packages. --include-deps exposes the ansible-core commands (ansible-playbook, ansible-inventory, ansible-doc) that the full package depends on.',
      cli: { tool: 'other', code: 'sudo apt install -y pipx\npipx ensurepath\npipx install --include-deps ansible' },
      watchOut: 'Open a new terminal after pipx ensurepath so the commands are on your PATH. On Windows, do this inside WSL: Windows without WSL isn’t supported as a control node.',
      verify: { shell: 'bash', code: 'ansible --version | head -1', expected: 'ansible [core 2.22.x] (or later).' },
      rollback: 'pipx uninstall ansible',
      sources: [S.install],
    },
    {
      key: 'inventory',
      title: 'Write the inventory and test the connection',
      diagramFocus: ['control', 'servers'],
      why: 'The inventory lists your servers in a group, with the address Ansible connects to and the user it logs in as. The ping module isn’t ICMP ping: it logs in over SSH and checks Python works, which is exactly what every later task needs.',
      cli: { tool: 'other', code: `${INVENTORY}\nansible ubuntu_servers -m ping -i inventory.ini` },
      watchOut: 'If a server asks you to confirm its host key, connect once with ssh {{adminUser}}@{{host1Ip}} and check the fingerprint against the server’s console first. Don’t turn host key checking off.',
      verify: { expected: 'Both servers listed under ubuntu_servers, and SUCCESS with "ping": "pong" for each.' },
      rollback: 'rm inventory.ini',
      sources: [S.inventory],
    },
    {
      key: 'playbook',
      title: 'Write the patching playbook',
      diagramFocus: ['control'],
      why: 'become: true runs the tasks with sudo; serial: 1 does one server at a time. upgrade: safe installs updates without removing packages; cache_valid_time skips apt update if it ran in the last hour. The stat task records whether Ubuntu wants a reboot, and the reboot task only runs when it does, waiting up to 10 minutes for the server to come back.',
      cli: { tool: 'other', code: PLAYBOOK },
      watchOut: 'Indentation matters in YAML: paste the file as it is. Put the playbook and inventory in Git so changes are reviewed, but never commit passwords: use SSH keys, and ansible-vault or your secrets manager for anything else.',
      verify: { expected: 'playbook: patch.yaml, with no syntax errors.' },
      rollback: 'rm patch.yaml',
      sources: [S.playbook, S.strategies, S.apt, S.stat, S.reboot],
    },
    {
      key: 'dry-run',
      title: 'Dry-run it on one server',
      diagramFocus: ['control', 'servers'],
      why: 'Check mode runs the playbook without making any changes, and --diff shows what would change. --limit keeps it to one server so the output is readable.',
      cli: { tool: 'other', code: 'ansible-playbook -i inventory.ini patch.yaml --check --diff --limit {{host1}} --ask-become-pass' },
      watchOut: 'The apt module needs python3-apt on the server for check mode (it’s normally installed on Ubuntu Server; on a normal run the module installs it itself). The reboot task is skipped in check mode unless a reboot is already pending, and conditional tasks based on registered results may not show everything. Drop --ask-become-pass if your admin user has passwordless sudo.',
      verify: { expected: 'The play recap for {{host1}} with failed=0, and “changed” on the tasks that would install updates or packages.' },
      rollback: 'Nothing to undo: check mode changes nothing.',
      sources: [S.check],
    },
    {
      key: 'run',
      title: 'Patch the pilot server, then the rest',
      diagramFocus: ['servers'],
      why: 'Run it for real on the pilot first and check the service on it, then on the whole group. Ansible is idempotent: a second run reports ok rather than changed for everything already in place.',
      cli: { tool: 'other', code: 'ansible-playbook -i inventory.ini patch.yaml --limit {{host1}} --ask-become-pass\n# check {{host1}}’s service, then:\nansible-playbook -i inventory.ini patch.yaml --ask-become-pass' },
      watchOut: 'With serial: 1 each server is its own batch, so Ansible finishes one server before starting the next, and a failure is scoped to that batch; read the recap and fix a failed server before re-running. Schedule the run in a maintenance window, or from a CI job or cron on the control node once you trust it.',
      verify: { shell: 'bash', code: 'ansible ubuntu_servers -i inventory.ini -m ansible.builtin.command -a "uptime"\nansible-playbook -i inventory.ini patch.yaml --check --ask-become-pass', expected: 'Every server up (a short uptime on those that rebooted), and a second dry run with changed=0 or close to it.' },
      rollback: 'Ansible doesn’t undo package updates. On Ubuntu, roll back a specific package with apt install <package>=<previous version>, or restore the server from its pre-patch snapshot or backup.',
      sources: [S.playbook, S.strategies, S.apt],
    },
  ],
  finalChecks: 'ansible ubuntu_servers -m ping returns pong for every server. A check-mode run reports nothing left to change. unattended-upgrades and chrony are installed everywhere, and no server has /var/run/reboot-required left behind.',
  teardown: 'pipx uninstall ansible on the control node and delete ~/ansible-ubuntu. Nothing is installed on the servers apart from the packages the playbook added.',
  related: {
    tools: ['ansible-snippet-generator', 'json-yaml-formatter', 'ssh-config-builder', 'sudoers-builder'],
    walkthroughs: ['iac-plan-apply-drift', 'vulnerability-management-lifecycle'],
    articles: ['ansible-playbook-basics', 'toil-automation-roi'],
    cheatSheets: ['ssh-config', 'bash-one-liners'],
    guides: ['ubuntu-server-hardening', 'docker-compose-ubuntu', 'terraform-s3-remote-state'],
  },
  nextSteps: [
    { label: 'Ansible playbook basics', href: '/articles/ansible-playbook-basics' },
    { label: 'Ansible snippet generator', href: '/apps/ansible-snippet-generator' },
    { label: 'Terraform remote state in S3', href: '/guides/terraform-s3-remote-state' },
  ],
  faqs: [
    { question: 'Does Ansible need an agent on the servers?', answer: 'No. It connects over SSH and runs Python modules on the server, so the servers only need SSH access and Python, which Ubuntu Server has.' },
    { question: 'Can I run Ansible from Windows?', answer: 'Not natively: Windows without WSL isn’t supported as a control node. Run it in WSL, on a Linux machine, or on a small admin VM.' },
    { question: 'What does --check actually do?', answer: 'It runs the playbook without changing anything. Modules that support check mode report what they would change; modules that don’t report nothing, so a dry run is a strong guide, not a guarantee.' },
    { question: 'Why upgrade: safe and not dist?', answer: 'safe installs updates without removing installed packages. dist and full can remove packages to resolve dependencies, which is worth reviewing by hand on a server.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (Linux wave, batch 4) from the Ansible installation and getting-started pages, the check mode page and ansible-doc for apt and reboot (ansible-core 2.22.1). Run here: ansible-inventory --list, the ping module, --syntax-check and the playbook in --check --diff against this Ubuntu 24.04 workspace as a local host (it reported the updates and two packages it would install, and skipped the reboot). That run found the python3-apt check-mode requirement, now in the dry-run watch-out. Not run here: a real run over SSH against separate servers, and the reboot.',
}
