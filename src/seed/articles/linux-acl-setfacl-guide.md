---
title: "Linux ACLs with setfacl and getfacl: A Practical Guide"
slug: linux-acl-setfacl-guide
excerpt: "When owner, group and other aren't enough, Linux ACLs let you give extra users and groups access to files and folders. Here's how setfacl, getfacl, the mask and default ACLs work."
inShort: "Linux ACLs add named users and groups on top of the normal owner, group and other permissions, using setfacl and getfacl. The mask caps what named entries and the owning group can do, and default ACLs on a directory make new files and folders inherit the same access."
category: sysadmin
tags: [linux, security]
seoTitle: "Linux ACLs: setfacl and getfacl Guide | Techies Help"
metaDescription: "How Linux ACLs work: setfacl for users and groups, the mask and effective rights, default ACLs for inheritance, capital X, and reading getfacl output."
relatedApp: linux-acl-builder
keyTakeaways:
  - "ACLs add named users and groups on top of the normal owner, group and other permissions."
  - "The mask caps what named entries and the owning group can actually do; chmod changes the mask."
  - "Default ACLs on a directory make new files and folders inherit the same access."
faqs:
  - question: "How do I know a file has an ACL?"
    answer: "ls -l shows a + after the permission bits, such as drwxrwx---+. Run getfacl to see the entries."
  - question: "Do ACLs work on every filesystem?"
    answer: "ext4, XFS and Btrfs support them by default on modern distributions. NFS and SMB mounts depend on the server and mount options."
  - question: "Do backups keep ACLs?"
    answer: "Only if the tool supports them: use rsync -A, tar --acls or getfacl -R to save and setfacl --restore to restore."
---

# Linux ACLs with setfacl and getfacl: A Practical Guide

Standard Linux permissions give a file one owner, one group and everyone else. That breaks down quickly: the web team needs write access to a folder owned by the deploy user, and an auditor needs read-only access to logs. Access control lists (ACLs) solve this without juggling groups.

> **Build the commands:** The free [Linux ACL (setfacl) Builder](https://techieshelp.com/apps/linux-acl-builder) writes setfacl commands, previews the getfacl result including the mask, and explains getfacl output line by line.

## Adding access

```bash
# Give user alice read and write on a file
setfacl -m u:alice:rw report.csv

# Give group webteam read, write and traverse on a folder and everything in it
setfacl -R -m g:webteam:rwX /srv/www
```

The capital **X** adds execute only to directories (and files already executable), so the group can enter folders without every file becoming executable.

## Reading an ACL

```text
# file: srv/www
# owner: deploy
# group: deploy
user::rwx
user:alice:rwx
group::r-x
group:webteam:rwx
mask::rwx
other::---
```

`user::` and `group::` with nothing between the colons are the normal owner and group. Named entries (`user:alice`) are the ACL additions.

## The mask

The mask is the maximum permission any named user, named group or the owning group can have. If the mask is `r-x`, then `group:webteam:rwx` is effectively `r-x`, and getfacl adds an *effective: r-x* note to that line.

setfacl recalculates the mask automatically when you add entries. But **chmod on a file with an ACL changes the mask**, not the group permission, which is why `chmod 750` can silently remove a named group's write access.

## Inheritance with default ACLs

ACLs on a directory don't apply to files created later unless you also set **default** entries:

```bash
setfacl -R -m g:webteam:rwX /srv/www
setfacl -R -d -m g:webteam:rwX /srv/www
```

The first line fixes existing files; the second makes new files and folders inherit. Most of the time you want both.

## Removing access

```bash
setfacl -x u:alice report.csv    # remove one entry
setfacl -b report.csv            # remove all ACL entries
setfacl -k /srv/www              # remove default entries
```

## When to use groups instead

If many people need the same access, a group is simpler to audit than a long ACL. Use ACLs for the exceptions: a service account, a second team, a read-only auditor.

**[Open the Linux ACL (setfacl) Builder →](https://techieshelp.com/apps/linux-acl-builder)**

For the basic permission bits, use the [chmod Calculator](https://techieshelp.com/apps/chmod-calculator). Granting admin rights rather than file access? Build a least-privilege rule with the [sudoers Builder](https://techieshelp.com/apps/sudoers-builder).
