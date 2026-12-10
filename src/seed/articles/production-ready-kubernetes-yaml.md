---
title: "Production-Ready Kubernetes YAML: Probes, Resources, Autoscaling and Security Defaults"
slug: production-ready-kubernetes-yaml
excerpt: "Most Kubernetes manifests are copied from a tutorial and never improved. Here's what a production Deployment needs: probes, resource requests, safe rolling updates, autoscaling, disruption budgets and hardened security settings."
inShort: "A production Kubernetes Deployment needs readiness and liveness probes, resource requests, safe rolling updates, a disruption budget and hardened security settings. Leave out replicas when an autoscaler manages it, and plan new exposure on Gateway API or a maintained controller, because the community ingress-nginx controller was retired in March 2026."
category: infrastructure
tags: [kubernetes, automation]
seoTitle: "Production-Ready Kubernetes YAML | Techies Help"
metaDescription: "What a production Kubernetes Deployment needs: probes, resource requests, safe rollouts, autoscaling, disruption budgets and hardened security settings."
relatedApp: kubernetes-yaml-generator
keyTakeaways:
  - "Every container needs readiness and liveness probes and resource requests. Without them, Kubernetes can't schedule or heal it properly."
  - "When an autoscaler manages a Deployment, leave out the replicas field."
  - "The community ingress-nginx controller was retired in March 2026. Plan new exposure on Gateway API or a maintained controller."
faqs:
  - question: "Should I set CPU limits?"
    answer: "Opinions differ. CPU limits can throttle a pod even when the node has spare CPU, so many teams set CPU requests and memory limits but no CPU limit. Memory limits matter more."
  - question: "Why doesn't the Deployment have a replicas field?"
    answer: "When an autoscaler manages the Deployment, setting replicas as well makes every kubectl apply reset the count. The HorizontalPodAutoscaler's min and max replicas take over."
  - question: "Where should passwords go?"
    answer: "In a Kubernetes Secret, or better an external secrets store such as Azure Key Vault or AWS Secrets Manager via the Secrets Store CSI driver or External Secrets Operator, never in a ConfigMap."
---

# Production-Ready Kubernetes YAML

Almost every Kubernetes Deployment starts as a copy of a tutorial: a name, an image, a port, and `replicas: 3`. It works, so it goes to production. Then the app takes 40 seconds to start and receives traffic after 2, a memory leak takes out a node, a rolling update drops requests, and a node drain during patching takes the whole service down.

None of these needs a service mesh or a platform team to fix. They need a dozen more lines of YAML.

> **Generate a complete manifest:** The free [Kubernetes YAML Generator](https://techieshelp.com/apps/kubernetes-yaml-generator) builds the Namespace, ConfigMap, Deployment, Service, Ingress, HorizontalPodAutoscaler and PodDisruptionBudget with production defaults, and checks for common mistakes as you type.

## Probes: tell Kubernetes when you're ready

Without probes, Kubernetes assumes a container is ready the moment it starts, and healthy for as long as the process exists.

```yaml
readinessProbe:
  httpGet: { path: /healthz/ready, port: 8080 }
  periodSeconds: 5
livenessProbe:
  httpGet: { path: /healthz/live, port: 8080 }
  initialDelaySeconds: 15
  periodSeconds: 10
startupProbe:
  httpGet: { path: /healthz/live, port: 8080 }
  failureThreshold: 30
  periodSeconds: 5
```

- **Readiness** decides whether the pod receives traffic. Fail it while starting up, or when a dependency is unavailable.
- **Liveness** decides whether to restart the container. Keep it simple: "is the process stuck?" Don't check databases here, or a database blip restarts every pod at once.
- **Startup** protects slow-starting apps from being killed by the liveness probe before they're up.

## Resources: requests and limits

```yaml
resources:
  requests: { cpu: 250m, memory: 256Mi }
  limits:   { memory: 512Mi }
```

- **Requests** are what the scheduler reserves. Without them, Kubernetes packs pods onto nodes blindly, and the autoscaler can't calculate CPU utilisation.
- **Memory limits** stop one leaking pod from exhausting a node. When a pod exceeds its limit, it's killed (OOMKilled) rather than taking down its neighbours.
- **CPU limits** are debated. They can throttle a pod even when the node has idle CPU, hurting latency. Many teams set CPU requests and memory limits, but no CPU limit.

A classic typo: `memory: 512m` means 512 **milli**bytes, not megabytes. Use `Mi` or `Gi`.

## Rolling updates with no dropped requests

```yaml
strategy:
  type: RollingUpdate
  rollingUpdate: { maxUnavailable: 0, maxSurge: 1 }
```

`maxUnavailable: 0` means a new pod must be ready before an old one is removed. Combined with a readiness probe, users don't see errors during deployments.

## Spread pods across nodes and zones

```yaml
topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: topology.kubernetes.io/zone
    whenUnsatisfiable: ScheduleAnyway
    labelSelector: { matchLabels: { app: orders } }
```

Three replicas on the same node aren't highly available. Spread constraints keep them on different nodes and zones.

## Autoscaling and disruption budgets

A **HorizontalPodAutoscaler** adds and removes pods based on CPU (or other metrics):

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
spec:
  minReplicas: 3
  maxReplicas: 10
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 70 } }
```

When an HPA manages a Deployment, **remove `replicas` from the Deployment**. Otherwise, every `kubectl apply` resets the count to that value, fighting the autoscaler.

A **PodDisruptionBudget** stops voluntary disruptions, such as node drains during patching or cluster upgrades, from taking too many pods at once:

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
spec:
  minAvailable: 2
  selector: { matchLabels: { app: orders } }
```

