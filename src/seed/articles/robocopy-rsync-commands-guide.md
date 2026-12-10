---
title: "Robocopy and rsync: The Switches That Matter, and the Ones That Delete Your Data"
slug: robocopy-rsync-commands-guide
excerpt: "Robocopy and rsync are the workhorses of file migrations and backups, and both have switches that will happily delete the wrong data. Here's what the important options do, how to mirror safely, and how to read the exit codes."
inShort: "Robocopy /MIR and rsync --delete remove files from the destination, so always do a dry run first. Robocopy exit codes 0 to 7 mean success and 8 or above means something failed, and in rsync a trailing slash on the source copies the folder’s contents rather than the folder."
category: sysadmin
tags: [windows, linux, backup]
seoTitle: "Robocopy and rsync: Switches That Matter | Techies Help"
metaDescription: "The Robocopy and rsync options that matter for migrations and backups, how to mirror safely with a dry run, and how to read Robocopy exit codes."
relatedApp: robocopy-rsync-builder
keyTakeaways:
  - "Robocopy /MIR and rsync --delete remove files from the destination. Always do a dry run first."
  - "Robocopy exit codes are a bitmap. 0–7 mean success; 8 or above means something failed."
  - "In rsync, a trailing slash on the source changes what's copied: the folder's contents, not the folder."
faqs:
  - question: "What is the difference between /MIR and /E in Robocopy?"
    answer: "/E copies all subfolders, including empty ones, and never deletes anything. /MIR does the same but also deletes files in the destination that no longer exist in the source."
  - question: "How many threads should I use with /MT?"
    answer: "/MT on its own uses 8 threads; you can set 1 to 128. 8–32 suits most copies. Many small files benefit most; a few huge files gain little."
  - question: "What does the trailing slash do in rsync?"
    answer: "rsync /data/ dest copies the contents of /data into dest. rsync /data dest copies the folder itself, creating dest/data. It matters most with --delete."
---

# Robocopy and rsync: The Switches That Matter

Every sysadmin has a Robocopy or rsync story. Usually it involves `/MIR` or `--delete`, the source and destination the wrong way round, and a very quiet room afterwards.

Both tools are brilliant at what they do: reliable, restartable, efficient copies of huge file trees. Both are also perfectly happy to make the destination match the source exactly, even when the source is an empty folder you typed by mistake.

> **Build the command safely:** The free [Robocopy & Rsync Command Builder](https://techieshelp.com/apps/robocopy-rsync-builder) builds commands from checkboxes, explains every flag, warns about destructive options and adds a one-click dry run.

## Robocopy: the options that matter

Robocopy ("Robust File Copy") is built into Windows and is the standard tool for file server migrations.

```powershell
robocopy \\oldfs\share D:\Share /E /COPY:DAT /DCOPY:DAT /MT:16 /R:2 /W:5 /LOG:C:\Logs\copy.log /TEE /NP
```

- **`/E`** copies all subfolders, including empty ones. It never deletes anything.
- **`/MIR`** mirrors: like `/E`, but **also deletes** files and folders in the destination that aren't in the source.
- **`/COPY:DAT`** copies Data, Attributes and Timestamps (the default). **`/COPY:DATSOU`** also copies Security (NTFS permissions), Owner and aUditing info. `/COPYALL` is equivalent.
- **`/DCOPY:DAT`** keeps folder timestamps too.
- **`/MT:n`** runs multiple threads (8 by default with `/MT`, up to 128). It helps most with many small files and high-latency links.
- **`/R:n /W:n`** set retries and wait time. **The defaults are 1 million retries, 30 seconds apart.** One locked file can stall a copy for weeks. Always set these.
- **`/Z`** uses restartable mode for large files over unreliable links. **`/B`** uses backup mode to copy files you don't have permission to read, if you have the backup right.
- **`/XD` and `/XF`** exclude directories and files, such as `/XD "System Volume Information" $RECYCLE.BIN`.
- **`/LOG:file /TEE /NP`** write a log, show output on screen as well, and hide the per-file percentage that bloats logs.
- **`/L`** lists what *would* happen without copying or deleting anything. This is your dry run.

### Robocopy exit codes

Robocopy's exit codes confuse every script that treats non-zero as failure. They're a **bitmap**:

| Code | Meaning |
|---|---|
| 0 | Nothing copied; source and destination already in sync |
| 1 | Files copied successfully |
| 2 | Extra files found in the destination |
| 4 | Mismatched files or folders found |
| 8 | Some files or folders could not be copied |
| 16 | Serious error; nothing copied |

Values combine, so 3 means files were copied *and* extras were found. **Treat 0–7 as success and 8 or above as failure.**

## rsync: the options that matter

rsync is the standard on Linux and macOS, and it's brilliant over SSH because it only sends the parts of files that changed.

```bash
rsync -avh --progress --delete --exclude='*.tmp' /data/ backup@nas01:/backups/data/
```

- **`-a`** (archive) preserves permissions, timestamps, symlinks, owners and groups, and recurses. It's almost always what you want.
- **`-v -h`** verbose output with human-readable sizes.
- **`-z`** compresses data in transit. It helps over slow links; skip it on fast LANs or for already-compressed files.
- **`--delete`** removes files from the destination that aren't in the source. This is rsync's `/MIR`.
- **`--exclude` / `--exclude-from`** skip files or patterns.
- **`-n` or `--dry-run`** shows what would happen without changing anything.
- **`--partial --progress`** (or `-P`) keeps partly transferred files and shows progress.
- **`-e "ssh -p 2222"`** sets SSH options such as a non-standard port.

### The trailing slash

This is rsync's most famous trap:

```bash
rsync -a /data/  /backup/   # copies the CONTENTS of /data into /backup
rsync -a /data   /backup/   # copies the FOLDER, creating /backup/data
```

Get it wrong with `--delete` and you can wipe the destination's existing contents.

## A safe process for mirrors

1. **Double-check source and destination.** Then check them again. The source is the one that's kept.
2. **Dry run first:** `/L` for Robocopy, `-n` for rsync. Read what would be deleted.
3. **Run the copy** and keep the log.
4. **Check the exit code and log** for failures.
5. **Verify**, for example by comparing file counts, sizes or checksums on a sample.

For migrations, run the copy several times: a big initial copy days ahead, then incremental runs, then a final one at cutover with users locked out.

## How the Robocopy & Rsync Command Builder helps

The [Robocopy & Rsync Command Builder](https://techieshelp.com/apps/robocopy-rsync-builder) helps you avoid that quiet-room moment:

- **Robocopy and rsync** from the same screen, for Windows file servers or Linux and macOS.
- **Every flag explained** in a plain-English line, so you know exactly what the command will do.
- **Safety first:** warnings for destructive options like `/MIR` and `--delete`, and a one-click dry run.
- **Shareable:** copy a link to the exact command for a change request or a colleague to check.

## Read the command before you press Enter

Both tools do exactly what you tell them to. Make sure that's what you meant.

**[Open the Robocopy & Rsync Command Builder →](https://techieshelp.com/apps/robocopy-rsync-builder)**

Estimate how long the copy will take with the [Bandwidth & Transfer Time Calculator](https://techieshelp.com/apps/bandwidth-calculator), and schedule it with the [Cron & Scheduled Task Generator](https://techieshelp.com/apps/cron-task-generator).
