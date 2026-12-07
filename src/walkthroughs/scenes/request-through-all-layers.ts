import type { Scene } from '../types'

/**
 * One customer order traced through the ArchiMate 3.2 core layers using serving (a service serves its user),
 * realization (behaviour or an element realizes a service), access (a component reads or writes a data object)
 * and the technology layer serving the application layer.
 */
export const requestThroughAllLayers: Scene = {
  slug: 'request-through-all-layers',
  title: 'One request through all ArchiMate layers',
  summary: 'A single online order traced from the customer down through business, application and technology layers in ArchiMate, and back up again for impact analysis.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 720 },
  groups: [
    { id: 'business', kind: 'archimate:grouping', label: 'Business layer', x: 20, y: 20, w: 1160, h: 270 },
    { id: 'application', kind: 'archimate:grouping', label: 'Application layer', x: 20, y: 310, w: 1160, h: 220 },
    { id: 'technology', kind: 'archimate:grouping', label: 'Technology layer', x: 20, y: 550, w: 1160, h: 160 },
  ],
  nodes: [
    { id: 'customer', kind: 'archimate:business-actor', label: 'Customer', x: 40, y: 80, w: 220, h: 70 },
    { id: 'bsvc', kind: 'archimate:business-service', label: 'Online ordering', x: 330, y: 80, w: 220, h: 70 },
    { id: 'bproc', kind: 'archimate:business-process', label: 'Handle order', x: 330, y: 200, w: 220, h: 70 },
    { id: 'asvc', kind: 'archimate:application-service', label: 'Order API', x: 330, y: 350, w: 220, h: 70 },
    { id: 'acomp', kind: 'archimate:application-component', label: 'Order service', x: 620, y: 350, w: 220, h: 70 },
    { id: 'dobj', kind: 'archimate:data-object', label: 'Order', x: 910, y: 350, w: 220, h: 70 },
    { id: 'tsvc', kind: 'archimate:technology-service', label: 'Container hosting', x: 620, y: 590, w: 220, h: 70 },
    { id: 'node', kind: 'archimate:node', label: 'Kubernetes cluster', x: 910, y: 590, w: 220, h: 70 },
  ],
  edges: [
    { id: 'e1', from: 'bsvc', to: 'customer', kind: 'archimate:serving', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e2', from: 'bproc', to: 'bsvc', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e3', from: 'asvc', to: 'bproc', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e4', from: 'acomp', to: 'asvc', kind: 'archimate:realization', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
    { id: 'e5', from: 'acomp', to: 'dobj', kind: 'archimate:access', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e6', from: 'tsvc', to: 'acomp', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'e7', from: 'node', to: 'tsvc', kind: 'archimate:realization', fromSide: 'left', toSide: 'right', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'layers', title: 'Three layers, one request',
      caption: 'ArchiMate describes an organisation in layers: business (what people do), application (the software) and technology (what it runs on). Follow one customer order down through all three.',
      actions: [{ do: 'highlight', target: ['customer', 'acomp', 'node'] }],
    },
    {
      id: 'service', title: 'The customer uses a business service',
      caption: 'The customer sees a business service: Online ordering. A Serving relationship, drawn as an open arrowhead pointing at the user, says this service serves the customer. The customer doesn’t care how it’s delivered.',
      actions: [{ do: 'draw', edge: 'e1' }, { do: 'highlight', target: 'bsvc', at: 900 }],
    },
    {
      id: 'process', title: 'A business process realizes it',
      caption: 'Behind the service sits the business process Handle order: take the order, take payment, dispatch. Realization, the dashed line with a hollow triangle, says the process is how the service is actually delivered.',
      actions: [{ do: 'draw', edge: 'e2' }, { do: 'highlight', target: 'bproc', at: 900 }],
    },
    {
      id: 'app-service', title: 'Software serves the process',
      caption: 'Steps of the process are automated by an application service, the Order API. It serves the process the same way a business service serves the customer. This is where business meets IT.',
      actions: [{ do: 'draw', edge: 'e3' }, { do: 'highlight', target: 'asvc', at: 900 }],
    },
    {
      id: 'component', title: 'A component does the work',
      caption: 'The Order service application component realizes the API. When an order arrives, it writes an Order data object. The Access relationship shows that the component reads and writes that data.',
      actions: [{ do: 'draw', edge: 'e4' }, { do: 'draw', edge: 'e5', at: 500 }, { do: 'highlight', target: ['acomp', 'dobj'], at: 1200 }],
    },
    {
      id: 'technology', title: 'Technology serves the software',
      caption: 'The component runs on a technology service, Container hosting, which is realized by a Kubernetes cluster node. The same Serving and Realization pattern repeats one layer down.',
      actions: [{ do: 'draw', edge: 'e6' }, { do: 'draw', edge: 'e7', at: 500 }, { do: 'highlight', target: ['tsvc', 'node'], at: 1200 }],
    },
    {
      id: 'trace', title: 'The order, end to end',
      caption: 'Read top to bottom, the model answers how the business does something. The order flows from the customer through the process and API into the component and its data, hosted on the cluster.',
      actions: [
        { do: 'packet', edge: 'e1', label: 'order', reverse: true }, { do: 'packet', edge: 'e2', label: 'order', reverse: true, at: 700 },
        { do: 'packet', edge: 'e3', label: 'order', reverse: true, at: 1400 }, { do: 'packet', edge: 'e4', label: 'order', reverse: true, at: 2100 },
        { do: 'packet', edge: 'e5', label: 'save', at: 2800 },
      ],
    },
    {
      id: 'impact', title: 'Read bottom up for impact',
      caption: 'Read bottom to top, the same model answers what breaks if something fails. If the cluster goes down, the Order service, the API, the Handle order process and the customer’s Online ordering are all affected.',
      actions: [
        { do: 'badge', target: 'node', text: 'Outage', tone: 'fail' },
        { do: 'highlight', target: ['tsvc', 'acomp', 'asvc', 'bproc', 'bsvc', 'customer'], colour: 'rose', at: 600 },
      ],
    },
  ],
  related: { tools: ['architecture-diagram-generator'], articles: [], walkthroughs: ['capability-to-application-map', 'motivation-chain', 'kerberos-authentication'] },
}
