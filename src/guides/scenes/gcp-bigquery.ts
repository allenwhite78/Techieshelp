import type { Scene } from '../../walkthroughs/types'

/** G3 BigQuery: the analyst group reads the dataset (Data Viewer) and runs jobs in the project (Job User). Generic notation. */
export const gcpBigqueryScene: Scene = {
  slug: 'guide-gcp-bigquery',
  title: 'BigQuery dataset access',
  summary: 'The analyst group has BigQuery Data Viewer on one dataset, which flows down to its tables and views, and BigQuery Job User on the project so it can run queries. The dataset’s location was set at creation and can’t change.',
  category: 'data-integration',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'analysts', kind: 'net:user', label: 'Analyst group', sublabel: '{{analysts}}', x: 40, y: 200, w: 260, h: 104 },
    { id: 'project', kind: 'net:server', label: 'Project', sublabel: '{{project}} · Job User', x: 440, y: 60, w: 260, h: 104 },
    { id: 'dataset', kind: 'net:database', label: 'Dataset', sublabel: '{{dataset}} · {{location}}', x: 440, y: 330, w: 260, h: 104 },
  ],
  edges: [
    { id: 'job', from: 'analysts', to: 'project', kind: 'net:flow', route: 'straight', text: 'run query job' },
    { id: 'read', from: 'analysts', to: 'dataset', kind: 'net:flow', route: 'straight', text: 'read tables' },
  ],
  steps: [
    { id: 'job', title: 'Jobs run in the project', caption: 'A query is a job; BigQuery Job User on the project lets the group run it.', actions: [{ do: 'packet', edge: 'job', label: 'query' }] },
    { id: 'read', title: 'Data Viewer on one dataset', caption: 'Data Viewer on the dataset lets the query read its tables and views, and nothing in other datasets.', actions: [{ do: 'packet', edge: 'read', label: 'read' }, { do: 'badge', target: 'dataset', text: 'location fixed', tone: 'warn' }] },
  ],
  related: { walkthroughs: ['cloud-resource-hierarchy'] },
}
