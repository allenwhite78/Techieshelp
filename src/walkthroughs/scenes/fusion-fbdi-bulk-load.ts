import type { Scene } from '../types'

/**
 * No. 113 (handoff part 2 §3.7): bulk load with File-Based Data Import (FBDI) in Oracle Fusion. The spreadsheet
 * template generating a zipped CSV, upload to Universal Content Management (by hand or through the ERP Integration
 * service), the Load Interface File for Import job, interface tables, the product's import job into base tables,
 * error correction and purge. ArchiMate; names are fictional.
 */
const B = { w: 190, h: 90 }
export const fusionFbdiBulkLoad: Scene = {
  slug: 'fusion-fbdi-bulk-load',
  title: 'Bulk load with FBDI',
  summary: 'How File-Based Data Import loads data into Oracle Fusion: the spreadsheet template and its CSV zip, upload to UCM, the load job into interface tables, the import job into the real tables, and fixing rows that fail.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'tmpl', kind: 'archimate:artifact', label: 'FBDI template', sublabel: 'Excel workbook from Oracle docs', x: 20, y: 60, ...B },
    { id: 'zip', kind: 'archimate:artifact', label: 'CSV zip', sublabel: '2,000 supplier invoices', x: 20, y: 270, ...B, hidden: true },
    { id: 'ucm', kind: 'archimate:system-software', label: 'UCM', sublabel: 'account fin/payables/import', x: 280, y: 270, ...B, hidden: true },
    { id: 'load', kind: 'archimate:application-process', label: 'Load Interface File for Import', sublabel: 'scheduled process (ESS)', x: 540, y: 270, w: 200, h: 90, hidden: true },
    { id: 'intf', kind: 'archimate:data-object', label: 'Interface tables', sublabel: 'staging', x: 540, y: 470, w: 200, h: 90, hidden: true },
    { id: 'imp', kind: 'archimate:application-process', label: 'Import Payables Invoices', sublabel: 'validates and imports', x: 800, y: 470, w: 200, h: 90, hidden: true },
    { id: 'base', kind: 'archimate:data-object', label: 'Base tables', sublabel: 'real invoices', x: 800, y: 270, w: 200, h: 90, hidden: true },
    { id: 'err', kind: 'archimate:data-object', label: 'Rejected rows', sublabel: 'error report', x: 1030, y: 470, w: 150, h: 90, hidden: true },
    { id: 'api', kind: 'archimate:application-interface', label: 'ERP Integration service', sublabel: 'importBulkData', x: 280, y: 60, ...B, hidden: true },
  ],
  edges: [
    { id: 't-z', from: 'tmpl', to: 'zip', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'generate CSV', hidden: true },
    { id: 'z-u', from: 'zip', to: 'ucm', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'upload', hidden: true },
    { id: 'u-l', from: 'ucm', to: 'load', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'l-i', from: 'load', to: 'intf', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'i-imp', from: 'intf', to: 'imp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'imp-b', from: 'imp', to: 'base', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'imp-e', from: 'imp', to: 'err', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'a-u', from: 'api', to: 'ucm', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'template', title: 'Start from the template',
      caption: 'Each object that FBDI can load, such as supplier invoices, has an Excel template in Oracle’s File-Based Data Import guide. Its sheets and columns match the interface tables, with required fields marked.',
      actions: [{ do: 'highlight', target: 'tmpl', colour: 'violet' }],
    },
    {
      id: 'csv', title: 'Generate the CSV zip',
      caption: 'After filling in the rows, a button in the workbook generates CSV files and zips them. Integrations often build the same CSV files directly instead of using Excel.',
      actions: [{ do: 'show', target: ['zip', 't-z'] }, { do: 'packet', edge: 't-z', label: 'CSV', at: 300 }],
    },
    {
      id: 'upload', title: 'Upload to UCM',
      caption: 'The zip is uploaded to Universal Content Management under the account for that data, such as fin/payables/import, from the File Import and Export page.',
      actions: [{ do: 'show', target: ['ucm', 'z-u'] }, { do: 'packet', edge: 'z-u', label: 'zip', at: 300 }],
    },
    {
      id: 'load', title: 'Load into interface tables',
      caption: 'The Load Interface File for Import scheduled process reads the zip and loads its rows into the product’s interface tables, a staging area. Nothing is a real invoice yet.',
      actions: [{ do: 'show', target: ['load', 'intf', 'u-l', 'l-i'] }, { do: 'packet', edge: 'u-l', at: 300 }, { do: 'packet', edge: 'l-i', label: '2,000 rows', at: 900 }],
    },
    {
      id: 'import', title: 'Import into base tables',
      caption: 'The product’s own import process, here Import Payables Invoices, validates each row against the setup and creates the real records in the base tables, applying the same rules as the screens.',
      actions: [{ do: 'show', target: ['imp', 'base', 'i-imp', 'imp-b'] }, { do: 'packet', edge: 'i-imp', at: 300 }, { do: 'packet', edge: 'imp-b', label: '1,987 created', colour: 'lime', at: 900 }],
    },
    {
      id: 'errors', title: 'Fix the rejects',
      caption: 'Rows that fail, say 13 with an unknown supplier site, stay in the interface tables with reasons in the import report. Correct them and resubmit, then purge the interface tables when done.',
      actions: [{ do: 'show', target: ['err', 'imp-e'] }, { do: 'packet', edge: 'imp-e', label: '13 rejected', colour: 'rose', at: 300 }],
    },
    {
      id: 'automate', title: 'Automate it',
      caption: 'For regular loads, an integration calls the ERP Integration service’s importBulkData operation, which uploads the file and runs both jobs, with a callback when they finish. Oracle Integration has an adapter for this.',
      actions: [{ do: 'show', target: ['api', 'a-u'] }, { do: 'packet', edge: 'a-u', label: 'importBulkData', colour: 'violet', at: 300 }],
    },
  ],
  transcript: 'File-Based Data Import for Oracle Fusion Cloud Applications as documented by Oracle: FBDI templates, generating CSV zip files, uploading to Universal Content Management accounts, the Load Interface File for Import scheduled process, interface tables, product import processes such as Import Payables Invoices, error correction and purging, and the ERP Integration service importBulkData operation. Explained in our own words; volumes are fictional.',
  related: { tools: ['integration-pattern-advisor', 'integration-retry-builder'], articles: ['data-integration-patterns'], walkthroughs: ['fusion-oracle-integration', 'fusion-procure-to-pay', 'ipaas-integration-flow'] },
}
