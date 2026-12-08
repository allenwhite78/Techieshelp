import type { Scene } from '../types'

/**
 * No. 135 (handoff part 2 §3.9): Lambda architecture (Nathan Marz: batch, speed and serving layers) against Kappa
 * architecture (Jay Kreps: one streaming path, reprocessing by replaying the log). ArchiMate Application Components,
 * System Software and Data Objects; the pipeline is fictional.
 */
const B = { w: 220, h: 70 }
export const lambdaVsKappa: Scene = {
  slug: 'lambda-vs-kappa',
  title: 'Lambda vs Kappa architecture',
  summary: 'Two ways to give users fresh and accurate data: Lambda runs a batch path and a real-time path and merges them; Kappa runs everything as a stream and reprocesses by replaying the log. How each works, and how to choose.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 'g-l', kind: 'zone', label: 'Lambda architecture', x: 20, y: 20, w: 1160, h: 300 },
    { id: 'g-k', kind: 'zone', label: 'Kappa architecture', x: 20, y: 350, w: 1160, h: 270, hidden: true },
  ],
  nodes: [
    { id: 'src', kind: 'archimate:data-object', label: 'Events: orders and clicks', x: 40, y: 130, w: 200, h: 80 },
    { id: 'lake', kind: 'archimate:system-software', label: 'Master dataset (data lake)', x: 290, y: 70, ...B, hidden: true },
    { id: 'batch', kind: 'archimate:application-component', label: 'Batch jobs (nightly)', x: 550, y: 70, ...B, hidden: true },
    { id: 'bview', kind: 'archimate:data-object', label: 'Batch views (accurate, hours old)', x: 810, y: 70, ...B, hidden: true },
    { id: 'speed', kind: 'archimate:application-component', label: 'Stream processor', x: 290, y: 220, ...B, hidden: true },
    { id: 'rt', kind: 'archimate:data-object', label: 'Real-time views (last few hours)', x: 550, y: 220, ...B, hidden: true },
    { id: 'serve', kind: 'archimate:application-component', label: 'Serving layer: merge', x: 1000, y: 160, w: 160, h: 80, hidden: true },
    { id: 'src2', kind: 'archimate:data-object', label: 'Events', x: 40, y: 450, w: 200, h: 80, hidden: true },
    { id: 'log', kind: 'archimate:system-software', label: 'Replayable log (e.g. Kafka)', x: 290, y: 450, ...B, hidden: true },
    { id: 'job1', kind: 'archimate:application-component', label: 'Stream job v1', x: 550, y: 400, ...B, hidden: true },
    { id: 'job2', kind: 'archimate:application-component', label: 'Stream job v2 (replaying)', x: 550, y: 520, ...B, hidden: true },
    { id: 'db', kind: 'archimate:system-software', label: 'Serving database', x: 850, y: 450, ...B, hidden: true },
  ],
  edges: [
    { id: 'l1', from: 'src', to: 'lake', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'l2', from: 'lake', to: 'batch', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'l3', from: 'batch', to: 'bview', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 's1', from: 'src', to: 'speed', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 's2', from: 'speed', to: 'rt', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'm1', from: 'bview', to: 'serve', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 'm2', from: 'rt', to: 'serve', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', hidden: true },
    { id: 'k1', from: 'src2', to: 'log', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'k2', from: 'log', to: 'job1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'k3', from: 'job1', to: 'db', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'k4', from: 'log', to: 'job2', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
    { id: 'k5', from: 'job2', to: 'db', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true },
  ],
  steps: [
    {
      id: 'need', title: 'Fresh and accurate',
      caption: 'Users want dashboards that are both up to the minute and correct. Batch processing over all history is accurate but slow; stream processing is fast but historically was harder to make exact. Two architectures address this.',
      actions: [{ do: 'highlight', target: 'src', pulse: true }],
    },
    {
      id: 'batch', title: 'Lambda: the batch layer',
      caption: 'Lambda architecture, described by Nathan Marz, keeps every event in a master dataset and periodically recomputes views from all of it. If a bug is fixed, the next batch run corrects everything.',
      actions: [{ do: 'show', target: ['lake', 'batch', 'bview'] }, { do: 'draw', edge: 'l1', at: 300 }, { do: 'draw', edge: 'l2', at: 500 }, { do: 'draw', edge: 'l3', at: 700 }, { do: 'packet', edge: 'l2', label: 'all history', at: 1200 }],
    },
    {
      id: 'speed', title: 'Lambda: the speed layer',
      caption: 'Because batch runs are hours apart, a speed layer processes new events as they arrive into real-time views covering only the gap since the last batch run. They are discarded once the batch catches up.',
      actions: [{ do: 'show', target: ['speed', 'rt'] }, { do: 'draw', edge: 's1', at: 300 }, { do: 'draw', edge: 's2', at: 500 }, { do: 'packet', edge: 's1', label: 'new event', colour: 'violet', at: 900 }],
    },
    {
      id: 'merge', title: 'Lambda: merge to serve',
      caption: 'The serving layer answers queries by combining the batch view with the real-time view. Users see accurate history plus the latest few hours.',
      actions: [{ do: 'show', target: 'serve' }, { do: 'draw', edge: 'm1', at: 300 }, { do: 'draw', edge: 'm2', at: 300 }, { do: 'highlight', target: 'serve', colour: 'lime', at: 800 }],
    },
    {
      id: 'cost', title: 'Two pipelines to keep in step',
      caption: 'The catch is that the same logic is written twice, once for batch and once for streaming, often in different tools. Every change must be made in both and their results must agree.',
      actions: [{ do: 'highlight', target: ['batch', 'speed'], colour: 'amber', pulse: true }, { do: 'badge', target: 'batch', text: 'Same logic twice', tone: 'warn' }],
    },
    {
      id: 'kappa', title: 'Kappa: just a stream',
      caption: 'Kappa architecture, proposed by Jay Kreps, drops the batch layer. Events go to a log that keeps history, and one stream job builds the serving views. There is one codebase to maintain.',
      actions: [
        { do: 'show', target: ['g-k', 'src2', 'log', 'job1', 'db'] },
        { do: 'draw', edge: 'k1', at: 400 }, { do: 'draw', edge: 'k2', at: 600 }, { do: 'draw', edge: 'k3', at: 800 },
        { do: 'packet', edge: 'k2', label: 'events', colour: 'violet', at: 1300 },
      ],
    },
    {
      id: 'replay', title: 'Kappa: reprocess by replaying',
      caption: 'To fix a bug or change logic, start version 2 of the job reading the log from the beginning, let it catch up alongside version 1, then switch readers to its output and stop version 1.',
      actions: [
        { do: 'show', target: 'job2' }, { do: 'draw', edge: 'k4', at: 300 }, { do: 'draw', edge: 'k5', at: 500 },
        { do: 'packet', edge: 'k4', label: 'replay from start', colour: 'amber', count: 3, at: 900 }, { do: 'badge', target: 'job2', text: 'Caught up: switch', tone: 'ok', at: 2800 },
      ],
    },
    {
      id: 'choose', title: 'Choosing',
      caption: 'Kappa needs a log that keeps enough history and streaming jobs that can reprocess it fast enough. Where that holds, its single pipeline is simpler. Lambda remains common where large batch history is cheaper to recompute.',
      actions: [{ do: 'highlight', target: ['g-l', 'g-k'], colour: 'cyan' }],
    },
  ],
  transcript: 'The Lambda architecture was described by Nathan Marz; the Kappa architecture was proposed by Jay Kreps in “Questioning the Lambda Architecture” (2014). This walkthrough explains both in our own words; the pipeline is fictional. Kafka is a trademark of the Apache Software Foundation.',
  related: { tools: ['data-pattern-advisor'], walkthroughs: ['kafka-partitions-consumer-groups', 'stream-processing-windows', 'medallion-lakehouse'] },
}
