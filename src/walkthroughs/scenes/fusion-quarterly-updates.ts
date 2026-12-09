import type { Scene } from '../types'

/**
 * No. 116 (handoff part 2 §3.7): the Oracle Fusion quarterly update cycle. Releases named by year and A to D,
 * cohorts, readiness material, the test environment updated on the first Friday of the update month and production
 * on the third, regression testing, opt-in features, optional monthly maintenance packs, and concurrent maintenance
 * before go-live. ArchiMate; names are fictional.
 */
export const fusionQuarterlyUpdates: Scene = {
  slug: 'fusion-quarterly-updates',
  title: 'The Fusion quarterly update cycle',
  summary: 'How Oracle updates Fusion four times a year: release names like 26B, reading the readiness material, the test environment updated two weeks before production, regression testing, and switching on opt-in features when you are ready.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'rel', kind: 'archimate:business-event', label: 'Release 26B announced', x: 20, y: 60, w: 200, h: 90 },
    { id: 'ready', kind: 'archimate:business-process', label: 'Read readiness material', sublabel: 'what’s new, opt-in list', x: 280, y: 60, w: 220, h: 90 },
    { id: 'test', kind: 'archimate:node', label: 'Test environment', sublabel: 'updated on the 1st Friday', x: 560, y: 60, w: 220, h: 90, hidden: true },
    { id: 'reg', kind: 'archimate:business-process', label: 'Regression test', sublabel: 'key processes, integrations, reports', x: 560, y: 270, w: 220, h: 90, hidden: true },
    { id: 'prod', kind: 'archimate:node', label: 'Production', sublabel: 'updated on the 3rd Friday', x: 860, y: 60, w: 220, h: 90, hidden: true },
    { id: 'optin', kind: 'archimate:business-process', label: 'Opt in to new features', sublabel: 'when the business is ready', x: 860, y: 270, w: 220, h: 90, hidden: true },
    { id: 'sr', kind: 'archimate:business-object', label: 'Service request', sublabel: 'raised before production', x: 560, y: 460, w: 220, h: 90, hidden: true },
  ],
  edges: [
    { id: 'r-r', from: 'rel', to: 'ready', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'r-t', from: 'ready', to: 'test', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 't-g', from: 'test', to: 'reg', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'g-s', from: 'reg', to: 'sr', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'issue found', hidden: true },
    { id: 't-p', from: 'test', to: 'prod', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'two weeks later', hidden: true },
    { id: 'p-o', from: 'prod', to: 'optin', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'cadence', title: 'Four updates a year',
      caption: 'Oracle updates Fusion Cloud Applications quarterly. Releases are named by year and letter, so 26A to 26D are the four in 2026. Customers choose a cohort that sets which months they get them.',
      actions: [{ do: 'highlight', target: 'rel', colour: 'violet' }],
    },
    {
      id: 'ready', title: 'Read what’s coming',
      caption: 'Readiness material for each release lists new features, changes and which features are opt-in. Teams use it to plan testing and decide what to switch on.',
      actions: [{ do: 'packet', edge: 'r-r', label: '26B' }],
    },
    {
      id: 'test', title: 'Test environment first',
      caption: 'The test environment, sometimes called a pod, is updated on the first Friday of the update month. Production stays on the old release for now.',
      actions: [{ do: 'show', target: ['test', 'r-t'] }, { do: 'packet', edge: 'r-t', label: 'update', at: 300 }],
    },
    {
      id: 'regression', title: 'Regression test',
      caption: 'In the two weeks that follow, teams rerun key business processes, integrations, reports and custom Subledger Accounting rules, ideally with automated tests, to catch anything the update changed.',
      actions: [{ do: 'show', target: ['reg', 't-g'] }, { do: 'packet', edge: 't-g', at: 300 }],
    },
    {
      id: 'issue', title: 'Raise issues before production',
      caption: 'If testing finds a problem, a service request goes to Oracle straight away, so there is time for a fix or workaround before production is updated.',
      actions: [{ do: 'show', target: ['sr', 'g-s'] }, { do: 'packet', edge: 'g-s', colour: 'amber', at: 300 }],
    },
    {
      id: 'prod', title: 'Production two weeks later',
      caption: 'Production is updated on the third Friday of the month. Middle East regions are updated on the Thursday before each of those Fridays.',
      actions: [{ do: 'show', target: ['prod', 't-p'] }, { do: 'packet', edge: 't-p', label: '26B', at: 300 }],
    },
    {
      id: 'optin', title: 'Opt in when ready',
      caption: 'Many new features are off until you opt in through Setup and Maintenance, so you can adopt them when the business is trained, rather than on Oracle’s schedule.',
      actions: [{ do: 'show', target: ['optin', 'p-o'] }, { do: 'packet', edge: 'p-o', at: 300 }],
    },
    {
      id: 'monthly', title: 'Monthly maintenance and go-live',
      caption: 'Optional monthly maintenance packs bring fixes between releases on the same Friday pattern. Before go-live, concurrent maintenance can keep test and production on the same level.',
      actions: [{ do: 'highlight', target: ['test', 'prod'], colour: 'cyan' }],
    },
  ],
  transcript: 'The Oracle Fusion Cloud Applications update policy as described by Oracle: quarterly releases named by year and A to D, cohorts, readiness material, test (non-production) environments updated on the first Friday of the update month and production two weeks later on the third Friday, Thursday updates for Middle East regions, opt-in features, optional monthly maintenance packs and concurrent maintenance. Explained in our own words.',
  related: { tools: ['change-risk-assessment', 'raci-matrix-builder'], walkthroughs: ['change-advisory-board', 'fusion-security-model', 'cicd-pipeline-stages'] },
}
