---
title: "JSON vs YAML vs XML: Common Syntax Errors, the Norway Problem and Converting Safely"
slug: json-yaml-xml-errors-conversion
excerpt: "A trailing comma breaks your JSON, a tab breaks your YAML, and \"NO\" turns into false. Here's a practical guide to the config formats every engineer edits daily, the errors that catch everyone, and how to convert between them without losing anything."
inShort: "Most invalid JSON comes from trailing commas, single quotes or comments, while YAML forbids tabs for indentation and older parsers turn yes, no, on and off into booleans (the Norway problem). Converting YAML to JSON loses comments and expands anchors, because JSON has no equivalent."
category: dev-utilities
tags: [json-yaml]
seoTitle: "JSON vs YAML vs XML: Errors & Conversion | Techies Help"
metaDescription: "The syntax errors that break JSON, YAML and XML, the YAML Norway problem, and what you lose when you convert between JSON and YAML, with how to avoid it."
relatedApp: json-yaml-formatter
keyTakeaways:
  - "Most invalid JSON comes from trailing commas, single quotes or comments."
  - "YAML is indentation-sensitive, forbids tabs for indentation, and older parsers turn yes, no, on and off into booleans."
  - "Converting YAML to JSON loses comments and expands anchors, because JSON has no equivalent."
faqs:
  - question: "Why is my JSON invalid?"
    answer: "The most common causes are trailing commas, single quotes instead of double quotes, and comments. A good validator shows the line and column of the problem."
  - question: "Will 'no' or 'yes' be turned into booleans?"
    answer: "In YAML 1.2, only true and false are booleans. Older YAML 1.1 parsers treat yes/no/on/off as booleans (the 'Norway problem'), so quote them if another tool reads the file."
  - question: "Why did my YAML comments disappear when converting to JSON?"
    answer: "JSON has no comment syntax, so comments can't be carried over. Anchors and aliases are expanded for the same reason."
---

# JSON vs YAML vs XML: Errors, Gotchas and Safe Conversion

Modern infrastructure runs on configuration files. Kubernetes manifests and Ansible playbooks are YAML. API payloads, ARM templates and `package.json` are JSON. Older enterprise systems, .NET config files and SAML metadata are XML. Most engineers edit all three in a typical week.

Each format has its own way of breaking, usually just before a deployment, with an error message pointing at the wrong line.

> **Format, validate and convert:** The free [JSON / YAML / XML Formatter & Converter](https://techieshelp.com/apps/json-yaml-formatter) pretty-prints, minifies and validates all three, converts JSON and YAML both ways, and explains errors with the line and column. It runs in your browser, so secrets in configs stay private.

## JSON: strict and simple

JSON's rules are short and unforgiving:

- **Double quotes only** for keys and strings. `'name'` is invalid.
- **No trailing commas.** `{"a": 1, "b": 2,}` is invalid.
- **No comments.** `//` and `/* */` aren't allowed.
- **Keys must be strings.** Unquoted keys are JavaScript, not JSON.
- **Limited types:** string, number, boolean, null, object and array. No dates, no undefined.

```json
{
  "name": "orders-api",
  "replicas": 3,
  "debug": false,
  "tags": ["prod", "uk"]
}
```

Those three mistakes, trailing commas, single quotes and comments, account for most "invalid JSON" errors, especially in files people edit by hand. Some tools accept "JSON with comments" (JSONC), such as VS Code settings and `tsconfig.json`, which adds to the confusion.

## YAML: readable and treacherous

YAML is designed for humans, which makes it pleasant to read and easy to break.

**Indentation is structure.** A misaligned line changes meaning or fails to parse. And **tabs aren't allowed for indentation**, only spaces. A tab pasted from a document is invisible and fatal.

**The Norway problem.** In YAML 1.1, which many tools still use, `yes`, `no`, `on`, `off`, `y` and `n` are booleans. So a list of country codes turns Norway into `false`:

```yaml
countries: [GB, IE, NO]   # YAML 1.1 parsers read NO as false
```

YAML 1.2 fixed this, so only `true` and `false` are booleans. But you don't always know which version a tool uses, so **quote anything that could be misread**: `"NO"`, `"on"`, `"yes"`.

**Other type surprises:**

- `version: 1.10` becomes the number `1.1`. Quote version strings.
- `port: 0800` may be read as an octal number in YAML 1.1.
- `time: 12:30` can be read as a base-60 number by YAML 1.1 parsers.
- An empty value is `null`, not an empty string.

**Multi-line strings** have their own syntax: `|` keeps line breaks, `>` folds them into spaces. Both are useful for scripts and certificates embedded in config.

## XML: verbose but precise

XML is less fashionable but still everywhere, and its strictness is a feature:

- Every opening tag needs a matching closing tag, and tags are **case-sensitive**.
- Attribute values must be quoted.
- Special characters must be escaped: `&amp;`, `&lt;`, `&gt;`, `&quot;`.
- There must be exactly **one root element**.

Most XML errors are unescaped ampersands (often in URLs) and mismatched tags.

## Converting between formats

**JSON to YAML** is lossless: YAML is a superset of JSON, so any valid JSON is valid YAML 1.2. It's the easy direction, handy when you have an API payload and need a Kubernetes manifest or Ansible variables.

**YAML to JSON** loses things JSON can't represent:

- **Comments** disappear. JSON has no comment syntax.
- **Anchors and aliases** (`&default` and `*default`) are expanded into full copies.
- **Multi-line strings** become single strings with `\n`.

That's fine for feeding data to an API, but don't round-trip a heavily commented YAML file through JSON and expect the comments back.

## Formatting for humans and for diffs

- **Pretty-print** configs you'll read and review.
- **Minify** payloads you'll send over the wire or embed in something else.
- **Sort keys** before comparing two configs, so differences in key order don't hide the real changes.
- **Pick an indent and stick to it** across a repository. Two spaces is the common choice for YAML and JSON.

## Keep secrets out of online formatters

Configs often contain connection strings, keys and passwords. Pasting them into a random online formatter sends them to someone else's server. Use a tool that runs locally, or in your browser without uploading anything.

## How the JSON / YAML / XML Formatter & Converter helps

The [JSON / YAML / XML Formatter & Converter](https://techieshelp.com/apps/json-yaml-formatter) covers the daily jobs:

- **Format, minify, validate:** pretty-print or minify JSON, YAML and XML with 2-space, 4-space or tab indentation.
- **Convert JSON ↔ YAML:** turn a JSON payload into YAML for Kubernetes or Ansible, or the other way round.
- **Errors you can fix:** plain-English messages with the line and column, and a button that jumps straight there.
- **Private:** everything is processed in your browser. Nothing is uploaded or stored.

It parses YAML 1.2, so `no` stays a string, but quote it anyway if other tools will read the file.

## Validate before you deploy

A ten-second validation catches the trailing comma or stray tab before your pipeline does, or before production does.

**[Open the JSON / YAML / XML Formatter & Converter →](https://techieshelp.com/apps/json-yaml-formatter)**

Comparing two versions of a config? [Diff & Config Comparison](https://techieshelp.com/apps/config-diff) does a structural diff that ignores key order. Writing Kubernetes manifests? Start with the [Kubernetes YAML Generator](https://techieshelp.com/apps/kubernetes-yaml-generator).
