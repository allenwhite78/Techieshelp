import type { Scene } from '../types'

/**
 * No. 115 (handoff part 2 §3.7): Oracle Fusion reporting paths. OTBI for real-time, self-service analyses on subject
 * areas; BI Publisher for formatted documents from data models, scheduled and burst; BICC for bulk extracts of view
 * objects to storage for a data warehouse; and Fusion Data Intelligence as the prebuilt analytics option. ArchiMate;
 * names are fictional.
 */
export const fusionReportingPaths: Scene = {
  slug: 'fusion-reporting-paths',
  title: 'Fusion reporting: OTBI, BI Publisher, BICC',
  summary: 'Which Oracle Fusion reporting tool to use: OTBI for real-time self-service analysis, BI Publisher for formatted documents like remittances, and BICC for bulk extracts to a data warehouse, plus the prebuilt analytics option.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'db', kind: 'archimate:data-object', label: 'Fusion transactional data', sublabel: 'secured by roles and data access', x: 20, y: 250, w: 220, h: 100 },
    { id: 'otbi', kind: 'archimate:application-service', label: 'OTBI', sublabel: 'subject areas, drag and drop', x: 380, y: 60, w: 220, h: 90 },
    { id: 'bip', kind: 'archimate:application-service', label: 'BI Publisher', sublabel: 'data model + layout', x: 380, y: 255, w: 220, h: 90 },
    { id: 'bicc', kind: 'archimate:application-service', label: 'BICC', sublabel: 'view object extracts', x: 380, y: 450, w: 220, h: 90 },
    { id: 'o1', kind: 'archimate:business-object', label: 'Live analysis', sublabel: 'open invoices by supplier', x: 720, y: 60, w: 220, h: 90, hidden: true },
    { id: 'b1', kind: 'archimate:business-object', label: 'Formatted documents', sublabel: 'remittances, burst by email', x: 720, y: 255, w: 220, h: 90, hidden: true },
    { id: 'c1', kind: 'archimate:artifact', label: 'Extract files', sublabel: 'full, then incremental', x: 720, y: 450, w: 220, h: 90, hidden: true },
    { id: 'dw', kind: 'archimate:system-software', label: 'Data warehouse', x: 990, y: 450, w: 190, h: 90, hidden: true },
  ],
  edges: [
    { id: 'd-o', from: 'db', to: 'otbi', kind: 'archimate:flow', fromSide: 'top', toSide: 'left' },
    { id: 'd-b', from: 'db', to: 'bip', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'd-c', from: 'db', to: 'bicc', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left' },
    { id: 'o-o1', from: 'otbi', to: 'o1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'b-b1', from: 'bip', to: 'b1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'c-c1', from: 'bicc', to: 'c1', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'c1-dw', from: 'c1', to: 'dw', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'three', title: 'Three tools, three jobs',
      caption: 'Fusion offers three main ways to get data out: OTBI, BI Publisher and BI Cloud Connector (BICC). Picking the wrong one is a common cause of slow reports and failed extracts.',
      actions: [{ do: 'highlight', target: ['otbi', 'bip', 'bicc'], colour: 'violet' }],
    },
    {
      id: 'otbi', title: 'OTBI: real-time, self-service',
      caption: 'Oracle Transactional Business Intelligence lets users drag columns from subject areas, such as Payables Invoices, into analyses and dashboards, on live data, with no SQL. It respects each user’s security.',
      actions: [{ do: 'show', target: ['o1', 'o-o1'] }, { do: 'packet', edge: 'd-o', label: 'live query', at: 300 }, { do: 'packet', edge: 'o-o1', at: 900 }],
    },
    {
      id: 'bip', title: 'BI Publisher: formatted documents',
      caption: 'BI Publisher combines a data model with a layout to produce pixel-perfect documents such as remittance advices, cheques and statements, and can schedule them and burst each copy to a different recipient.',
      actions: [{ do: 'show', target: ['b1', 'b-b1'] }, { do: 'packet', edge: 'd-b', label: 'data model', at: 300 }, { do: 'packet', edge: 'b-b1', label: 'PDFs', at: 900 }],
    },
    {
      id: 'bicc', title: 'BICC: bulk extracts',
      caption: 'BI Cloud Connector extracts large volumes from Fusion’s view objects to files in UCM or OCI Object Storage, first in full and then incrementally, for loading into a data warehouse.',
      actions: [{ do: 'show', target: ['c1', 'dw', 'c-c1', 'c1-dw'] }, { do: 'packet', edge: 'd-c', label: 'extract', at: 300 }, { do: 'packet', edge: 'c-c1', at: 900 }, { do: 'packet', edge: 'c1-dw', label: 'load', at: 1400 }],
    },
    {
      id: 'misuse', title: 'Don’t extract with BI Publisher',
      caption: 'Using BI Publisher or OTBI to pull millions of rows for a warehouse can time out and slow the service. Oracle positions BICC for bulk extraction.',
      actions: [{ do: 'badge', target: 'bip', text: 'Not for bulk extracts', tone: 'warn' }],
    },
    {
      id: 'fdi', title: 'Or use prebuilt analytics',
      caption: 'Fusion Data Intelligence, formerly Fusion Analytics Warehouse, is Oracle’s prebuilt option: it extracts Fusion data into an Autonomous Data Warehouse with ready-made models and dashboards.',
      actions: [{ do: 'morph', target: 'dw', to: { label: 'Data warehouse or Fusion Data Intelligence' } }],
    },
  ],
  transcript: 'Oracle Fusion Cloud reporting options as documented by Oracle: Oracle Transactional Business Intelligence (OTBI) subject areas and analyses on live data with application security, Oracle Analytics Publisher (BI Publisher) data models, layouts, scheduling and bursting, BI Cloud Connector (BICC) full and incremental extracts of view objects to UCM or OCI Object Storage, and Fusion Data Intelligence (formerly Fusion Analytics Warehouse). Explained in our own words; names are fictional.',
  related: { tools: ['query-cost-estimator', 'sql-formatter'], articles: ['data-integration-patterns'], walkthroughs: ['fusion-record-to-report', 'star-schema-query', 'data-lineage'] },
}
