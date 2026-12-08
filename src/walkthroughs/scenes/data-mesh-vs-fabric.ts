import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 137 (handoff part 2 §3.9): data mesh (an organisational approach: domains own data products) against data
 * fabric (a technology approach described by Gartner: an integration layer driven by active metadata), on the same
 * three sources. ArchiMate Business Actors, Application Components, System Software and Technology Services.
 */
const SRC: [string, string][] = [['crm', 'CRM'], ['erp', 'ERP'], ['web', 'Web analytics']]
const meshNodes: Node[] = SRC.flatMap(([id, label], i): Node[] => [
  { id: `m-${id}`, kind: 'archimate:system-software', label, x: 40, y: 90 + i * 130, w: 180, h: 60 },
  { id: `m-${id}-dp`, kind: 'archimate:application-component', label: `${label} data product`, x: 260, y: 90 + i * 130, w: 230, h: 60, hidden: true },
  { id: `m-${id}-team`, kind: 'archimate:business-actor', label: 'Domain team', x: 260, y: 30 + i * 130, w: 230, h: 40, hidden: true },
])
const fabricNodes: Node[] = SRC.map(([id, label], i): Node => ({ id: `f-${id}`, kind: 'archimate:system-software', label, x: 640, y: 90 + i * 130, w: 180, h: 60 }))
const edges: Edge[] = [
  ...SRC.map(([id]): Edge => ({ id: `m-${id}-e`, from: `m-${id}`, to: `m-${id}-dp`, kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true })),
  ...SRC.map(([id]): Edge => ({ id: `m-${id}-o`, from: `m-${id}-team`, to: `m-${id}-dp`, kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true })),
  ...SRC.map(([id], i): Edge => ({ id: `m-${id}-u`, from: `m-${id}-dp`, to: 'm-users', kind: 'archimate:serving', fromSide: 'right', toSide: 'top', offset: [0, (i - 1) * 60], route: [[540 - i * 12, 120 + i * 130], [540 - i * 12, 470 + i * 12], [290 + (i - 1) * 60, 470 + i * 12]], hidden: true })),
  ...SRC.map(([id]): Edge => ({ id: `f-${id}-e`, from: `f-${id}`, to: 'fabric', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true })),
  { id: 'f-meta', from: 'meta', to: 'fabric', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  { id: 'f-u', from: 'fabric', to: 'f-users', kind: 'archimate:serving', fromSide: 'bottom', toSide: 'top', offset: [-120, 0], route: [[895, 425], [740, 425]], hidden: true },
]
const all = (prefix: string, kind: string, at = 300): Action[] => SRC.map(([id], i): Action => ({ do: 'draw', edge: `${prefix}-${id}-${kind}`, at: at + i * 150 }))

export const dataMeshVsFabric: Scene = {
  slug: 'data-mesh-vs-fabric',
  title: 'Data mesh vs data fabric',
  summary: 'Data mesh and data fabric both tackle scattered data, from different directions: mesh changes who owns data, fabric adds a metadata-driven integration layer. The same three sources, solved both ways, and how they combine.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  groups: [
    { id: 'g-mesh', kind: 'zone', label: 'Data mesh: change who owns the data', x: 20, y: 10, w: 560, h: 620, hidden: true },
    { id: 'g-fab', kind: 'zone', label: 'Data fabric: add a smart integration layer', x: 620, y: 10, w: 560, h: 620, hidden: true },
  ],
  nodes: [
    ...meshNodes,
    { id: 'm-users', kind: 'archimate:business-actor', label: 'Data consumers', x: 140, y: 510, w: 300, h: 70, hidden: true },
    ...fabricNodes,
    { id: 'fabric', kind: 'archimate:technology-service', label: 'Fabric: integration, virtualisation, catalogue', x: 870, y: 90, w: 290, h: 320, hidden: true },
    { id: 'meta', kind: 'archimate:system-software', label: 'Active metadata and knowledge graph', x: 870, y: 440, w: 290, h: 64, hidden: true },
    { id: 'f-users', kind: 'archimate:business-actor', label: 'Data consumers', x: 640, y: 510, w: 200, h: 70, hidden: true },
  ],
  edges,
  steps: [
    {
      id: 'problem', title: 'The same problem',
      caption: 'Data is spread across a CRM, an ERP and web analytics, each with its own formats and owners. People who need to combine it wait for pipelines. Data mesh and data fabric both aim to fix that.',
      actions: [{ do: 'highlight', target: [...SRC.map(([id]) => `m-${id}`), ...SRC.map(([id]) => `f-${id}`)] }],
    },
    {
      id: 'mesh', title: 'Mesh: domains publish products',
      caption: 'Data mesh is mainly about people and responsibility. Each domain team owns its data and publishes it as a documented data product, on a shared self-serve platform under federated governance.',
      actions: [
        { do: 'show', target: ['g-mesh', ...SRC.flatMap(([id]) => [`m-${id}-dp`, `m-${id}-team`])] },
        ...all('m', 'e', 400), ...all('m', 'o', 600),
      ],
    },
    {
      id: 'mesh-use', title: 'Mesh: consumers go to the products',
      caption: 'Consumers find and use the products directly. Quality and meaning are the responsibility of the team that knows the data, so the main work is organisational: skills, budgets and agreed standards.',
      actions: [{ do: 'show', target: 'm-users' }, ...all('m', 'u'), { do: 'packet', edge: 'm-erp-u', label: 'query', colour: 'lime', at: 1000 }],
    },
    {
      id: 'fabric', title: 'Fabric: a layer across the sources',
      caption: 'Data fabric, a design described by Gartner, is mainly about technology. An integration layer connects to the sources where they are, combining pipelines, data virtualisation and a catalogue into one access point.',
      actions: [{ do: 'show', target: ['g-fab', 'fabric'] }, ...all('f', 'e', 400)],
    },
    {
      id: 'metadata', title: 'Fabric: active metadata',
      caption: 'What makes it a fabric is metadata in use: the layer learns what data exists, how it is used and how it connects, and uses that to recommend, automate and govern integration rather than relying on hand-built pipelines.',
      actions: [{ do: 'show', target: 'meta' }, { do: 'draw', edge: 'f-meta', at: 300 }, { do: 'highlight', target: 'meta', colour: 'violet', pulse: true, at: 700 }],
    },
    {
      id: 'fabric-use', title: 'Fabric: consumers go to the layer',
      caption: 'Consumers query the fabric, which reaches into the sources for them. Ownership can stay where it is; the investment is in the platform and its metadata.',
      actions: [{ do: 'show', target: 'f-users' }, { do: 'draw', edge: 'f-u', at: 300 }, { do: 'packet', edge: 'f-u', label: 'query', colour: 'lime', at: 800 }],
    },
    {
      id: 'combine', title: 'Not either-or',
      caption: 'They answer different questions: mesh says who is responsible, fabric says how data is connected. Many organisations combine them, using fabric-style tools as the self-serve platform that domain teams build their products on.',
      actions: [{ do: 'highlight', target: ['g-mesh', 'g-fab'], colour: 'cyan' }],
    },
  ],
  transcript: 'Data mesh was introduced by Zhamak Dehghani; data fabric is a design concept described by Gartner. This walkthrough compares them in our own words; the sources and teams are fictional.',
  related: { tools: ['data-pattern-advisor'], walkthroughs: ['data-mesh', 'medallion-lakehouse', 'etl-vs-elt'] },
}
