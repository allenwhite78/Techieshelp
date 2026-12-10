---
title: "What Changed? Comparing Config Files, Reading Diffs and Structural JSON/YAML Comparison"
slug: compare-config-files-diff
excerpt: "When something breaks after a change, the first question is \"what changed?\". Here's how to compare configs quickly, read a unified diff, filter out noise, and compare JSON and YAML by meaning rather than by line."
inShort: "Most outages after a change come down to a small config difference, so comparing the old and new versions is the fastest diagnostic. Ignore whitespace, case and blank lines to cut noise from line diffs, and compare JSON and YAML structurally so key order and formatting changes disappear."
category: dev-utilities
tags: [troubleshooting, json-yaml]
seoTitle: "Compare Config Files and Read a Diff | Techies Help"
metaDescription: "Find what changed between two configs: read a unified diff, filter whitespace and order noise, and compare JSON and YAML by data, not by line."
relatedApp: config-diff
keyTakeaways:
  - "Most outages after a change come down to a small config difference. Comparing old and new is the fastest diagnostic."
  - "Ignore whitespace, case and blank lines to cut noise from line-by-line diffs."
  - "Structural diffs compare JSON and YAML by data, so key order and formatting changes disappear."
faqs:
  - question: "What is a unified diff?"
    answer: "The standard patch format used by diff -u and Git: lines starting with - were removed, + were added, and a space means unchanged context. @@ headers give the line numbers."
  - question: "Why use structural comparison for YAML?"
    answer: "Two YAML or JSON files can hold identical data with different key order, quoting or indentation. A structural diff compares the data itself, so you only see changes that matter."
  - question: "How do I compare large files?"
    answer: "For files with thousands of differences use git diff --no-index a b, diff -u a b, or Compare-Object in PowerShell."
---

# What Changed? Comparing Config Files and Reading Diffs

It worked yesterday. Today it doesn't. Nobody changed anything, apparently.

Most production incidents that follow a change come down to a small configuration difference: a renamed setting, a missing line, a value that was `true` and is now `"true"`, an extra space in a hostname. The fastest way to find it is to put the working version next to the broken one and look at what's different.

That sounds simple, until the files are 800 lines long, the editor reformatted the indentation, and the keys are in a different order.

> **Compare two configs now:** The free [Diff & Config Comparison](https://techieshelp.com/apps/config-diff) tool highlights line changes, filters out noise, and does structural comparisons for JSON and YAML that ignore key order. Nothing is uploaded or stored.

## Where to find "before"

You need a known-good version to compare against:

- **Git history**, if the config is in source control. It should be.
- **Backups and snapshots** of the server or VM.
- **Another server** that works: the second node in a cluster, or the staging environment.
- **Device config archives**, such as RANCID, Oxidized or your network management platform's backups for switches and firewalls.
- **Cloud resource history**: Azure Activity Log, AWS Config or your infrastructure-as-code state.

If none of these exist for a critical system, that's worth fixing after the incident.

## Reading a unified diff

The standard diff format, used by `diff -u`, Git and most code review tools:

```diff
--- nginx.conf.working
+++ nginx.conf.broken
@@ -12,7 +12,7 @@ server {
     listen 443 ssl;
     server_name app.contoso.com;
-    proxy_pass http://backend:8080;
+    proxy_pass http://backend:8008;
     proxy_read_timeout 60s;
```

- Lines starting with **`-`** were removed (or are in the first file only).
- Lines starting with **`+`** were added (or are in the second file only).
- Lines starting with a **space** are unchanged context.
- **`@@ -12,7 +12,7 @@`** means the section starts at line 12 and covers 7 lines in each file.

A changed line appears as a removal followed by an addition. Here, someone typed 8008 instead of 8080.

## Cutting the noise

Real-world diffs are often dominated by changes that don't matter:

- **Whitespace:** an editor converted tabs to spaces or trimmed trailing spaces.
- **Line endings:** Windows CRLF against Unix LF makes every line look different.
- **Case:** `ON` against `on` in a case-insensitive config.
- **Blank lines** added or removed.
- **Order:** lists of rules, hosts or packages where order doesn't matter.

Filtering these out, by ignoring whitespace, case and blank lines, or sorting lines first when order is irrelevant, often shrinks a 200-line diff to the two lines that matter.

## Structural comparison for JSON and YAML

Line-by-line diffs struggle with structured data. These two YAML files hold exactly the same data:

```yaml
# a.yaml
image: orders:1.4
replicas: 3
env:
  LOG_LEVEL: info
```

```yaml
# b.yaml
env: { LOG_LEVEL: "info" }
replicas: 3
image: "orders:1.4"
```

A line diff shows every line as changed. A **structural diff** parses both files and compares the data, reporting changes by path:

```text
~ spec.template.spec.containers[0].image: "orders:1.4" → "orders:1.5"
+ spec.template.spec.containers[0].env.FEATURE_X: "true"
- metadata.labels.team
```

This is far more useful for Kubernetes manifests, ARM and Bicep outputs, API responses, Terraform plans exported as JSON, and application settings files.

## Comparing big files

For large files or whole directory trees, use command-line tools:

```bash
diff -u old.conf new.conf
git diff --no-index old/ new/       # works outside a repository too
```

```powershell
Compare-Object (Get-Content old.conf) (Get-Content new.conf)
```

## Make "what changed?" easy to answer

The best time to make comparisons easy is before you need them:

- **Keep configs in Git**, including network devices and appliance exports.
- **Make changes through pull requests**, so every change has a diff and a reviewer.
- **Back up device configs automatically**, ideally after every change.
- **Use infrastructure as code** so drift between declared and actual state can be detected.

## How Diff & Config Comparison helps

The [Diff & Config Comparison](https://techieshelp.com/apps/config-diff) tool is built for this kind of troubleshooting:

- **Line diff:** side-by-side highlighting with line numbers and a unified patch you can copy.
- **Noise filters:** ignore whitespace, case and blank lines, or sort lines first when order doesn't matter.
- **Structural JSON and YAML:** compares data rather than text, ignoring key order and formatting, and lists every changed path.
- **Private:** nothing is uploaded, stored or added to a link, which matters when configs contain secrets.

## Compare first, theorise later

When something breaks after a change, resist debugging from first principles. Find the last working config, compare it, and look at what's different. It's usually right there.

**[Open Diff & Config Comparison →](https://techieshelp.com/apps/config-diff)**

Clean up the formatting first with the [JSON / YAML / XML Formatter & Converter](https://techieshelp.com/apps/json-yaml-formatter), and sanitise configs before sharing them with the [Log & Config Sanitizer](https://techieshelp.com/apps/log-sanitizer).
