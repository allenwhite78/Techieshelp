import type { Action, Group, Node, Scene } from '../types'

/**
 * No. 134 (handoff part 2 §3.9): windows in stream processing: the same seven events grouped by tumbling, hopping and
 * session windows, then event time, watermarks and a late event. Our own drawing; the time axis is in seconds and the
 * events are fictional clicks. Concepts as used by Apache Flink, Kafka Streams and Apache Beam.
 */
const T = [2, 7, 9, 16, 31, 33, 49]
const x = (t: number) => Math.round(80 + t * 17.5)
const ROW = { tumble: 140, hop: 320, session: 500 }
const ev = (row: keyof typeof ROW, hidden: boolean): Node[] =>
  T.map((t, i) => ({ id: `${row}-${t}`, kind: 'archimate:business-event', label: `${t}s`, x: x(t) - 23, y: ROW[row] - 10 + (i % 2) * 32, w: 46, h: 28, hidden, layer: 2 }))
const win = (id: string, label: string, a: number, b: number, y: number, h: number): Group => ({ id, kind: 'zone', label, x: x(a), y, w: x(b) - x(a) - 4, h, hidden: true })

const tumbling = [[0, 15], [15, 30], [30, 45], [45, 60]].map(([a, b], i) => win(`tw${i}`, `${a}–${b}s`, a!, b!, ROW.tumble - 34, 84))
const hopping = [[0, 20], [10, 30], [20, 40], [30, 50], [40, 60]].map(([a, b], i) => win(`hw${i}`, `${a}–${b}s`, a!, b!, ROW.hop - 44 + (i % 2) * 18, 86))
const sessions = [[2, 16], [31, 33], [49, 49]].map(([a, b], i) => win(`sw${i}`, `session ${i + 1}`, a! - 2, b! + 2.5, ROW.session - 34, 84))

const counts = (ids: string[], texts: string[], node: (i: number) => string): Action[] =>
  ids.map((_, i): Action => ({ do: 'badge', target: node(i), text: texts[i]!, tone: 'ok', sticky: true, at: 600 + i * 250 }))

export const streamProcessingWindows: Scene = {
  slug: 'stream-processing-windows',
  title: 'Stream processing windows',
  summary: 'How stream processors group never-ending events into windows: tumbling, hopping and session windows on the same events, then event time versus processing time, watermarks and what happens to a late event.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 'row-t', kind: 'zone', label: 'Tumbling: 15 s, no overlap', x: 20, y: 80, w: 1160, h: 150 },
    { id: 'row-h', kind: 'zone', label: 'Hopping: 20 s, every 10 s', x: 20, y: 250, w: 1160, h: 165, hidden: true },
    { id: 'row-s', kind: 'zone', label: 'Session: closes after 10 s of quiet', x: 20, y: 440, w: 1160, h: 150, hidden: true },
    ...tumbling, ...hopping, ...sessions,
  ],
  nodes: [
    ...ev('tumble', false), ...ev('hop', true), ...ev('session', true),
    { id: 'late', kind: 'archimate:business-event', label: '12s (late)', x: 1080, y: 20, w: 100, h: 40, hidden: true },
  ],
  edges: [],
  steps: [
    {
      id: 'stream', title: 'A stream never ends',
      caption: 'Clicks arrive as a stream with no end, so “count the clicks” needs a boundary: count them per window of time. Here are seven clicks over one minute, each marked with the second it happened.',
      actions: [{ do: 'highlight', target: T.map((t) => `tumble-${t}`) }],
    },
    {
      id: 'tumbling', title: 'Tumbling windows',
      caption: 'Tumbling windows are fixed-size and back to back, with no overlap: every event falls in exactly one. With 15-second windows the counts are 3, 1, 2 and 1. They suit regular reports, such as clicks per minute.',
      actions: [{ do: 'show', target: tumbling.map((w) => w.id) }, ...counts(tumbling.map((w) => w.id), ['3', '1', '2', '1'], (i) => tumbling[i]!.id)],
    },
    {
      id: 'hopping', title: 'Hopping windows',
      caption: 'Hopping, or sliding, windows are fixed-size but start more often than they last: 20 seconds long, starting every 10 seconds. They overlap, so most events count in two windows, giving a smoother moving total.',
      actions: [{ do: 'show', target: ['row-h', ...T.map((t) => `hop-${t}`)] }, { do: 'show', target: hopping.map((w) => w.id), at: 400 }, ...counts(hopping.map((w) => w.id), ['4', '1', '2', '3', '1'], (i) => hopping[i]!.id)],
    },
    {
      id: 'session', title: 'Session windows',
      caption: 'Session windows have no fixed size. A session stays open while events keep coming and closes after a gap, here 10 seconds with no events. The clicks form three sessions, the way a user’s visits do.',
      actions: [{ do: 'show', target: ['row-s', ...T.map((t) => `session-${t}`)] }, { do: 'show', target: sessions.map((w) => w.id), at: 400 }, ...counts(sessions.map((w) => w.id), ['4 clicks', '2 clicks', '1 click'], (i) => sessions[i]!.id)],
    },
    {
      id: 'event-time', title: 'Event time, not arrival time',
      caption: 'Windows should use event time, when the click happened, not processing time, when it reached the processor. Phones go offline and networks queue, so events can arrive out of order and late.',
      actions: [{ do: 'show', target: 'late' }, { do: 'highlight', target: 'late', colour: 'amber', pulse: true, at: 300 }],
    },
    {
      id: 'watermark', title: 'Watermarks decide when to close',
      caption: 'A watermark is the processor’s estimate that no more events older than a given time will arrive. When the watermark passes 15 seconds, the first tumbling window is closed and its count of 3 is emitted.',
      actions: [{ do: 'highlight', target: 'tw0', colour: 'lime', pulse: true }, { do: 'badge', target: 'tw1', text: 'Watermark: 20s', tone: 'warn', at: 600 }],
    },
    {
      id: 'late', title: 'A late event',
      caption: 'Then a click from 12 seconds arrives, after its window closed. Depending on settings it is dropped, sent to a side output for checking, or used to update the result if it is within an allowed lateness.',
      actions: [{ do: 'move', target: 'late', to: { x: x(12) - 50, y: ROW.tumble + 44 } }, { do: 'badge', target: 'tw0', text: 'Updated: 4', tone: 'warn', at: 1100 }],
    },
    {
      id: 'choose', title: 'Choosing a window',
      caption: 'Tumbling for regular totals, hopping for moving averages and alerts, sessions for user activity. Then decide how long to wait for late data: waiting longer is more accurate, but results arrive later.',
      actions: [{ do: 'highlight', target: ['row-t', 'row-h', 'row-s'], colour: 'cyan' }],
    },
  ],
  transcript: 'Tumbling, hopping (sliding) and session windows, event time, watermarks and allowed lateness are concepts shared by stream processors such as Apache Flink, Kafka Streams and Apache Beam. Explained in our own words; the events are fictional.',
  related: { tools: [], walkthroughs: ['kafka-partitions-consumer-groups', 'event-driven-pub-sub', 'change-data-capture'] },
}
