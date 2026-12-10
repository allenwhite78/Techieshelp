---
title: "Writing Safe sudoers Rules: Least Privilege Without Root Shells"
slug: sudoers-least-privilege-guide
excerpt: "A sudoers rule that lets someone run vim or less as root has given them a root shell. Here's sudoers syntax, the commands that escalate, and how to install rules safely with visudo."
inShort: "Grant sudo for specific commands with full paths, never ALL, and never for editors, pagers, interpreters or shells, which give away a root shell. Avoid wildcards and scripts in writable locations, and put rules in /etc/sudoers.d/ with mode 0440, checked with visudo -c before you log out."
category: sysadmin
tags: [linux, security]
seoTitle: "Safe sudoers Rules: Least Privilege Guide | Techies Help"
metaDescription: "How to write least-privilege sudoers rules: syntax, full paths, Cmnd_Alias, commands that give a root shell, NOPASSWD risks and testing with visudo -c."
relatedApp: sudoers-builder
keyTakeaways:
  - "Grant specific commands with full paths, never ALL, and never editors, pagers, interpreters or shells."
  - "Wildcards and scripts in writable locations turn a narrow rule into root access."
  - "Put rules in /etc/sudoers.d/, mode 0440, and check with visudo -c before you log out."
faqs:
  - question: "Is NOPASSWD dangerous?"
    answer: "It removes a speed bump rather than a control. It's reasonable for automation accounts running narrow commands; for people, keeping the password prompt limits damage from a stolen session."
  - question: "How do I let someone edit one root-owned file?"
    answer: "Use sudoedit (or sudo -e) with the file path. It edits a temporary copy as the user and writes it back, so the editor never runs as root."
  - question: "What's the difference between /etc/sudoers and /etc/sudoers.d?"
    answer: "Rules in /etc/sudoers.d/ are included by the main file. Using separate files keeps changes small, easy to deploy with configuration management and easy to remove."
---

# Writing Safe sudoers Rules: Least Privilege Without Root Shells

sudo is how Linux grants admin rights without sharing the root password. A good rule lets someone run exactly the commands they need. A careless one quietly gives them root.

> **Build a rule:** The free [sudoers Builder](https://techieshelp.com/apps/sudoers-builder) writes rules from who, where and which commands, warns about anything that can escalate to root, and explains every line.

## The syntax

```text
who   where = (as_whom)  options: commands
%web  ALL   = (root)     NOPASSWD: /usr/bin/systemctl restart nginx, /usr/bin/systemctl reload nginx
```

- **who:** a user, or a group prefixed with `%`.
- **where:** hostnames, or ALL.
- **as whom:** usually `(root)`; can be a service account such as `(postgres)`.
- **commands:** full paths, with arguments if you want to restrict them.

Aliases keep longer rules readable:

```text
Cmnd_Alias WEB_SERVICE = /usr/bin/systemctl restart nginx, /usr/bin/systemctl status nginx
%web ALL = (root) WEB_SERVICE
```

## Commands that give away root

Many everyday tools can start a shell. Allowing any of these as root is effectively `ALL`:

- **Editors:** vi, vim, nano, emacs (`:!sh` in vim).
- **Pagers:** less, more, man.
- **Interpreters and shells:** bash, sh, python, perl, ruby, node.
- **Tools with exec or script options:** find (`-exec`), awk, tar (`--checkpoint-action`), rsync, git, docker, systemctl edit, tcpdump with `-z`.

The GTFOBins project catalogues hundreds more. If someone needs to edit a root-owned file, give them `sudoedit /etc/nginx/nginx.conf` instead of an editor.

## Other traps

- **Wildcards:** in sudoers, `*` matches any arguments, spaces included. `/usr/bin/systemctl restart *` lets someone restart every service on the box, and wildcards on tools with dangerous options are worse. List the exact commands.
- **Relative paths:** always use full paths so a planted binary earlier in the PATH isn't run.
- **Scripts the user can edit:** allowing `/home/deploy/deploy.sh` as root lets the user change the script. Root-owned scripts in root-owned folders only.
- **`ALL` on any part of a rule** deserves a second look.

## Installing rules safely

A syntax error in sudoers can lock everyone out of sudo. Follow this order:

```bash
sudo visudo -f /etc/sudoers.d/web-team     # edits with a syntax check
sudo chmod 0440 /etc/sudoers.d/web-team
sudo visudo -c                             # check every file
sudo -l -U alice                           # see what alice can run
```

Keep a second root session open until you've tested the change.

**[Open the sudoers Builder →](https://techieshelp.com/apps/sudoers-builder)**

Granting file access rather than commands? Use the [Linux ACL (setfacl) Builder](https://techieshelp.com/apps/linux-acl-builder). Setting up SSH access for the same team? See the [SSH Config & Key Builder](https://techieshelp.com/apps/ssh-config-builder).
