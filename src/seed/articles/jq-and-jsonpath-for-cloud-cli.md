---
title: "jq and JSONPath for Azure CLI, AWS CLI and kubectl Output"
slug: jq-and-jsonpath-for-cloud-cli
excerpt: "Cloud CLIs return walls of JSON. jq and JSONPath pull out exactly what you need. Here are the filters that cover most jobs, with real examples for az, aws and kubectl."
inShort: "jq filters chain with pipes: .[] iterates, select() filters and -r prints plain text for scripts. az and aws have JMESPath built in with --query, kubectl has -o jsonpath, and jq works on all of them, so build filters a step at a time against real output."
category: dev-utilities
tags: [devops, cloud]
seoTitle: "jq and JSONPath for Cloud CLI Output | Techies Help"
metaDescription: "Use jq and JSONPath to query JSON from Azure CLI, AWS CLI and kubectl: paths, select, map, group_by, raw output, and the built-in --query and -o jsonpath."
relatedApp: jq-playground
keyTakeaways:
  - "jq filters chain with pipes: .[] iterates, select() filters, and -r prints plain text for scripts."
  - "az and aws have JMESPath built in (--query); kubectl has JSONPath (-o jsonpath); jq works on all of them."
  - "Build filters a step at a time against real output, then paste them into scripts."
faqs:
  - question: "jq, JSONPath and JMESPath: what's the difference?"
    answer: "Three query languages for JSON. jq is a full language with functions and transformations. JSONPath is a simpler path syntax used by kubectl. JMESPath is what Azure CLI and AWS CLI use for --query."
  - question: "Why do my results have quotes around them?"
    answer: "jq prints JSON strings with quotes by default. Use -r for raw output when piping into other commands."
  - question: "Is jq installed by default?"
    answer: "On many Linux distributions and macOS it's a quick install (apt install jq, brew install jq). Azure Cloud Shell includes it."
---

# jq and JSONPath for Azure CLI, AWS CLI and kubectl Output

Every cloud CLI can output JSON, and it's usually far more than you need. A short filter turns 400 lines of VM details into the three names you were after.

> **Try filters live:** The free [jq & JSONPath Playground](https://techieshelp.com/apps/jq-playground) runs jq filters and JSONPath queries against pasted JSON as you type, with examples for az, aws and kubectl. Nothing leaves your browser.

## jq in five filters

| Filter | Does |
|---|---|
| `.name` | Get a field |
| `.[]` | Iterate an array |
| `.[] \| select(.location == "uksouth")` | Keep matching items |
| `map(.name)` | Transform each item |
| `group_by(.location) \| map({location: .[0].location, count: length})` | Group and count |

Add `-r` for raw strings (no quotes) and `-c` for one JSON object per line.

## Azure CLI examples

```bash
# VM names in UK South
az vm list -o json | jq -r '.[] | select(.location == "uksouth") | .name'

# Storage accounts that still allow public blob access
az storage account list -o json | jq -r '.[] | select(.allowBlobPublicAccess == true) | .name'
```

Azure CLI also has JMESPath built in, which avoids needing jq:

```bash
az vm list --query "[?location=='uksouth'].name" -o tsv
```

## AWS CLI examples

```bash
# Running instance IDs and their Name tag
aws ec2 describe-instances --output json | jq -r '.Reservations[].Instances[] | select(.State.Name == "running") | [.InstanceId, (.Tags[]? | select(.Key == "Name") | .Value)] | @tsv'
```

Or with the built-in JMESPath:

```bash
aws ec2 describe-instances --query "Reservations[].Instances[?State.Name=='running'].InstanceId" --output text
```

## kubectl examples

kubectl supports JSONPath directly:

```bash
kubectl get pods -o jsonpath='{.items[*].metadata.name}'
kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.nodeInfo.kubeletVersion}{"\n"}{end}'
```

And jq for anything more complex:

```bash
# Pods that aren't Running, with their phase
kubectl get pods -A -o json | jq -r '.items[] | select(.status.phase != "Running") | "\(.metadata.namespace)/\(.metadata.name) \(.status.phase)"'
```

## Tips

- **Build up step by step.** Start with `.`, then `.[0]`, then add the select. The playground shows the result at each step.
- **Use `?` for optional fields:** `.tags?.owner` doesn't error if tags is missing.
- **Count things:** `length` after an array, for example `[.[] | select(...)] | length`.
- **CSV and TSV:** `@csv` and `@tsv` format arrays for spreadsheets.

**[Open the jq & JSONPath Playground →](https://techieshelp.com/apps/jq-playground)**

Converting between JSON and YAML or tidying config files? Use the [JSON / YAML / XML Formatter & Converter](https://techieshelp.com/apps/json-yaml-formatter). Writing regular expressions for the `test()` function? Try the [Regex Tester](https://techieshelp.com/apps/regex-tester).