## Security defaults

The restricted **Pod Security Standard** is achievable for most apps:

```yaml
securityContext:
  runAsNonRoot: true
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities: { drop: ["ALL"] }
  seccompProfile: { type: RuntimeDefault }
```

Mount an `emptyDir` volume for any path the app genuinely needs to write to, such as `/tmp`.

**Secrets** don't belong in ConfigMaps or plain `env` values in the manifest. Use Kubernetes Secrets at minimum, or better, an external store such as Azure Key Vault or AWS Secrets Manager via the Secrets Store CSI driver or External Secrets Operator.

## Exposing the app: Ingress and Gateway API

The community **ingress-nginx** controller, which about half of clusters relied on, was **retired in March 2026**. Existing installations still run, but they get no more releases or security fixes. The Kubernetes project recommends moving to **Gateway API**, its modern replacement for Ingress, or to another maintained controller.

The Ingress resource itself isn't going anywhere, and many controllers still support it. But for new services, plan exposure on a maintained controller, and treat any remaining ingress-nginx as a priority to replace.

## Test before you apply

```bash
kubectl apply -f app.yaml --dry-run=server
kubectl diff -f app.yaml
```

A server-side dry run validates the manifest against the cluster's actual API and admission policies, catching errors that a local syntax check misses.

## How the Kubernetes YAML Generator helps

The [Kubernetes YAML Generator](https://techieshelp.com/apps/kubernetes-yaml-generator) gives you all of this in one file:

- **Everything an app needs:** Namespace, ConfigMap, Deployment, Service, Ingress with TLS, HorizontalPodAutoscaler and PodDisruptionBudget.
- **Production defaults:** readiness and liveness probes, resource requests and limits, zero-downtime rolling updates and spreading across nodes.
- **Hardened:** optional restricted Pod Security Standard settings.
- **Checked as you type:** catches invalid names, memory in `m` instead of `Mi`, limits below requests, an autoscaler without a CPU request and secrets in plain env vars.

## Better YAML, fewer 3am pages

Most Kubernetes incidents in small and medium clusters come from missing basics, not exotic bugs. Get the basics into every manifest.

**[Open the Kubernetes YAML Generator →](https://techieshelp.com/apps/kubernetes-yaml-generator)**

Validating or converting your YAML? Use the [JSON / YAML / XML Formatter & Converter](https://techieshelp.com/apps/json-yaml-formatter), and compare versions with [Diff & Config Comparison](https://techieshelp.com/apps/config-diff). Not sure Kubernetes is the right platform? Try the [Cloud Architecture & Service Selector](https://techieshelp.com/apps/cloud-service-selector).
