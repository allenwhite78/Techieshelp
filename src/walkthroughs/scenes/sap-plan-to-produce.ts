import type { Scene } from '../types'

/**
 * No. 191 (handoff part 2 §3.13, no. 182): Plan-to-Produce in S/4HANA: demand, the MRP run, planned orders,
 * conversion to production orders, release and goods issue of components, confirmation, goods receipt of the
 * finished product and settlement. Transaction codes are facts; product and numbers are fictional.
 */
const P = { w: 180, h: 90 }
export const sapPlanToProduce: Scene = {
  slug: 'sap-plan-to-produce',
  title: 'Plan-to-Produce in S/4HANA',
  summary: 'Follow manufacturing in SAP S/4HANA from demand to finished stock: the MRP run, planned orders, conversion to a production order, issuing components, confirming the work, receiving the product and settling its costs.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'dem', kind: 'archimate:business-object', label: 'Demand', sublabel: 'sales orders + forecast', x: 20, y: 60, ...P },
    { id: 'mrp', kind: 'archimate:business-process', label: 'MRP run', sublabel: 'MRP Live · MD01N', x: 250, y: 60, ...P },
    { id: 'pl', kind: 'archimate:business-object', label: 'Planned order', sublabel: '500 e-bikes', x: 480, y: 60, ...P, hidden: true },
    { id: 'preq', kind: 'archimate:business-object', label: 'Purchase requisition', sublabel: 'for short components', x: 480, y: 200, ...P, hidden: true },
    { id: 'po', kind: 'archimate:business-object', label: 'Production order', sublabel: 'BOM + routing', x: 710, y: 60, ...P, hidden: true },
    { id: 'gi', kind: 'archimate:business-process', label: 'Issue components', sublabel: 'movement 261', x: 940, y: 60, w: 220, h: 90, hidden: true },
    { id: 'conf', kind: 'archimate:business-process', label: 'Confirmation', sublabel: 'CO11N · time, yield', x: 940, y: 280, w: 220, h: 90, hidden: true },
    { id: 'gr', kind: 'archimate:business-process', label: 'Goods receipt', sublabel: 'movement 101 · finished', x: 710, y: 280, ...P, hidden: true },
    { id: 'set', kind: 'archimate:business-process', label: 'Settlement', sublabel: 'variances to finance', x: 480, y: 420, ...P, hidden: true },
  ],
  edges: [
    { id: 'd-m', from: 'dem', to: 'mrp', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'm-pl', from: 'mrp', to: 'pl', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'm-pr', from: 'mrp', to: 'preq', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', route: [[340, 245]], hidden: true },
    { id: 'pl-po', from: 'pl', to: 'po', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', text: 'convert', hidden: true },
    { id: 'po-gi', from: 'po', to: 'gi', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', text: 'release', hidden: true },
    { id: 'gi-c', from: 'gi', to: 'conf', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'c-gr', from: 'conf', to: 'gr', kind: 'archimate:triggering', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'gr-s', from: 'gr', to: 'set', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'right', route: [[800, 465]], hidden: true },
  ],
  steps: [
    {
      id: 'demand', title: 'Demand',
      caption: 'A bike maker has sales orders and a forecast, entered as planned independent requirements, for its e-bike. Together they say how many must be available and when.',
      actions: [{ do: 'highlight', target: 'dem', colour: 'violet' }],
    },
    {
      id: 'mrp', title: 'The MRP run',
      caption: 'MRP Live nets demand against stock and open orders, explodes the bill of materials level by level, and schedules backwards from the due date using lead times.',
      actions: [{ do: 'packet', edge: 'd-m' }, { do: 'highlight', target: 'mrp', colour: 'amber', pulse: true, at: 500 }],
    },
    {
      id: 'proposals', title: 'Planned orders and requisitions',
      caption: 'For things made in-house it creates planned orders: 500 e-bikes. For bought-in parts that will run short, such as batteries, it creates purchase requisitions for buyers.',
      actions: [{ do: 'show', target: ['pl', 'preq', 'm-pl', 'm-pr'] }, { do: 'packet', edge: 'm-pl', label: '500' }, { do: 'packet', edge: 'm-pr', label: 'batteries', at: 300 }],
    },
    {
      id: 'convert', title: 'Convert to a production order',
      caption: 'The production planner converts the planned order into a production order. It copies the bill of materials and routing, so it now lists every component and every operation at each work centre.',
      actions: [{ do: 'show', target: ['po', 'pl-po'] }, { do: 'packet', edge: 'pl-po' }],
    },
    {
      id: 'release', title: 'Release and issue components',
      caption: 'Releasing the order allows work to start and prints shop papers. Components are issued from stock to the order with movement type 261, which charges their cost to it.',
      actions: [{ do: 'show', target: ['gi', 'po-gi'] }, { do: 'packet', edge: 'po-gi', label: 'release' }, { do: 'badge', target: 'gi', text: 'Frames, motors, batteries', tone: 'ok', at: 800 }],
    },
    {
      id: 'confirm', title: 'Confirm the work',
      caption: 'Each operation is confirmed with the yield, scrap and time taken. Labour and machine time are charged to the order, and the order’s status shows how far it has got.',
      actions: [{ do: 'show', target: ['conf', 'gi-c'] }, { do: 'packet', edge: 'gi-c' }, { do: 'badge', target: 'conf', text: '498 good, 2 scrap', tone: 'warn', at: 700 }],
    },
    {
      id: 'receive', title: 'Receive and settle',
      caption: 'The 498 finished e-bikes are received into stock with movement type 101. At period end the order is settled: the difference between actual and standard cost goes to finance as variances.',
      actions: [{ do: 'show', target: ['gr', 'set', 'c-gr', 'gr-s'] }, { do: 'packet', edge: 'c-gr', label: '498 bikes' }, { do: 'packet', edge: 'gr-s', label: 'variance', at: 700 }],
    },
  ],
  transcript: 'Plan-to-Produce in SAP S/4HANA as documented by SAP: planned independent requirements and sales orders as demand, MRP Live (MD01N), planned orders and purchase requisitions, conversion to production orders with bill of materials and routing, order release, goods issue with movement type 261, confirmations (CO11N), goods receipt with movement type 101, and order settlement. Explained in our own words. SAP and S/4HANA are trademarks of SAP SE; the product and numbers are fictional.',
  related: { tools: ['capacity-planner', 'decision-matrix'], articles: ['application-capacity-planning'], walkthroughs: ['sap-procure-to-pay', 'sap-universal-journal', 'digital-twin-telemetry'] },
}
