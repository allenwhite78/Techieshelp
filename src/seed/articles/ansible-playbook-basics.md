---
title: "Ansible Playbook Basics: Idempotent Server Baselines"
slug: ansible-playbook-basics
excerpt: "Ansible configures servers over SSH with no agent. The key to good playbooks is idempotence: use modules rather than shell commands so running them twice changes nothing. Here's how to build a baseline."
inShort: "A good Ansible playbook is idempotent: it uses modules such as apt, user, service and firewalld rather than shell commands, so running it twice changes nothing. Run it with --check --diff first, and allow SSH in the firewall before enabling it so Ansible doesn’t lock itself out."
category: infrastructure
tags: [linux, automation]
seoTitle: "Ansible Playbook Basics: Server Baselines | Techies Help"
metaDescription: "Ansible playbook basics: inventory, idempotent modules instead of shell, handlers, Debian vs RHEL differences, check mode, and not locking yourself out."
relatedApp: ansible-snippet-generator
keyTakeaways:
  - "Use Ansible modules (apt, dnf, user, service, ufw, firewalld) rather than shell commands, so playbooks are idempotent."
  - "Run with --check --diff first to see what would change."
  - "Allow SSH in the firewall before enabling it, or Ansible locks itself out."
faqs:
  - question: "Does Ansible need an agent on each server?"
    answer: "No. It connects over SSH (or WinRM for Windows) and needs Python on Linux targets, which almost every distribution includes."
  - question: "What does idempotent mean?"
    answer: "Running the playbook again produces the same result and reports no changes. It makes playbooks safe to rerun and makes drift visible."
  - question: "How do I keep passwords out of playbooks?"
    answer: "Use Ansible Vault to encrypt variables files, or look secrets up from a vault such as Azure Key Vault or HashiCorp Vault at run time."
---

# Ansible Playbook Basics: Idempotent Server Baselines

Building servers by hand means every one is slightly different. Ansible describes the desired state in YAML and applies it over SSH, so the tenth server is configured exactly like the first and drift is easy to spot.

> **Generate a playbook:** The free [Ansible Playbook Generator](https://techieshelp.com/apps/ansible-snippet-generator) builds an idempotent playbook for common baseline tasks on Debian or RHEL, with an inventory example and lock-out checks.

## Inventory

The inventory lists the servers and groups them:

```ini
[web]
web01.example.com
web02.example.com

[db]
db01.example.com

[all:vars]
ansible_user=deploy
```

## A baseline playbook

```yaml
- name: Baseline for web servers
  hosts: web
  become: true
  tasks:
    - name: Install packages
      ansible.builtin.apt:
        name: [nginx, chrony, unattended-upgrades]
        state: present
        update_cache: true

    - name: Admin user with SSH key
      ansible.builtin.user:
        name: alex
        groups: sudo
        append: true
        shell: /bin/bash

    - name: Authorised key
      ansible.posix.authorized_key:
        user: alex
        key: "{{ lookup('file', 'keys/alex.pub') }}"

    - name: Allow SSH before enabling the firewall
      community.general.ufw:
        rule: allow
        name: OpenSSH

    - name: Enable firewall
      community.general.ufw:
        state: enabled
        policy: deny

    - name: Nginx config
      ansible.builtin.template:
        src: nginx.conf.j2
        dest: /etc/nginx/nginx.conf
      notify: Reload nginx

  handlers:
    - name: Reload nginx
      ansible.builtin.service:
        name: nginx
        state: reloaded
```

## Idempotence: modules, not shell

`shell: apt-get install -y nginx` runs every time and always reports "changed". The `apt` module checks first and only acts if nginx is missing. The same applies to users, files, services and firewall rules. Use `shell` or `command` only when no module exists, and add `creates:` or `changed_when:` so it behaves.

## Handlers

Handlers run once at the end, and only if something notified them. Changing a config file notifies "Reload nginx"; an unchanged file doesn't, so services aren't restarted needlessly.

## Debian vs RHEL

| Task | Debian / Ubuntu | RHEL / Rocky / Alma |
|---|---|---|
| Packages | `apt` | `dnf` |
| Firewall | `ufw` | `firewalld` |
| Admin group | `sudo` | `wheel` |

Use `when: ansible_os_family == "Debian"` to target each, or separate roles.

## Run it safely

```bash
ansible-playbook -i inventory.ini site.yml --check --diff   # dry run with changes shown
ansible-playbook -i inventory.ini site.yml --limit web01    # one host first
ansible-playbook -i inventory.ini site.yml
```

## Growing beyond one file

As playbooks grow, move tasks into **roles** (tasks, handlers, templates and defaults in a standard folder layout), keep variables in `group_vars/`, and store everything in Git.

**[Open the Ansible Playbook Generator →](https://techieshelp.com/apps/ansible-snippet-generator)**

Defining narrow admin rights in the playbook? Build them with the [sudoers Builder](https://techieshelp.com/apps/sudoers-builder). Provisioning the servers first? Try the [Terraform & Bicep Snippet Generator](https://techieshelp.com/apps/iac-snippet-generator).
