import type { Scene } from '../types'

/**
 * No. 163 (handoff part 2 §3.10): the MLOps lifecycle. Data validation, features, training and evaluation, a model
 * registry, serving, monitoring for drift and a retraining trigger, then CI/CD for the pipeline itself: Google Cloud's
 * MLOps levels 0–2. ArchiMate application, business and data elements; the ticket-routing model is fictional.
 */
const B = { w: 200, h: 80 }
export const mlopsLifecycle: Scene = {
  slug: 'mlops-lifecycle',
  title: 'The MLOps lifecycle',
  summary: 'How a machine learning model gets from a notebook to production and stays good: validated data, shared features, training and evaluation, a model registry, careful deployment, drift monitoring, retraining and CI/CD for the pipeline.',
  category: 'ai',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  groups: [{ id: 'pipe', kind: 'archimate:grouping', label: 'Training pipeline', x: 240, y: 20, w: 940, h: 160, hidden: true }],
  nodes: [
    { id: 'data', kind: 'archimate:data-object', label: 'Ticket history', sublabel: 'text → team that resolved it', x: 20, y: 60, ...B },
    { id: 'val', kind: 'archimate:application-function', label: 'Validate data', x: 260, y: 70, ...B, hidden: true },
    { id: 'feat', kind: 'archimate:application-function', label: 'Prepare features', x: 490, y: 70, ...B, hidden: true },
    { id: 'train', kind: 'archimate:application-function', label: 'Train', x: 720, y: 70, ...B, hidden: true },
    { id: 'eval', kind: 'archimate:application-function', label: 'Evaluate vs current model', x: 950, y: 70, w: 210, h: 80, hidden: true },
    { id: 'reg', kind: 'archimate:data-object', label: 'Model registry', sublabel: 'versions, metrics, lineage', x: 950, y: 260, w: 210, h: 80, hidden: true },
    { id: 'serve', kind: 'archimate:application-component', label: 'Ticket-routing service', x: 720, y: 260, ...B, hidden: true },
    { id: 'mon', kind: 'archimate:application-function', label: 'Monitor', sublabel: 'drift, accuracy, latency', x: 490, y: 260, ...B, hidden: true },
    { id: 'trig', kind: 'archimate:business-event', label: 'Retrain trigger', x: 260, y: 260, ...B, hidden: true },
    { id: 'users', kind: 'archimate:business-actor', label: 'Service desk', x: 720, y: 450, ...B, hidden: true },
    { id: 'ci', kind: 'archimate:application-component', label: 'CI/CD for the pipeline', sublabel: 'tests and deploys pipeline code', x: 20, y: 450, w: 210, h: 80, hidden: true },
  ],
  edges: [
    { id: 'd-v', from: 'data', to: 'val', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'v-f', from: 'val', to: 'feat', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'f-t', from: 'feat', to: 'train', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 't-e', from: 'train', to: 'eval', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-r', from: 'eval', to: 'reg', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'r-s', from: 'reg', to: 'serve', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'deploy', hidden: true },
    { id: 's-u', from: 'serve', to: 'users', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 's-m', from: 'serve', to: 'mon', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'm-t', from: 'mon', to: 'trig', kind: 'archimate:triggering', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 't-v', from: 'trig', to: 'val', kind: 'archimate:triggering', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'run again', hidden: true },
    { id: 'ci-d', from: 'ci', to: 'data', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'manual', title: 'Level 0: a notebook and a handover',
      caption: 'Many teams start by training a model by hand in a notebook and handing the file to engineers to deploy. It works once, but retraining is slow and nobody is watching whether the model is still right.',
      actions: [{ do: 'highlight', target: 'data', colour: 'amber' }],
    },
    {
      id: 'validate', title: 'Validate the data first',
      caption: 'The pipeline checks each batch of data before training: expected columns, types and ranges, missing values and sudden shifts. Bad data stops here rather than becoming a bad model.',
      actions: [{ do: 'show', target: ['pipe', 'val'] }, { do: 'draw', edge: 'd-v', at: 300 }, { do: 'packet', edge: 'd-v', label: 'new batch', at: 600 }],
    },
    {
      id: 'features', title: 'Prepare features the same way twice',
      caption: 'Features (the inputs the model uses) must be computed the same way in training and in production. Sharing the code, or a feature store, avoids training-serving skew.',
      actions: [{ do: 'show', target: 'feat' }, { do: 'draw', edge: 'v-f', at: 300 }, { do: 'packet', edge: 'v-f', at: 600 }],
    },
    {
      id: 'train', title: 'Train and evaluate',
      caption: 'The model is trained, then tested on data it hasn’t seen and compared with the model in production. It only moves on if it is better, or at least no worse, on the measures that matter.',
      actions: [{ do: 'show', target: ['train', 'eval'] }, { do: 'draw', edge: 'f-t', at: 300 }, { do: 'draw', edge: 't-e', at: 600 }, { do: 'packet', edge: 't-e', label: 'candidate', at: 900 }, { do: 'badge', target: 'eval', text: 'Accuracy 91% vs 89%', tone: 'ok', at: 1700 }],
    },
    {
      id: 'registry', title: 'Register the model',
      caption: 'The registry stores each model version with its metrics, the data and code that produced it, and who approved it, so any prediction can be traced back and any version restored.',
      actions: [{ do: 'show', target: 'reg' }, { do: 'draw', edge: 'e-r', at: 300 }, { do: 'packet', edge: 'e-r', label: 'v14', at: 600 }],
    },
    {
      id: 'deploy', title: 'Deploy carefully',
      caption: 'The new version is released gradually, for example as a canary to a share of tickets or in shadow mode alongside the old one, with a quick way back.',
      actions: [{ do: 'show', target: ['serve', 'users'] }, { do: 'draw', edge: 'r-s', at: 300 }, { do: 'draw', edge: 's-u', at: 600 }, { do: 'packet', edge: 'r-s', label: 'v14', at: 700 }],
    },
    {
      id: 'monitor', title: 'Monitor for drift',
      caption: 'The world changes: a new product launches and tickets mention things the model never saw. Monitoring compares live inputs and outcomes with training, and spots accuracy dropping.',
      actions: [{ do: 'show', target: 'mon' }, { do: 'draw', edge: 's-m', at: 300 }, { do: 'packet', edge: 's-m', label: 'live data', at: 600 }, { do: 'badge', target: 'mon', text: 'Drift detected', tone: 'warn', at: 1400 }],
    },
    {
      id: 'retrain', title: 'Level 1: retrain automatically',
      caption: 'Drift, a schedule or new labelled data triggers the same pipeline to run again: continuous training. The steps are automated, so retraining takes hours, not weeks.',
      actions: [{ do: 'show', target: 'trig' }, { do: 'draw', edge: 'm-t', at: 300 }, { do: 'draw', edge: 't-v', at: 600 }, { do: 'packet', edge: 't-v', label: 'retrain', colour: 'violet', at: 900 }],
    },
    {
      id: 'cicd', title: 'Level 2: CI/CD for the pipeline',
      caption: 'At the most mature level the pipeline is itself software: its code is tested and deployed by CI/CD, so data scientists can change features or models and ship them safely and often.',
      actions: [{ do: 'show', target: 'ci' }, { do: 'draw', edge: 'ci-d', at: 300 }, { do: 'highlight', target: 'pipe', colour: 'cyan', at: 700 }],
    },
  ],
  transcript: 'The MLOps maturity levels 0, 1 and 2 and pipeline steps (data validation, data preparation, training, evaluation, model validation, model registry, serving, monitoring and continuous training) as described in Google Cloud’s “MLOps: Continuous delivery and automation pipelines in machine learning”, explained in our own words. The ticket-routing model and its numbers are fictional.',
  related: { tools: ['ai-model-selector'], articles: ['data-quality-tests-dbt-gx-soda', 'choosing-ai-model-hosting'], walkthroughs: ['llm-evaluation-pipeline', 'cicd-pipeline-stages', 'data-quality-checks'] },
}
