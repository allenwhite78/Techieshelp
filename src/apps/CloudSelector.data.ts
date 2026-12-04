import type { Candidate, Question } from './kit/advisor'

const NO = -Infinity
export const CANDIDATES: Candidate[] = [
  { id: 'static', name: 'Static hosting + CDN', summary: 'Pre-built HTML, CSS and JavaScript served from object storage through a CDN.', examples: { AWS: 'S3 + CloudFront, Amplify Hosting', Azure: 'Static Web Apps, Blob Storage + Front Door', GCP: 'Cloud Storage + Cloud CDN, Firebase Hosting' }, strengths: ['Almost free at low traffic'], watch: ['Anything dynamic needs an API elsewhere'] },
  { id: 'functions', name: 'Serverless functions', summary: 'Code runs per request or event and scales to zero; you pay per execution.', examples: { AWS: 'Lambda (+ API Gateway, EventBridge)', Azure: 'Azure Functions (Flex Consumption)', GCP: 'Cloud Run functions' }, watch: ['Cold starts', 'Execution time limits', 'Harder local testing'] },
  { id: 'containers', name: 'Serverless containers', summary: 'Run any container image without managing servers or a Kubernetes cluster; scales to zero.', examples: { AWS: 'App Runner, ECS on Fargate', Azure: 'Azure Container Apps', GCP: 'Cloud Run' }, watch: ['Less control than Kubernetes'] },
  { id: 'paas', name: 'PaaS web app hosting', summary: 'Upload code for a supported runtime; the platform handles servers, patching, scaling and TLS.', examples: { AWS: 'Elastic Beanstalk', Azure: 'App Service', GCP: 'App Engine' }, watch: ['Runtime and OS choices are limited'] },
  { id: 'k8s', name: 'Managed Kubernetes', summary: 'A managed control plane for many containerised services with full orchestration control.', examples: { AWS: 'EKS', Azure: 'AKS', GCP: 'GKE (Autopilot)' }, watch: ['Needs platform engineering skills', 'Cluster cost even when idle'] },
  { id: 'vms', name: 'Virtual machines (with auto-scaling)', summary: 'Full control of the OS: the closest match to on-premises servers.', examples: { AWS: 'EC2 + Auto Scaling groups', Azure: 'Virtual Machines + Scale Sets', GCP: 'Compute Engine + managed instance groups' }, watch: ['You patch and manage the OS'] },
  { id: 'batch', name: 'Managed batch', summary: 'Queue large numbers of jobs and let the service provision compute, including spot capacity.', examples: { AWS: 'AWS Batch', Azure: 'Azure Batch', GCP: 'Cloud Batch' }, watch: ['Not for request/response workloads'] },
]

