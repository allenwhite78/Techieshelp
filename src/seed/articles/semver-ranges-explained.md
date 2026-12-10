---
title: "Semver Ranges Explained: Caret, Tilde and What npm Installs"
slug: semver-ranges-explained
excerpt: "^1.2.3 and ~1.2.3 look almost the same but allow very different updates. Here's how semantic versioning and npm-style ranges work, including the 0.x and pre-release rules that catch people out."
inShort: "In npm, ^1.2.3 allows any 1.x.x from 1.2.3 upwards while ~1.2.3 allows only 1.2.x, and for 0.x versions the caret is stricter: ^0.2.3 means below 0.3.0. Ranges decide what can be installed and the lock file decides what is installed, so commit it."
category: dev-utilities
tags: [devops]
seoTitle: "Semver Ranges Explained: ^ vs ~ | Techies Help"
metaDescription: "How semantic versioning ranges work: caret vs tilde, x-ranges, hyphen ranges, the special rules for 0.x versions and pre-releases, and lock files."
relatedApp: semver-range-tester
keyTakeaways:
  - "^1.2.3 allows any 1.x.x from 1.2.3 upwards; ~1.2.3 allows only 1.2.x from 1.2.3 upwards."
  - "For 0.x versions the caret is stricter: ^0.2.3 means below 0.3.0."
  - "Ranges decide what can be installed; the lock file decides what is installed. Commit it."
faqs:
  - question: "What does semantic versioning promise?"
    answer: "MAJOR.MINOR.PATCH: a major bump may break your code, a minor adds features without breaking, and a patch only fixes bugs. It's a promise from the maintainer, not a guarantee."
  - question: "Why didn't ^1.2.3 install 1.5.0-beta.1?"
    answer: "Pre-releases only match a range if the range itself includes a pre-release on the same major.minor.patch. This stops betas sneaking into normal installs."
  - question: "Should I pin exact versions?"
    answer: "For applications, ranges plus a committed lock file give repeatable installs and easy updates. Exact pins are common for tools in CI and for packages with a history of breaking changes."
---

# Semver Ranges Explained: Caret, Tilde and What npm Installs

Every `package.json` is full of version ranges like `^4.18.2` and `~2.1.0`. They decide which updates you get automatically, and getting them wrong means either missing security fixes or picking up a breaking change on a Friday afternoon.

> **Test a range:** The free [Semver Range Tester](https://techieshelp.com/apps/semver-range-tester) explains any npm-style range in plain English and shows which versions in a list it matches.

## Semantic versioning in one line

**MAJOR.MINOR.PATCH**, for example 4.18.2:

- **Major** (4): breaking changes.
- **Minor** (18): new features, backwards compatible.
- **Patch** (2): bug fixes only.

## The range operators

| Range | Means | Matches |
|---|---|---|
| `1.2.3` | exactly | 1.2.3 |
| `^1.2.3` | same major | ≥1.2.3 <2.0.0 |
| `~1.2.3` | same minor | ≥1.2.3 <1.3.0 |
| `1.2.x` or `1.2` | any patch | ≥1.2.0 <1.3.0 |
| `1.x` or `1` | any minor | ≥1.0.0 <2.0.0 |
| `1.2.3 - 2.3.4` | hyphen range | ≥1.2.3 ≤2.3.4 |
| `>=1.2.3 <1.5.0` | comparator set | both must hold |
| `^1.2.3 \|\| ^2.0.0` | either | union of both |

The caret is npm's default when you run `npm install package`.

## The 0.x trap

Before 1.0.0, anything may change at any time, so the caret gets stricter:

- `^0.2.3` means ≥0.2.3 <0.3.0 (only patches).
- `^0.0.3` means exactly 0.0.3.

Many popular packages stayed on 0.x for years, so this matters more than it sounds.

## Pre-releases

A version like `2.0.0-beta.1` sorts before `2.0.0`. Pre-releases are excluded from ranges unless the range names a pre-release on the same version: `^2.0.0-beta.1` matches `2.0.0-beta.2` and `2.0.0`, but `^1.9.0` never matches `2.0.0-beta.1` or `1.10.0-rc.1`.

## Ranges vs lock files

The range in `package.json` says what's acceptable. The lock file (`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`) records exactly what was installed. Commit the lock file and use `npm ci` in pipelines so every build installs the same versions. Update deliberately with `npm update` or a bot such as Dependabot or Renovate.

## Other ecosystems

The same ideas appear elsewhere with different syntax: Python uses `~=` (compatible release) and `>=,<`; Cargo uses caret by default; NuGet uses interval notation like `[1.2,2.0)`.

**[Open the Semver Range Tester →](https://techieshelp.com/apps/semver-range-tester)**

Building the pipeline that installs them? Start with the [CI/CD Pipeline YAML Generator](https://techieshelp.com/apps/cicd-pipeline-generator).
