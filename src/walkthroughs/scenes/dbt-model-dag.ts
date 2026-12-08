import type { Action, Edge, Node, Scene } from '../types'

/**
 * No. 139 (handoff part 2 §3.9): a dbt project run: sources, staging, intermediate and mart models linked by ref()
 * into a DAG, built in dependency order with their materialisations, tests that stop downstream models when they
 * fail, and rerunning just a selection. ArchiMate Data Objects and Flows; the project is fictional.
 */
const N = (id: string, label: string, sub: string, x: number, y: number, hidden = true): Node => ({ id, kind: 'archimate:data-object', label, sublabel: sub, x, y, w: 230, h: 76, hidden })
const nodes: Node[] = [
  N('src-o', 'raw.orders', 'source', 20, 110, false), N('src-c', 'raw.customers', 'source', 20, 380, false),
  N('stg-o', 'stg_orders', 'view', 320, 110), N('stg-c', 'stg_customers', 'view', 320, 380),
  N('int', 'int_order_totals', 'ephemeral', 620, 110),
  N('fct', 'fct_orders', 'incremental table', 930, 110), N('dim', 'dim_customers', 'table', 930, 380),
]
const E = (from: string, to: string): Edge => ({ id: `${from}>${to}`, from, to, kind: 'archimate:flow', fromSide: 'right', toSide: 'left', hidden: true })
const edges: Edge[] = [E('src-o', 'stg-o'), E('src-c', 'stg-c'), E('stg-o', 'int'), E('int', 'fct'), E('stg-c', 'dim'), { ...E('stg-c', 'fct'), offset: [-15, 15], route: [[885, 403], [885, 163]] }]
const build = (id: string, at: number): Action[] => [{ do: 'highlight', target: id, colour: 'lime', at }, { do: 'badge', target: id, text: 'built', tone: 'ok', at: at + 300 }]

export const dbtModelDag: Scene = {
  slug: 'dbt-model-dag',
  title: 'A dbt model DAG run',
  summary: 'How a dbt project turns SQL models into a dependency graph: sources, ref() between staging, intermediate and mart models, building in order with different materialisations, tests that stop bad data spreading, and rerunning a selection.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 540 },
  nodes,
  edges,
  steps: [
    {
      id: 'sources', title: 'Sources: the raw tables',
      caption: 'A dbt project starts from source tables that something else loaded, here raw orders and customers. Declaring them as sources lets dbt document them, test them and check how fresh they are.',
      actions: [{ do: 'highlight', target: ['src-o', 'src-c'] }],
    },
    {
      id: 'models', title: 'Models are SELECT statements',
      caption: 'Each model is a SQL SELECT in its own file. Staging models clean and rename one source each; intermediate models combine them; marts are the tables people query. dbt turns each SELECT into a view or table.',
      actions: [{ do: 'show', target: ['stg-o', 'stg-c', 'int', 'fct', 'dim'] }],
    },
    {
      id: 'ref', title: 'ref() builds the graph',
      caption: 'Models refer to each other with ref(\'stg_orders\') instead of hard-coded table names. From those references dbt works out a directed acyclic graph (DAG) of dependencies, with no manual ordering.',
      actions: edges.map((e, i): Action => ({ do: 'draw', edge: e.id, at: i * 150 })),
    },
    {
      id: 'run', title: 'dbt builds in dependency order',
      caption: 'A run builds models in graph order, in parallel where it can: both staging views first, then the intermediate model and the customer dimension, then the orders fact table, which needs both.',
      actions: [...build('stg-o', 0), ...build('stg-c', 0), ...build('int', 900), ...build('dim', 900), ...build('fct', 1800)],
    },
    {
      id: 'materialise', title: 'Materialisations',
      caption: 'Each model chooses how it is built: a view, a full table, an incremental table that only processes new rows, or ephemeral, inlined into the models that use it. The fact table is incremental, so daily runs stay fast.',
      actions: [{ do: 'highlight', target: 'fct', colour: 'violet', pulse: true }, { do: 'highlight', target: 'int', colour: 'cyan', at: 500 }],
    },
    {
      id: 'tests', title: 'Tests guard the graph',
      caption: 'Tests check assumptions, such as order_id being unique and not null. With dbt build, each model’s tests run straight after it. Here a duplicate order ID fails the test on stg_orders.',
      actions: [{ do: 'badge', target: 'stg-o', text: 'unique: FAIL', tone: 'fail', sticky: true }, { do: 'highlight', target: 'stg-o', colour: 'rose', pulse: true }],
    },
    {
      id: 'skip', title: 'Failures stop the spread',
      caption: 'Everything downstream of the failure is skipped, so the bad data never reaches the marts people use. Models on other branches, like dim_customers here, still build.',
      actions: [
        { do: 'badge', target: 'int', text: 'skipped', tone: 'warn' }, { do: 'badge', target: 'fct', text: 'skipped', tone: 'warn', at: 300 },
        { do: 'badge', target: 'dim', text: 'built', tone: 'ok', at: 600 }, { do: 'highlight', target: ['stg-c', 'dim'], colour: 'lime', at: 600 },
      ],
    },
    {
      id: 'select', title: 'Fix, then rebuild a selection',
      caption: 'After fixing the duplicate, rebuild only what is affected with a selector such as dbt build --select stg_orders+, where the plus means the model and everything downstream of it.',
      actions: [...build('stg-o', 0), ...build('int', 700), ...build('fct', 1400), { do: 'packet', edge: 'stg-o>int', label: 'stg_orders+', at: 200 }],
    },
  ],
  transcript: 'Sources, models, ref(), the DAG, materialisations (view, table, incremental, ephemeral), tests, dbt build and node selection as described in the dbt documentation, explained in our own words. dbt is a trademark of dbt Labs. The project is fictional.',
  related: { tools: ['data-pattern-advisor'], walkthroughs: ['etl-vs-elt', 'medallion-lakehouse', 'data-quality-checks'] },
}
