import type { Scene } from '../types'

/**
 * No. 194 (handoff part 2 §3.13, no. 185): SAP transport management: a change recorded in a transport request
 * in DEV, released, imported to QAS for testing and then to PRD through the transport route, with gCTS as the
 * Git-enabled option. Request numbers are fictional.
 */
const B = { w: 200, h: 90 }
export const sapTransportManagement: Scene = {
  slug: 'sap-transport-management',
  title: 'SAP transport management: DEV to QAS to PRD',
  summary: 'How a change moves through an SAP landscape: recorded in a transport request in development, released, imported into quality assurance for testing, then into production along the transport route, and how gCTS adds Git.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'gd', kind: 'archimate:grouping', label: 'DEV · client 100', x: 20, y: 120, w: 320, h: 300 },
    { id: 'gq', kind: 'archimate:grouping', label: 'QAS · client 200', x: 440, y: 120, w: 320, h: 300 },
    { id: 'gp', kind: 'archimate:grouping', label: 'PRD · client 300', x: 860, y: 120, w: 320, h: 300 },
  ],
  nodes: [
    { id: 'dev', kind: 'archimate:business-actor', label: 'Developer', x: 80, y: 20, ...B, h: 70 },
    { id: 'tr', kind: 'archimate:artifact', label: 'Transport request', sublabel: 'DEVK900412 · workbench', x: 80, y: 180, ...B },
    { id: 'buf', kind: 'archimate:artifact', label: 'Transport directory', sublabel: 'data and cofiles', x: 500, y: 470, ...B, hidden: true },
    { id: 'q', kind: 'archimate:application-component', label: 'Import into QAS', sublabel: 'STMS import queue', x: 500, y: 180, ...B, hidden: true },
    { id: 'test', kind: 'archimate:business-process', label: 'Test and sign off', sublabel: 'users and testers', x: 560, y: 310, w: 140, h: 80, hidden: true },
    { id: 'p', kind: 'archimate:application-component', label: 'Import into PRD', sublabel: 'in a change window', x: 920, y: 180, ...B, hidden: true },
    { id: 'git', kind: 'archimate:artifact', label: 'Git repository', sublabel: 'gCTS', x: 80, y: 470, ...B, hidden: true },
  ],
  edges: [
    { id: 'd-t', from: 'dev', to: 'tr', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'record change' },
    { id: 't-b', from: 'tr', to: 'buf', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', route: [[180, 300], [400, 300], [400, 515]], text: 'release', hidden: true },
    { id: 'b-q', from: 'buf', to: 'q', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', offset: [-80, -80], route: 'straight', hidden: true },
    { id: 'q-t', from: 'q', to: 'test', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', offset: [30, 0], route: 'straight', hidden: true },
    { id: 'b-p', from: 'buf', to: 'p', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', route: [[1020, 515]], text: 'after approval', hidden: true },
    { id: 't-g', from: 'tr', to: 'git', kind: 'archimate:flow', fromSide: 'left', toSide: 'left', route: [[50, 225], [50, 515]], text: 'commit', hidden: true },
  ],
  steps: [
    {
      id: 'landscape', title: 'Three systems',
      caption: 'A classic SAP landscape has three systems: development, quality assurance and production. Nobody changes production directly; every change travels from DEV along a defined transport route.',
      actions: [{ do: 'highlight', target: ['gd', 'gq', 'gp'], colour: 'cyan' }],
    },
    {
      id: 'record', title: 'Record the change',
      caption: 'A developer changes an ABAP report and a customising setting in DEV. Each object is recorded in a transport request, DEVK900412, with a task for each person who worked on it.',
      actions: [{ do: 'packet', edge: 'd-t', label: 'change' }, { do: 'highlight', target: 'tr', colour: 'violet', at: 600 }],
    },
    {
      id: 'release', title: 'Release',
      caption: 'When the work is done the request is released, in SE09 or the Transport Organizer. Release exports the objects to data and control files in the shared transport directory and locks the request.',
      actions: [{ do: 'show', target: ['buf', 't-b'] }, { do: 'packet', edge: 't-b', label: 'export' }],
    },
    {
      id: 'qas', title: 'Import into QAS',
      caption: 'The request lands in QAS’s import queue in the Transport Management System, STMS. An administrator, or a schedule, imports it; return codes show whether it went in cleanly.',
      actions: [{ do: 'show', target: ['q', 'b-q'] }, { do: 'packet', edge: 'b-q', label: 'import' }, { do: 'badge', target: 'q', text: 'RC 0', tone: 'ok', at: 800 }],
    },
    {
      id: 'test', title: 'Test',
      caption: 'Business users and testers check the change in QAS, which has production-like data. If it fails, a new request in DEV fixes it; the original is never edited after release.',
      actions: [{ do: 'show', target: ['test', 'q-t'] }, { do: 'packet', edge: 'q-t' }, { do: 'badge', target: 'test', text: 'Signed off', tone: 'ok', at: 700 }],
    },
    {
      id: 'prd', title: 'Into production',
      caption: 'With change approval, the same request is imported into PRD in the change window, in the same order as in QAS. Importing out of sequence is a classic cause of broken objects.',
      actions: [{ do: 'show', target: ['p', 'b-p'] }, { do: 'packet', edge: 'b-p', label: 'DEVK900412' }, { do: 'badge', target: 'p', text: 'Imported', tone: 'ok', at: 900 }],
    },
    {
      id: 'gcts', title: 'With Git: gCTS',
      caption: 'Git-enabled Change and Transport System, gCTS, can also commit transported objects to a Git repository, giving history, branches and pull-based imports alongside the classic route.',
      actions: [{ do: 'show', target: ['git', 't-g'] }, { do: 'packet', edge: 't-g', label: 'commit' }],
    },
  ],
  transcript: 'SAP change and transport management as documented by SAP: transport requests and tasks recorded in the Change and Transport Organizer (SE09/SE10), release and export to the transport directory, the Transport Management System (STMS) with import queues and transport routes from development through quality assurance to production, and Git-enabled Change and Transport System (gCTS). Explained in our own words. SAP is a trademark of SAP SE; request numbers are fictional.',
  related: { tools: ['change-risk-assessment', 'cicd-pipeline-generator'], articles: ['change-risk-assessment-cab', 'secure-cicd-pipelines-github-actions-azure-devops'], walkthroughs: ['change-advisory-board', 'gitops-reconcile-loop', 'sap-clean-core'] },
}
