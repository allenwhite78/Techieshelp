import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Splunk Enterprise 10.0 to 10.4 to 10.6 on one server. Generic notation. */
export const splunk106Scene: Scene = {
  slug: 'guide-splunk-106',
  title: 'Splunk Enterprise 10.0 to 10.4 to 10.6',
  summary: 'Copy the whole Splunk folder before each hop, because there is no supported downgrade. Version 10.4 updates the KV store, and 10.6 moves it to PostgreSQL.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'v100', kind: 'net:server', label: 'Splunk 10.0', sublabel: 'to 28 July 2027', x: 40, y: 90, w: 260, h: 104 },
    { id: 'v104', kind: 'net:server', label: 'Splunk 10.4', sublabel: 'to 18 May 2028', x: 445, y: 90, w: 260, h: 104 },
    { id: 'v106', kind: 'net:server', label: 'Splunk 10.6', sublabel: 'to 30 September 2028', x: 850, y: 90, w: 270, h: 104 },
    { id: 'copies', kind: 'net:database', label: 'Full copies', sublabel: 'one before each hop', x: 240, y: 330, w: 270, h: 104 },
    { id: 'kv', kind: 'net:database', label: 'KV store', sublabel: 'moves to PostgreSQL', x: 850, y: 330, w: 270, h: 104 },
  ],
  edges: [
    { id: 'c1', from: 'v100', to: 'copies', kind: 'net:flow', route: 'straight', text: 'copy' },
    { id: 'u1', from: 'v100', to: 'v104', kind: 'net:flow', route: 'straight', text: 'upgrade' },
    { id: 'c2', from: 'v104', to: 'copies', kind: 'net:flow', route: 'straight', text: 'copy' },
    { id: 'u2', from: 'v104', to: 'v106', kind: 'net:flow', route: 'straight', text: 'upgrade' },
    { id: 'k', from: 'v106', to: 'kv', kind: 'net:flow', route: 'straight', text: 'automatic' },
  ],
  steps: [
    { id: 'copy1', title: 'Copy everything', caption: 'Stop Splunk and copy its whole folder. It’s the only way back.', actions: [{ do: 'packet', edge: 'c1', label: 'copy' }] },
    { id: 'to104', title: 'Go to 10.4', caption: 'Unpack 10.4 over 10.0 and start it. The KV store updates itself.', actions: [{ do: 'packet', edge: 'u1', label: '10.4' }, { do: 'badge', target: 'v104', text: '10.4', tone: 'ok', sticky: true }] },
    { id: 'copy2', title: 'Copy again', caption: 'A second copy lets you return to 10.4 rather than 10.0.', actions: [{ do: 'packet', edge: 'c2', label: 'copy' }] },
    { id: 'to106', title: 'Go to 10.6', caption: 'Unpack 10.6 over 10.4 and start it.', actions: [{ do: 'packet', edge: 'u2', label: '10.6' }, { do: 'badge', target: 'v106', text: '10.6', tone: 'ok', sticky: true }] },
    { id: 'kv', title: 'Wait for the KV store', caption: 'It moves to PostgreSQL by itself, and is read-only until that’s done.', actions: [{ do: 'packet', edge: 'k', label: 'data' }, { do: 'badge', target: 'kv', text: 'ready', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
