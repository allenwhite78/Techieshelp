import type { Scene } from '../types'

/**
 * No. 177 (handoff part 2 §3.11, no. 168): the GitOps reconcile loop with Argo CD or Flux: CI builds an image,
 * a commit to the config repo changes the desired state, the controller syncs, self-heals drift, and a revert
 * rolls back. Names are fictional.
 */
const B = { w: 180, h: 80 }
export const gitopsReconcileLoop: Scene = {
  slug: 'gitops-reconcile-loop',
  title: 'GitOps reconcile loop',
  summary: 'How GitOps deploys to Kubernetes: CI builds an image, a commit to the config repo changes the desired state, and a controller such as Argo CD or Flux pulls it into the cluster, heals drift and rolls back with a git revert.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'k8s', kind: 'archimate:grouping', label: 'Kubernetes cluster', x: 700, y: 180, w: 480, h: 420 }],
  nodes: [
    { id: 'dev', kind: 'archimate:business-actor', label: 'Developer', x: 20, y: 40, ...B },
    { id: 'app', kind: 'archimate:artifact', label: 'App repo', sublabel: 'source code', x: 260, y: 40, ...B },
    { id: 'ci', kind: 'archimate:application-process', label: 'CI pipeline', sublabel: 'build and test', x: 500, y: 40, ...B },
    { id: 'reg', kind: 'archimate:artifact', label: 'Image registry', sublabel: 'orders:1.8.0', x: 740, y: 40, ...B },
    { id: 'cfg', kind: 'archimate:artifact', label: 'Config repo', sublabel: 'manifests · desired state', x: 260, y: 300, ...B },
    { id: 'ctl', kind: 'archimate:system-software', label: 'GitOps controller', sublabel: 'Argo CD or Flux', x: 740, y: 230, ...B },
    { id: 'kapi', kind: 'archimate:system-software', label: 'Kubernetes API', x: 740, y: 400, ...B },
    { id: 'pods', kind: 'archimate:node', label: 'orders deployment', sublabel: '3 pods · 1.7.2', x: 980, y: 400, w: 180, h: 80 },
    { id: 'ops', kind: 'archimate:business-actor', label: 'kubectl edit', x: 980, y: 520, w: 180, h: 60, hidden: true },
  ],
  edges: [
    { id: 'd-a', from: 'dev', to: 'app', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'merge' },
    { id: 'a-ci', from: 'app', to: 'ci', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'ci-r', from: 'ci', to: 'reg', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'push' },
    { id: 'ci-c', from: 'ci', to: 'cfg', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: [[590, 220], [350, 220]], text: 'bump tag' },
    { id: 'ctl-c', from: 'ctl', to: 'cfg', kind: 'archimate:access', fromSide: 'left', toSide: 'right', route: [[600, 270], [600, 340]], text: 'pull' },
    { id: 'ctl-k', from: 'ctl', to: 'kapi', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'apply' },
    { id: 'k-p', from: 'kapi', to: 'pods', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p-r', from: 'pods', to: 'reg', kind: 'archimate:access', fromSide: 'top', toSide: 'right', route: [[1070, 80]], text: 'pull image' },
    { id: 'o-p', from: 'ops', to: 'pods', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'build', title: 'CI builds, but does not deploy',
      caption: 'A merged change triggers CI, which tests the code and pushes image orders:1.8.0 to the registry. In GitOps the pipeline has no credentials for the cluster at all.',
      actions: [{ do: 'packet', edge: 'd-a' }, { do: 'packet', edge: 'a-ci', at: 500 }, { do: 'packet', edge: 'ci-r', label: '1.8.0', at: 1000 }],
    },
    {
      id: 'desired', title: 'Change the desired state in Git',
      caption: 'CI, or a developer, opens a pull request that changes the image tag in the config repo from 1.7.2 to 1.8.0. Git now holds the desired state, reviewed and with history.',
      actions: [{ do: 'packet', edge: 'ci-c', label: 'tag 1.8.0' }, { do: 'morph', target: 'cfg', to: { sublabel: 'desired: 1.8.0' }, at: 800 }],
    },
    {
      id: 'compare', title: 'The controller compares',
      caption: 'Inside the cluster the controller pulls the config repo every few minutes, or on a webhook, and compares it with what is running. 1.8.0 in Git, 1.7.2 live: the app is OutOfSync.',
      actions: [{ do: 'packet', edge: 'ctl-c', label: 'pull' }, { do: 'badge', target: 'ctl', text: 'OutOfSync', tone: 'warn', at: 800 }],
    },
    {
      id: 'sync', title: 'Sync',
      caption: 'The controller applies the manifests through the Kubernetes API. The deployment rolls out new pods that pull the 1.8.0 image, and the controller waits for them to report healthy.',
      actions: [{ do: 'packet', edge: 'ctl-k', label: 'apply' }, { do: 'packet', edge: 'k-p', at: 500 }, { do: 'packet', edge: 'p-r', label: '1.8.0', at: 900 }, { do: 'morph', target: 'pods', to: { sublabel: '3 pods · 1.8.0' }, at: 1300 }, { do: 'badge', target: 'ctl', text: 'Synced, Healthy', tone: 'ok', at: 1500 }],
    },
    {
      id: 'drift', title: 'Someone edits the cluster directly',
      caption: 'During an incident someone scales the deployment to 10 replicas with kubectl. The live cluster no longer matches Git.',
      actions: [{ do: 'show', target: ['ops', 'o-p'] }, { do: 'packet', edge: 'o-p', label: 'replicas: 10' }, { do: 'morph', target: 'pods', to: { sublabel: '10 pods · 1.8.0' }, at: 600 }, { do: 'badge', target: 'ctl', text: 'OutOfSync', tone: 'warn', at: 1000 }],
    },
    {
      id: 'heal', title: 'Self-heal',
      caption: 'With self-heal on, the controller puts the cluster back to what Git says: 3 replicas. A lasting change has to go through a pull request, so Git stays the single source of truth.',
      actions: [{ do: 'packet', edge: 'ctl-k', label: 'reconcile' }, { do: 'morph', target: 'pods', to: { sublabel: '3 pods · 1.8.0' }, at: 600 }, { do: 'badge', target: 'ctl', text: 'Synced', tone: 'ok', at: 900 }],
    },
    {
      id: 'rollback', title: 'Roll back with git revert',
      caption: '1.8.0 has a bug. Reverting the commit in the config repo sets the desired tag back to 1.7.2, and the same loop rolls the cluster back. The audit trail is the Git log.',
      actions: [{ do: 'morph', target: 'cfg', to: { sublabel: 'desired: 1.7.2 (revert)' } }, { do: 'packet', edge: 'ctl-c', label: 'pull', at: 500 }, { do: 'packet', edge: 'ctl-k', at: 1000 }, { do: 'morph', target: 'pods', to: { sublabel: '3 pods · 1.7.2' }, at: 1400 }],
    },
  ],
  transcript: 'GitOps principles (declarative, versioned, pulled automatically, continuously reconciled) from the OpenGitOps project, and the sync, health and self-heal behaviour of Argo CD and Flux as described in their documentation, explained in our own words. App names and versions are fictional.',
  related: { tools: ['kubernetes-yaml-generator', 'cicd-pipeline-generator', 'dockerfile-generator'], articles: ['production-ready-kubernetes-yaml', 'secure-cicd-pipelines-github-actions-azure-devops'], walkthroughs: ['iac-plan-apply-drift', 'container-build-deploy', 'kubernetes-service-request'] },
}
