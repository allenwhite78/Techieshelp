---
title: "fstab Done Right: Disks, NFS and SMB Shares That Survive a Reboot"
slug: fstab-nfs-smb-mounts-guide
excerpt: "One bad line in /etc/fstab can stop a Linux server booting. Here's how fstab entries work for local disks, NFS, SMB/CIFS and Azure Files, and the options that keep a missing share from taking the server down."
inShort: "Mount local disks in /etc/fstab by UUID, not device name, and add nofail, plus _netdev for network shares, so a missing disk or share doesn’t stop the boot. Keep SMB passwords in a root-only credentials file, never in fstab, and test with findmnt --verify before rebooting."
category: sysadmin
tags: [linux, storage]
seoTitle: "fstab Guide: Disks, NFS and SMB Mounts | Techies Help"
metaDescription: "How to write /etc/fstab entries for disks, NFS and SMB/CIFS shares: UUIDs, nofail, _netdev, automount, credentials files, and testing with findmnt."
relatedApp: fstab-mount-builder
keyTakeaways:
  - "Mount local disks by UUID, not /dev/sdb1, because device names can change between boots."
  - "Add nofail (and _netdev for network shares) so a missing disk or share doesn't stop the boot."
  - "Keep SMB passwords in a root-only credentials file, never in fstab, and test with findmnt --verify."
faqs:
  - question: "What are the last two numbers in an fstab line?"
    answer: "Dump (almost always 0) and the fsck pass order: 1 for the root filesystem, 2 for other local filesystems, 0 for network shares and anything that shouldn't be checked."
  - question: "Should I use x-systemd.automount?"
    answer: "For network shares, often yes. The share mounts the first time something accesses it, so boot doesn't wait on the network and a slow file server doesn't hang startup."
  - question: "Which SMB version should I use?"
    answer: "Specify vers=3.0 or later (3.1.1 where supported). SMB1 is insecure and disabled on modern Windows servers."
---

# fstab Done Right: Disks, NFS and SMB Shares That Survive a Reboot

`/etc/fstab` tells Linux what to mount at boot. Get a line wrong and the server can drop into emergency mode, waiting for a disk that isn't there, often on a cloud VM where you have no console handy.

> **Build the entry:** The free [fstab & Mount Builder](https://techieshelp.com/apps/fstab-mount-builder) writes fstab lines and mount commands for local disks, NFS, SMB and Azure Files, with boot-safe options and a credentials file.

## The six fields

```text
<what>                                    <where>      <type> <options>              <dump> <pass>
UUID=3f8c1a2e-0d4b-4c3e-9b7a-1e2f3a4b5c6d /data        xfs    defaults,nofail        0      2
```

## Local disks: use UUIDs

Device names like `/dev/sdb1` can change when disks are added or a VM is resized. Find the UUID with `blkid` or `lsblk -f` and use `UUID=` instead. Add `nofail` so a missing data disk doesn't stop the boot.

## NFS

```text
nfs01.example.com:/exports/projects  /mnt/projects  nfs  defaults,_netdev,nofail,x-systemd.automount,vers=4.1  0  0
```

- **`_netdev`** tells systemd this needs the network.
- **`vers=4.1`** (or 4.2) pins a modern protocol version.
- **`x-systemd.automount`** mounts on first access rather than at boot.

You'll need the NFS client package (`nfs-utils` or `nfs-common`).

## SMB / CIFS shares

```text
//fs01.example.com/finance  /mnt/finance  cifs  credentials=/etc/smb-credentials/finance,uid=1001,gid=1001,file_mode=0640,dir_mode=0750,vers=3.1.1,_netdev,nofail,x-systemd.automount  0  0
```

Put the username and password in a separate file readable only by root:

```bash
sudo install -d -m 700 /etc/smb-credentials
sudo tee /etc/smb-credentials/finance >/dev/null <<'EOF'
username=svc-linux-finance
password=change-me
domain=CONTOSO
EOF
sudo chmod 600 /etc/smb-credentials/finance
```

`uid`, `gid`, `file_mode` and `dir_mode` set who owns the files on the Linux side, because SMB permissions don't map to Unix ones.

## Azure Files

Azure Files is mounted as SMB 3.x on port 445, using the storage account name as the user and an access key (or identity-based authentication) as the password. Many home and office ISPs block port 445, so it typically works from Azure VMs or over a VPN, not across the open internet.

## Test before you reboot

```bash
sudo findmnt --verify      # checks fstab syntax and sources
sudo systemctl daemon-reload
sudo mount -a              # mounts everything not yet mounted
```

If `mount -a` succeeds, the reboot will too.

**[Open the fstab & Mount Builder →](https://techieshelp.com/apps/fstab-mount-builder)**

Setting permissions on the mounted folders? Use the [Linux ACL (setfacl) Builder](https://techieshelp.com/apps/linux-acl-builder) or the [chmod Calculator](https://techieshelp.com/apps/chmod-calculator).
