import type { Scene } from '../types'

/**
 * ETL transforms on a separate engine before loading; ELT loads raw data into the warehouse first and
 * transforms there with SQL (for example dbt models), keeping raw history so models can be rebuilt.
 * Tool names are examples only.
 */
export const etlVsElt: Scene = {
  slug: 'etl-vs-elt',
  title: 'ETL vs ELT',
  summary: 'The difference between transforming data before it lands in the warehouse and loading it raw then transforming it inside, and when each makes sense.',
  category: 'data-integration',
  notation: 'c4',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'sales', kind: 'c4:external', label: 'Sales database', sublabel: 'source', x: 40, y: 110, w: 200, h: 110 },
    { id: 'crm', kind: 'c4:external', label: 'CRM (SaaS)', sublabel: 'source', x: 40, y: 420, w: 200, h: 110 },
    { id: 'etl', kind: 'c4:container', label: 'ETL server', sublabel: 'transform in flight', x: 340, y: 110, w: 220, h: 110 },
    { id: 'loader', kind: 'c4:container', label: 'Load tool', sublabel: 'copy as-is', x: 340, y: 420, w: 220, h: 110, hidden: true },
    { id: 'model', kind: 'c4:database', label: 'Modelled tables', sublabel: 'warehouse', x: 680, y: 95, w: 220, h: 140 },
    { id: 'sql', kind: 'c4:component', label: 'SQL models', sublabel: 'transform in warehouse', x: 680, y: 262, w: 220, h: 110, hidden: true },
    { id: 'raw', kind: 'c4:database', label: 'Raw tables', sublabel: 'warehouse', x: 680, y: 405, w: 220, h: 140, hidden: true },
    { id: 'bi', kind: 'c4:container', label: 'BI dashboards', x: 980, y: 110, w: 190, h: 110 },
  ],
  edges: [
    { id: 's-etl', from: 'sales', to: 'etl', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'extract' },
    { id: 'c-etl', from: 'crm', to: 'etl', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [0, 25], route: [[290, 475], [290, 190]] },
    { id: 'etl-model', from: 'etl', to: 'model', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'load' },
    { id: 's-load', from: 'sales', to: 'loader', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [25, -25], route: [[300, 190], [300, 450]], hidden: true },
    { id: 'c-load', from: 'crm', to: 'loader', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'extract', hidden: true },
    { id: 'load-raw', from: 'loader', to: 'raw', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'load', hidden: true },
    { id: 'raw-sql', from: 'raw', to: 'sql', kind: 'c4:rel', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'sql-model', from: 'sql', to: 'model', kind: 'c4:rel', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'read', from: 'bi', to: 'model', kind: 'c4:rel', fromSide: 'left', toSide: 'right', route: 'straight', text: 'query' },
  ],
  steps: [
    {
      id: 'letters', title: 'Same letters, different order',
      caption: 'Both approaches extract data from source systems, transform it into clean, joined, analysis-ready tables, and load it into a warehouse. The difference is where the transform happens, and that changes a lot.',
      actions: [{ do: 'highlight', target: ['sales', 'crm', 'model'] }],
    },
    {
      id: 'extract', title: 'ETL: extract to a separate engine',
      caption: 'In ETL, data is pulled from each source into a dedicated integration server or service. This was the standard approach when warehouse storage and compute were expensive and fixed.',
      actions: [{ do: 'packet', edge: 's-etl', label: 'rows' }, { do: 'packet', edge: 'c-etl', label: 'rows', at: 200 }],
    },
    {
      id: 'transform', title: 'Transform before loading',
      caption: 'The ETL server cleans, joins and aggregates the data in flight. Only the finished result reaches the warehouse. That keeps the warehouse tidy, but raw detail is gone and every change to the logic means re-extracting.',
      actions: [{ do: 'highlight', target: 'etl', pulse: true }, { do: 'badge', target: 'etl', text: 'Clean + join', tone: 'ok', at: 500 }],
    },
    {
      id: 'load', title: 'Load and report',
      caption: 'The transformed tables are loaded into the warehouse, and BI dashboards query them. The ETL server is often the bottleneck, and the logic lives in a tool that only a few people can change.',
      actions: [{ do: 'packet', edge: 'etl-model', label: 'modelled rows', colour: 'lime' }, { do: 'packet', edge: 'read', label: 'SQL', at: 1200 }],
    },
    {
      id: 'elt-load', title: 'ELT: load raw data first',
      caption: 'Cloud warehouses separate storage from compute and scale on demand. So ELT copies source data as it is into raw tables, with a simple load tool. Nothing is thrown away on the way in.',
      actions: [
        { do: 'hide', target: ['etl', 's-etl', 'c-etl', 'etl-model'] },
        { do: 'show', target: ['loader', 'raw'], at: 300 }, { do: 'draw', edge: 's-load', at: 600 }, { do: 'draw', edge: 'c-load', at: 700 }, { do: 'draw', edge: 'load-raw', at: 1200 },
        { do: 'packet', edge: 'load-raw', label: 'raw rows', at: 1700 },
      ],
    },
    {
      id: 'elt-transform', title: 'Transform inside the warehouse',
      caption: 'Transformations run as SQL models inside the warehouse, kept in Git, tested and reviewed like code. Because raw data stays, any model can be fixed and rebuilt from scratch without touching the sources again.',
      actions: [
        { do: 'show', target: 'sql' }, { do: 'draw', edge: 'raw-sql', at: 300 }, { do: 'draw', edge: 'sql-model', at: 600 },
        { do: 'packet', edge: 'raw-sql', label: 'SELECT', at: 1000 }, { do: 'packet', edge: 'sql-model', label: 'build', colour: 'lime', at: 2000 },
      ],
    },
    {
      id: 'report', title: 'Reporting looks the same',
      caption: 'BI tools still query the modelled tables, so users see no difference. What changes is speed of change: analysts who know SQL can add and fix models themselves.',
      actions: [{ do: 'packet', edge: 'read', label: 'SQL' }, { do: 'highlight', target: ['model', 'bi'], at: 1100 }],
    },
    {
      id: 'choose', title: 'Which to use',
      caption: 'ELT is the usual default with a cloud warehouse. ETL still fits when data must be masked before it lands, such as personal data, when the target can’t transform, or for heavy non-SQL processing. Many teams mix both.',
      actions: [{ do: 'highlight', target: ['loader', 'sql'], colour: 'lime' }],
    },
  ],
  related: { tools: [], articles: [], walkthroughs: ['medallion-lakehouse', 'change-data-capture'] },
}
