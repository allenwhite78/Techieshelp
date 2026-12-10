---
title: "Linux File Permissions: chmod 755, 644, umask and the Special Bits Explained"
slug: linux-file-permissions-chmod-umask
excerpt: "chmod 777 fixes everything and breaks security. Here's how Linux permissions really work, what 755 and 644 mean, how umask sets defaults, and when setuid, setgid and the sticky bit are useful or dangerous."
inShort: "Each chmod digit covers owner, group and others and is a sum of read (4), write (2) and execute (1). Use 755 for directories and scripts, 644 for ordinary files and 600 for private keys, and fix ownership or group membership instead of reaching for 777."
category: sysadmin
tags: [linux]
seoTitle: "Linux Permissions: chmod 755, 644 and umask | Techies Help"
metaDescription: "How Linux file permissions work: what chmod 755 and 644 mean, how umask sets defaults, and when setuid, setgid and the sticky bit help or hurt."
relatedApp: chmod-calculator
keyTakeaways:
  - "Each digit is owner, group, others; each is a sum of read (4), write (2) and execute (1)."
  - "755 suits directories and scripts, 644 suits ordinary files, and 600 suits private keys."
  - "chmod 777 is almost never the right answer. Fix ownership or group membership instead."
faqs:
  - question: "What does chmod 755 mean?"
    answer: "The owner can read, write and execute (7 = 4+2+1); the group and everyone else can read and execute (5 = 4+1). It's typical for scripts and directories."
  - question: "What permissions should an SSH private key have?"
    answer: "600 (read and write for the owner only), with the ~/.ssh directory at 700. SSH refuses keys that other users can read."
  - question: "What does a capital S mean in ls -l?"
    answer: "The setuid or setgid bit is set but execute isn't, which is usually a mistake. A lower-case s means both are set."
---

# Linux File Permissions: chmod, umask and the Special Bits

Somewhere, right now, someone is fixing a "permission denied" error with `chmod -R 777`. It works. The error goes away. And every user and process on the system can now modify those files, including the web server that's about to be compromised.

Linux permissions are simple once the model clicks, and getting them right is one of the most basic security controls you have.

> **Convert permissions instantly:** The free [chmod & umask Calculator](https://techieshelp.com/apps/chmod-calculator) converts between checkboxes, numbers like 755 and `ls -l` strings like `-rwxr-xr-x`, explains the special bits and gives you the commands.

## The model: three classes, three permissions

Every file and directory has an **owner** and a **group**, and permissions for three classes of user:

- **u** — the owner (user)
- **g** — members of the file's group
- **o** — everyone else (others)

Each class can have three permissions:

| Permission | On a file | On a directory | Value |
|---|---|---|---|
| **r** read | read the contents | list the names inside | 4 |
| **w** write | change the contents | create, delete and rename entries inside | 2 |
| **x** execute | run it as a program | enter it (`cd`) and access entries inside | 1 |

The directory meanings catch people out. Without **x** on a directory, you can't access anything inside it, even files you have permission to read. And **w** on a directory lets you delete files in it, even ones you don't own.

## Reading the numbers

Add up the values for each class to get one digit per class:

```text
chmod 755 deploy.sh

  7 = 4+2+1 = rwx   owner: read, write, execute
  5 = 4+1   = r-x   group: read, execute
  5 = 4+1   = r-x   others: read, execute

ls -l → -rwxr-xr-x
```

The common ones:

| Mode | `ls -l` | Typical use |
|---|---|---|
| 755 | `rwxr-xr-x` | Directories, scripts and programs |
| 644 | `rw-r--r--` | Ordinary files, web content, configs |
| 700 | `rwx------` | Private directories such as `~/.ssh` |
| 600 | `rw-------` | Private keys, files with secrets |
| 640 | `rw-r-----` | Configs readable by a service's group |
| 775 / 664 | `rwxrwxr-x` / `rw-rw-r--` | Shared team directories and files |

**SSH** is strict: private keys must be **600** and `~/.ssh` **700**, or SSH refuses to use them.

## Symbolic mode

Instead of numbers, you can add or remove specific permissions:

```bash
chmod u+x script.sh        # give the owner execute
chmod go-w config.yml      # remove write from group and others
chmod -R g+rwX /srv/team   # capital X: execute only on directories (and files already executable)
```

Symbolic mode is safer for changes, because it doesn't touch permissions you didn't mention.

## Fixing a tree properly

`chmod -R 755` makes every *file* executable, which is wrong. Set directories and files separately:

```bash
find /var/www/site -type d -exec chmod 755 {} +
find /var/www/site -type f -exec chmod 644 {} +
```

## Why 777 is (almost) never right

`777` gives **everyone** read, write and execute. On a web server, that means any compromised process can rewrite your code. When something says "permission denied", the right fix is usually:

- **Ownership:** `chown www-data:www-data` so the service owns its files.
- **Group membership:** add the user to the file's group and give the group the access it needs.
- **The specific permission:** add `g+w` rather than everything to everyone.

## umask: the default for new files

New files don't get 777 or 666 by default. The **umask** removes permissions from the default:

```text
Default for files:        666 (rw-rw-rw-)
Default for directories:  777 (rwxrwxrwx)
umask 022 removes:        write for group and others

New file:      644 (rw-r--r--)
New directory: 755 (rwxr-xr-x)
```

A umask of **027** gives 640 and 750, which is better for servers where others shouldn't read anything. Check yours with `umask`.

## The special bits

A fourth, leading digit sets three special bits:

- **setuid (4)** on an executable runs it **as the file's owner**. That's how `passwd` (owned by root) can update the password file. A setuid-root binary you didn't expect is a serious security finding.
- **setgid (2)** on an executable runs it as the file's group. On a **directory**, new files inherit the directory's group, which is ideal for shared team folders: `chmod 2775 /srv/team`.
- **sticky (1)** on a directory means users can only delete **their own** files, even if the directory is writable by everyone. `/tmp` is `1777`.

In `ls -l` they appear in the execute position: `s` for setuid and setgid, `t` for sticky. A **capital `S` or `T`** means the special bit is set *without* execute, which is usually a mistake.

To find setuid files that might need reviewing:

```bash
find / -perm -4000 -type f 2>/dev/null
```

## How the chmod & umask Calculator helps

The [chmod & umask Calculator](https://techieshelp.com/apps/chmod-calculator) makes permissions quick and clear:

- **Both directions:** tick boxes, type `755`, or paste `-rwxr-xr-x` from `ls -l`. Every form updates together.
- **Special bits:** setuid, setgid and sticky, shown the way `ls` shows them (`s`, `S`, `t`, `T`), with warnings.
- **Ready commands:** `chmod` in numeric and symbolic form, plus `find` commands to set directories and files separately.
- **umask:** see the default permissions new files and folders get.

## Grant what's needed, nothing more

Least privilege applies to files as much as to accounts. Work out exactly what access is needed, set that, and save `777` for never.

**[Open the chmod & umask Calculator →](https://techieshelp.com/apps/chmod-calculator)**

Running the service that needs those files? Generate a hardened unit with the [systemd Unit File Generator](https://techieshelp.com/apps/systemd-unit-generator). Copying a tree with permissions intact? Use the [Robocopy & Rsync Command Builder](https://techieshelp.com/apps/robocopy-rsync-builder).
