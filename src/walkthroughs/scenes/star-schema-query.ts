import type { Scene } from '../types'

/**
 * No. 132 (handoff part 2 §3.9): a star schema and one query against it: a fact table at a defined grain, surrounded
 * by dimension tables; the query filters dimensions, joins to the facts and aggregates. Kimball-style dimensional
 * modelling. ArchiMate Data Objects; the retailer and numbers are fictional.
 */
const D = { w: 260, h: 90 }
export const starSchemaQuery: Scene = {
  slug: 'star-schema-query',
  title: 'A star schema query',
  summary: 'How a star schema answers a business question: a fact table at a clear grain, dimension tables around it, and a query that filters the dimensions, joins to the facts and adds them up, plus why analysts and BI tools like the shape.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 640 },
  nodes: [
    { id: 'fact', kind: 'archimate:data-object', label: 'fact_sales', sublabel: 'one row per item per receipt: quantity, amount', x: 450, y: 260, w: 300, h: 110 },
    { id: 'date', kind: 'archimate:data-object', label: 'dim_date', sublabel: 'date, month, quarter, year', x: 470, y: 30, ...D, hidden: true },
    { id: 'product', kind: 'archimate:data-object', label: 'dim_product', sublabel: 'product, category, brand', x: 900, y: 270, ...D, hidden: true },
    { id: 'store', kind: 'archimate:data-object', label: 'dim_store', sublabel: 'store, city, country', x: 470, y: 510, ...D, hidden: true },
    { id: 'customer', kind: 'archimate:data-object', label: 'dim_customer', sublabel: 'loyalty tier, region', x: 40, y: 270, ...D, hidden: true },
    { id: 'result', kind: 'archimate:data-object', label: 'Result: coffee sales, UK, Q3 by month', x: 900, y: 500, w: 280, h: 90, hidden: true },
  ],
  edges: [
    { id: 'j-date', from: 'date', to: 'fact', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true, text: 'date_key' },
    { id: 'j-product', from: 'product', to: 'fact', kind: 'archimate:association', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true, text: 'product_key' },
    { id: 'j-store', from: 'store', to: 'fact', kind: 'archimate:association', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true, text: 'store_key' },
    { id: 'j-customer', from: 'customer', to: 'fact', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true, text: 'customer_key' },
    { id: 'e-result', from: 'fact', to: 'result', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', offset: [120, 0], hidden: true },
  ],
  steps: [
    {
      id: 'fact', title: 'Facts: what happened',
      caption: 'At the centre is a fact table of measurable events. Its grain is decided first: here one row per item on each till receipt, holding numbers you can add up, such as quantity and amount.',
      actions: [{ do: 'highlight', target: 'fact', pulse: true }],
    },
    {
      id: 'dims', title: 'Dimensions: the context',
      caption: 'Around it sit dimension tables that describe the facts: when, what, where and who. Each fact row holds a key to one row in each dimension. Drawn out, it looks like a star.',
      actions: [
        { do: 'show', target: ['date', 'product', 'store', 'customer'] },
        { do: 'draw', edge: 'j-date', at: 300 }, { do: 'draw', edge: 'j-product', at: 450 }, { do: 'draw', edge: 'j-store', at: 600 }, { do: 'draw', edge: 'j-customer', at: 750 },
      ],
    },
    {
      id: 'question', title: 'A business question',
      caption: 'The question: how much coffee did UK stores sell in each month of Q3 2026? Each part of it maps to a dimension: coffee to product, UK to store, Q3 and months to date.',
      actions: [{ do: 'highlight', target: ['product', 'store', 'date'], colour: 'amber' }],
    },
    {
      id: 'filter', title: 'Filter the dimensions',
      caption: 'The database first narrows each small dimension: product rows in the coffee category, stores in the UK, dates in Q3 2026. That gives a short list of keys from each.',
      actions: [
        { do: 'badge', target: 'product', text: 'category = Coffee', tone: 'ok', sticky: true },
        { do: 'badge', target: 'store', text: 'country = UK', tone: 'ok', sticky: true, at: 300 },
        { do: 'badge', target: 'date', text: 'quarter = 2026-Q3', tone: 'ok', sticky: true, at: 600 },
      ],
    },
    {
      id: 'join', title: 'Join to the facts',
      caption: 'Those keys pick out matching rows in the large fact table. Because every dimension joins straight to the facts, the query needs only one join per dimension, which databases optimise well.',
      actions: [
        { do: 'packet', edge: 'j-product', label: 'product keys' }, { do: 'packet', edge: 'j-store', label: 'store keys', at: 300 }, { do: 'packet', edge: 'j-date', label: 'date keys', at: 600 },
        { do: 'highlight', target: 'fact', colour: 'cyan', pulse: true, at: 1500 },
      ],
    },
    {
      id: 'aggregate', title: 'Group and add up',
      caption: 'The matching facts are grouped by month from the date dimension and their amounts summed. Three rows come back: July, August and September.',
      actions: [{ do: 'show', target: 'result' }, { do: 'draw', edge: 'e-result', at: 300 }, { do: 'packet', edge: 'e-result', label: 'SUM(amount)', colour: 'lime', at: 700 }],
    },
    {
      id: 'why', title: 'Why the star shape',
      caption: 'Business users can understand it, BI tools generate the queries, and new questions only need different filters. A snowflake schema splits dimensions further, saving space at the cost of more joins.',
      actions: [{ do: 'highlight', target: ['date', 'product', 'store', 'customer', 'fact'], colour: 'lime' }],
    },
    {
      id: 'history', title: 'Keeping history',
      caption: 'When a store moves region, should old sales move too? Slowly changing dimensions answer that: type 1 overwrites the value, type 2 adds a new dimension row so history stays where it happened.',
      actions: [{ do: 'highlight', target: 'store', colour: 'violet', pulse: true }, { do: 'badge', target: 'customer', text: 'Type 2: new row', tone: 'warn', at: 600 }],
    },
  ],
  transcript: 'Star schemas, grain, conformed dimensions and slowly changing dimensions come from Ralph Kimball’s dimensional modelling. This walkthrough explains them in our own words; the retailer, tables and numbers are fictional.',
  related: { tools: ['data-pattern-advisor'], walkthroughs: ['etl-vs-elt', 'medallion-lakehouse', 'change-data-capture'] },
}