export const QUESTIONS: Question[] = [
  { id: 'kind', text: 'What are you running?', choices: [
    { v: 'site', label: 'Website with no server code', effects: [{ c: 'static', w: 6, why: 'No server code to run' }, { c: 'paas', w: 1 }, { c: 'batch', w: NO, why: 'Not a batch workload' }] },
    { v: 'web', label: 'Web app or API', effects: [{ c: 'paas', w: 3, why: 'Built for web apps and APIs' }, { c: 'containers', w: 3, why: 'Good fit for HTTP services' }, { c: 'functions', w: 2 }, { c: 'k8s', w: 1 }, { c: 'vms', w: 1 }, { c: 'static', w: NO, why: 'Needs server-side code' }, { c: 'batch', w: NO, why: 'Not request/response' }] },
    { v: 'micro', label: 'Many microservices', effects: [{ c: 'k8s', w: 4, why: 'Orchestrates many services, service discovery and rollouts' }, { c: 'containers', w: 3, why: 'Runs many container services without a cluster to manage' }, { c: 'static', w: NO }, { c: 'batch', w: NO }] },
    { v: 'events', label: 'Event processing (queues, files, webhooks)', effects: [{ c: 'functions', w: 5, why: 'Triggered directly by events and queues' }, { c: 'containers', w: 2 }, { c: 'static', w: NO }] },
    { v: 'jobs', label: 'Batch or scheduled jobs', effects: [{ c: 'batch', w: 4, why: 'Designed for queues of compute jobs' }, { c: 'functions', w: 2, why: 'Fine for short scheduled tasks' }, { c: 'containers', w: 2, why: 'Scheduled container jobs' }, { c: 'static', w: NO }] },
    { v: 'legacy', label: 'Existing server app (lift and shift)', effects: [{ c: 'vms', w: 6, why: 'Runs the app unchanged' }, { c: 'static', w: NO }, { c: 'functions', w: NO, why: 'Would need rewriting' }] },
  ] },
  { id: 'state', text: 'Does it keep state on the server?', choices: [
    { v: 'stateless', label: 'No, state is in a database or cache', effects: [{ c: 'functions', w: 1 }, { c: 'containers', w: 1 }, { c: 'paas', w: 1 }] },
    { v: 'stateful', label: 'Yes, local disk or in-memory sessions', effects: [{ c: 'vms', w: 3, why: 'Keeps local state between requests' }, { c: 'k8s', w: 1, why: 'StatefulSets with persistent volumes' }, { c: 'functions', w: -4, why: 'Functions are stateless' }, { c: 'containers', w: -2, why: 'Instances come and go' }] },
  ] },
  { id: 'traffic', text: 'What does traffic look like?', choices: [
    { v: 'steady', label: 'Steady, all day', effects: [{ c: 'vms', w: 2, why: 'Reserved VMs are cheapest for constant load' }, { c: 'paas', w: 2 }, { c: 'k8s', w: 1 }, { c: 'functions', w: -1, why: 'Per-request pricing gets expensive at constant high load' }] },
    { v: 'spiky', label: 'Spiky or unpredictable', effects: [{ c: 'functions', w: 3, why: 'Scales instantly with demand' }, { c: 'containers', w: 3, why: 'Scales quickly, including to zero' }, { c: 'vms', w: -1 }] },
    { v: 'idle', label: 'Often idle', effects: [{ c: 'functions', w: 4, why: 'Costs nothing when idle' }, { c: 'containers', w: 3, why: 'Scales to zero' }, { c: 'static', w: 2 }, { c: 'k8s', w: -2, why: 'A cluster costs money even when idle' }, { c: 'vms', w: -2 }] },
  ] },
  { id: 'ops', text: 'How much do you want to manage?', choices: [
    { v: 'none', label: 'As little as possible', effects: [{ c: 'functions', w: 3 }, { c: 'containers', w: 3 }, { c: 'paas', w: 3, why: 'Platform handles patching and scaling' }, { c: 'static', w: 3 }, { c: 'k8s', w: -3, why: 'Clusters need ongoing care' }, { c: 'vms', w: -3, why: 'You own OS patching' }] },
    { v: 'some', label: 'Some, with a small platform team', effects: [{ c: 'containers', w: 1 }, { c: 'k8s', w: 1 }] },
    { v: 'full', label: 'Full control', effects: [{ c: 'k8s', w: 3, why: 'Fine-grained control of networking and scheduling' }, { c: 'vms', w: 3, why: 'Total control of the OS' }] },
  ] },
  { id: 'needs', text: 'Any of these?', multi: true, choices: [
    { v: 'long', label: 'Tasks over 15 minutes', effects: [{ c: 'functions', w: -5, why: 'Function time limits (around 10–15 min, longer only on premium plans)' }, { c: 'batch', w: 2 }] },
    { v: 'gpu', label: 'GPUs', effects: [{ c: 'vms', w: 2, why: 'Full GPU instance choice' }, { c: 'k8s', w: 2, why: 'GPU node pools' }, { c: 'batch', w: 2 }, { c: 'functions', w: NO, why: 'No GPU support' }, { c: 'paas', w: -3 }] },
    { v: 'os', label: 'Specific OS, drivers or kernel', effects: [{ c: 'vms', w: 4, why: 'Any OS image' }, { c: 'functions', w: NO, why: 'No OS control' }, { c: 'paas', w: NO, why: 'No OS control' }, { c: 'containers', w: -2 }] },
    { v: 'latency', label: 'Very low latency on every request', effects: [{ c: 'functions', w: -3, why: 'Cold starts add latency unless pre-warmed' }, { c: 'containers', w: -1, why: 'Keep a minimum instance warm' }, { c: 'vms', w: 1 }, { c: 'k8s', w: 1 }] },
    { v: 'portable', label: 'Must stay portable between clouds', effects: [{ c: 'k8s', w: 3, why: 'Same Kubernetes APIs on every cloud' }, { c: 'containers', w: 2, why: 'Standard container images' }, { c: 'functions', w: -2, why: 'Function triggers and bindings are cloud-specific' }, { c: 'paas', w: -1 }] },
  ] },
]
