import type { Scene } from '../types'

/**
 * No. 183 (handoff part 2 §3.12, no. 174): edge processing vs cloud for a vibration-monitored motor: what
 * sending raw data costs, filtering and inference at the edge, acting locally, store-and-forward and pushing
 * a retrained model back down. Numbers are illustrative.
 */
const B = { w: 180, h: 80 }
export const edgeVsCloudProcessing: Scene = {
  slug: 'edge-vs-cloud-processing',
  title: 'Edge processing vs cloud',
  summary: 'A vibration sensor on a factory motor, processed two ways: everything streamed to the cloud, or filtered and analysed on an edge gateway that acts in milliseconds and sends only what matters, with models trained in the cloud.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'site', kind: 'archimate:grouping', label: 'Factory floor', x: 20, y: 30, w: 520, h: 570 },
    { id: 'cl', kind: 'archimate:grouping', label: 'Cloud', x: 740, y: 30, w: 440, h: 570 },
  ],
  nodes: [
    { id: 'motor', kind: 'archimate:equipment', label: 'Conveyor motor', x: 50, y: 80, ...B },
    { id: 'sens', kind: 'archimate:device', label: 'Vibration sensor', sublabel: '1,000 readings a second', x: 50, y: 300, ...B },
    { id: 'gw', kind: 'archimate:node', label: 'Edge gateway', sublabel: 'filter · model · buffer', x: 320, y: 300, ...B, hidden: true },
    { id: 'plc', kind: 'archimate:device', label: 'Motor controller', x: 320, y: 80, ...B, hidden: true },
    { id: 'ing', kind: 'archimate:technology-service', label: 'Ingestion', x: 780, y: 300, ...B },
    { id: 'lake', kind: 'archimate:system-software', label: 'Storage and analytics', sublabel: 'history, dashboards', x: 980, y: 300, w: 180, h: 80 },
    { id: 'ml', kind: 'archimate:application-process', label: 'Train model', sublabel: 'on months of data', x: 980, y: 480, w: 180, h: 80, hidden: true },
  ],
  edges: [
    { id: 'm-s', from: 'motor', to: 'sens', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 's-i', from: 'sens', to: 'ing', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', route: [[140, 450], [870, 450]], text: 'raw stream' },
    { id: 'i-l', from: 'ing', to: 'lake', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 's-g', from: 'sens', to: 'gw', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'g-p', from: 'gw', to: 'plc', kind: 'archimate:flow', fromSide: 'top', toSide: 'bottom', route: 'straight', text: 'stop', hidden: true },
    { id: 'g-i', from: 'gw', to: 'ing', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'summaries, events', hidden: true },
    { id: 'l-m', from: 'lake', to: 'ml', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'm-g', from: 'ml', to: 'gw', kind: 'archimate:flow', fromSide: 'left', toSide: 'bottom', route: [[410, 520]], text: 'new model', hidden: true },
  ],
  steps: [
    {
      id: 'raw', title: 'Send everything to the cloud',
      caption: 'The simplest design streams every reading to the cloud: 1,000 a second from one sensor is about 7 GB a month. Multiply by 400 motors and the network and storage bills arrive fast.',
      actions: [{ do: 'packet', edge: 's-i', label: 'raw', count: 3 }, { do: 'packet', edge: 'i-l', at: 900 }, { do: 'badge', target: 'ing', text: '≈ 7 GB per sensor a month', tone: 'warn', at: 1200 }],
    },
    {
      id: 'latency', title: 'Too slow to act',
      caption: 'A bearing starts to fail. The round trip to the cloud and back is hundreds of milliseconds on a good day, and nothing at all when the site’s internet link drops.',
      actions: [{ do: 'badge', target: 'motor', text: 'Bearing failing', tone: 'fail' }, { do: 'badge', target: 'sens', text: 'Link down', tone: 'fail', at: 600 }],
    },
    {
      id: 'edge', title: 'Add an edge gateway',
      caption: 'A small computer on the factory floor takes the raw stream instead. It turns 1,000 readings a second into a few features, such as peak and frequency bands, and runs a trained anomaly model on them.',
      actions: [{ do: 'show', target: ['gw', 's-g'] }, { do: 'hide', target: 's-i' }, { do: 'packet', edge: 's-g', label: 'raw', count: 3 }],
    },
    {
      id: 'act', title: 'Act locally',
      caption: 'When the model flags the failing bearing, the gateway tells the motor controller to slow and stop within milliseconds, with or without an internet connection.',
      actions: [{ do: 'show', target: ['plc', 'g-p'] }, { do: 'packet', edge: 'g-p', label: 'stop' }, { do: 'badge', target: 'plc', text: 'Stopped in 40 ms', tone: 'ok', at: 700 }],
    },
    {
      id: 'send', title: 'Send what matters',
      caption: 'Upstream go one-minute summaries and the anomaly event, a tiny fraction of the raw volume. If the link is down, the gateway buffers them and forwards when it is back.',
      actions: [{ do: 'show', target: 'g-i' }, { do: 'packet', edge: 'g-i', label: 'event' }, { do: 'packet', edge: 'i-l', at: 600 }, { do: 'badge', target: 'ing', text: '≈ 50 MB per sensor a month', tone: 'ok', at: 1000 }],
    },
    {
      id: 'train', title: 'The cloud still learns',
      caption: 'The cloud keeps the history across all sites, which is where models are trained and compared. An improved model is packaged and pushed back down to every gateway.',
      actions: [{ do: 'show', target: ['ml', 'l-m', 'm-g'] }, { do: 'packet', edge: 'l-m' }, { do: 'packet', edge: 'm-g', label: 'model v4', at: 700 }],
    },
    {
      id: 'split', title: 'Splitting the work',
      caption: 'Put work at the edge when it needs millisecond response, must survive outages or would cost too much to ship. Keep it in the cloud when it needs the big picture, heavy compute or long history.',
      actions: [{ do: 'highlight', target: ['gw', 'plc'], colour: 'violet' }, { do: 'highlight', target: ['lake', 'ml'], colour: 'cyan' }],
    },
  ],
  transcript: 'Edge computing patterns for industrial IoT as described in the Azure IoT Edge and AWS IoT Greengrass documentation: local filtering and inference, local actions, store-and-forward when offline, and deploying cloud-trained models to edge devices, explained in our own words. Data volumes are rough illustrations.',
  related: { tools: ['iot-data-volume', 'iot-platform-cost', 'ot-segmentation-planner'], articles: ['iot-sensor-data-volume-mqtt-overhead', 'ot-network-segmentation-purdue-iec62443'], walkthroughs: ['mqtt-publish-subscribe', 'digital-twin-telemetry', 'iot-device-provisioning'] },
}
