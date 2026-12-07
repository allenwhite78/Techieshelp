import type { Scene } from '../types'

/**
 * Medallion architecture on a lakehouse: bronze (raw, append-only, as received), silver (cleaned, typed,
 * deduplicated, conformed), gold (business-level aggregates and models). Tables in an open table format
 * such as Delta Lake or Apache Iceberg, which add ACID transactions and time travel to files in object storage.
 */
export const medallionLakehouse: Scene = {
  slug: 'medallion-lakehouse',
  title: 'Medallion lakehouse: bronze → silver → gold',
  summary: 'How a lakehouse organises data in three layers, raw bronze, cleaned silver and business-ready gold, and why keeping every layer makes pipelines easier to fix and trust.',
  category: 'data-integration',
  notation: 'c4',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'src', kind: 'c4:external', label: 'Sources', sublabel: 'apps, files, events', x: 30, y: 230, w: 170, h: 120 },
    { id: 'bronze', kind: 'c4:database', label: 'Bronze', sublabel: 'raw, as received', x: 240, y: 220, w: 170, h: 140 },
    { id: 'silver', kind: 'c4:database', label: 'Silver', sublabel: 'cleaned, conformed', x: 480, y: 220, w: 170, h: 140 },
    { id: 'gold', kind: 'c4:database', label: 'Gold', sublabel: 'business-ready', x: 720, y: 220, w: 170, h: 140 },
    { id: 'bi', kind: 'c4:container', label: 'BI and reports', x: 980, y: 100, w: 190, h: 110 },
    { id: 'ml', kind: 'c4:container', label: 'Data science', x: 980, y: 370, w: 190, h: 110 },
  ],
  edges: [
    { id: 'ingest', from: 'src', to: 'bronze', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'ingest' },
    { id: 'clean', from: 'bronze', to: 'silver', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'clean' },
    { id: 'model', from: 'silver', to: 'gold', kind: 'c4:rel', fromSide: 'right', toSide: 'left', route: 'straight', text: 'model' },
    { id: 'to-bi', from: 'gold', to: 'bi', kind: 'c4:rel', fromSide: 'right', toSide: 'left', offset: [-30, 0], route: [[950, 260], [950, 155]] },
    { id: 'to-ml', from: 'silver', to: 'ml', kind: 'c4:rel', fromSide: 'bottom', toSide: 'left', route: [[565, 425]] },
  ],
  steps: [
    {
      id: 'idea', title: 'Three layers of quality',
      caption: 'A lakehouse keeps data as tables on cheap object storage, with a table format that adds transactions and history. The medallion pattern splits it into three layers, each one cleaner and closer to business meaning.',
      actions: [{ do: 'highlight', target: ['bronze', 'silver', 'gold'] }],
    },
    {
      id: 'bronze', title: 'Bronze: land it exactly as it came',
      caption: 'Raw data from every source is appended to bronze tables untouched, with load time and source recorded. Nothing is fixed or filtered here, so you always have the original to go back to.',
      actions: [{ do: 'packet', edge: 'ingest', label: 'raw records', count: 3 }, { do: 'badge', target: 'bronze', text: 'Append-only', tone: 'ok', sticky: true, at: 1800 }],
    },
    {
      id: 'silver', title: 'Silver: clean and conform',
      caption: 'Jobs read bronze and write silver: correct data types, remove duplicates, fix or quarantine bad rows, and align codes and keys across sources so a customer is the same customer everywhere.',
      actions: [{ do: 'packet', edge: 'clean', label: 'dedupe + validate' }, { do: 'badge', target: 'silver', text: 'Typed, unique, checked', tone: 'ok', sticky: true, at: 1300 }],
    },
    {
      id: 'quality', title: 'Quality rules between layers',
      caption: 'Data quality checks run on the way into silver: required fields present, values in range, keys that match. Failing rows are set aside with a reason instead of silently polluting reports.',
      actions: [{ do: 'packet', edge: 'clean', label: '12 rows rejected', colour: 'rose' }, { do: 'badge', target: 'bronze', text: 'Rejects kept for review', tone: 'warn', at: 1300 }],
    },
    {
      id: 'gold', title: 'Gold: shaped for the business',
      caption: 'Gold tables are built for specific uses: daily sales by region, customer lifetime value, a star schema for reporting. They use business names and agreed definitions, so every report counts the same way.',
      actions: [{ do: 'packet', edge: 'model', label: 'aggregate' }, { do: 'badge', target: 'gold', text: 'Agreed definitions', tone: 'ok', sticky: true, at: 1300 }],
    },
    {
      id: 'consume', title: 'Each audience reads the right layer',
      caption: 'Dashboards and reports read gold. Data scientists often prefer silver, which keeps row-level detail but is already clean. Very few people should ever need bronze.',
      actions: [{ do: 'packet', edge: 'to-bi', label: 'SQL' }, { do: 'packet', edge: 'to-ml', label: 'features', at: 300 }],
    },
    {
      id: 'reprocess', title: 'Fix a bug by replaying',
      caption: 'Suppose a currency conversion in silver was wrong for a month. Because bronze still holds the originals, you fix the job and rebuild silver and gold for that period. No source system has to resend anything.',
      actions: [
        { do: 'badge', target: 'silver', text: 'Rebuild March', tone: 'warn' },
        { do: 'packet', edge: 'clean', label: 'replay March', colour: 'amber', at: 300 }, { do: 'packet', edge: 'model', label: 'rebuild', colour: 'amber', at: 1500 },
      ],
    },
    {
      id: 'governance', title: 'Lineage and access',
      caption: 'Because each table is built from the layer before, lineage is clear: any gold number can be traced back to raw records. Apply access controls per layer, with sensitive raw data tightly restricted.',
      actions: [{ do: 'highlight', target: ['gold', 'silver', 'bronze'], colour: 'lime', pulse: true }],
    },
  ],
  related: { tools: [], articles: [], walkthroughs: ['etl-vs-elt', 'change-data-capture'] },
}
