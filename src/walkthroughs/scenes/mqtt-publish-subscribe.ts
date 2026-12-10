import type { Scene } from '../types'

/**
 * No. 181 (handoff part 2 §3.12, no. 172): MQTT publish/subscribe through a broker: connect, subscribe with
 * wildcards, publish with QoS, retained messages and the Last Will. Topic names are fictional.
 */
const B = { w: 190, h: 80 }
export const mqttPublishSubscribe: Scene = {
  slug: 'mqtt-publish-subscribe',
  title: 'MQTT publish and subscribe',
  summary: 'How MQTT moves sensor data: devices connect to a broker, subscribers ask for topics with wildcards, a publish fans out to every match, and retained messages, QoS levels and the Last Will handle new subscribers, flaky networks and dead devices.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 's1', kind: 'archimate:device', label: 'Boiler sensor', sublabel: 'leeds', x: 20, y: 120, ...B },
    { id: 's2', kind: 'archimate:device', label: 'Boiler sensor', sublabel: 'york', x: 20, y: 340, ...B },
    { id: 'brk', kind: 'archimate:system-software', label: 'MQTT broker', sublabel: 'TLS on port 8883', x: 470, y: 230, w: 220, h: 90 },
    { id: 'dash', kind: 'archimate:application-component', label: 'Dashboard', sublabel: 'site/+/boiler/temp', x: 960, y: 60, ...B },
    { id: 'alert', kind: 'archimate:application-component', label: 'Alert service', sublabel: 'site/+/boiler/#', x: 960, y: 230, ...B },
    { id: 'store', kind: 'archimate:application-component', label: 'Time-series store', sublabel: 'site/#', x: 960, y: 400, ...B, hidden: true },
  ],
  edges: [
    { id: 's1-b', from: 's1', to: 'brk', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[330, 160], [330, 260]] },
    { id: 's2-b', from: 's2', to: 'brk', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[330, 380], [330, 290]] },
    { id: 'b-d', from: 'brk', to: 'dash', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[820, 255], [820, 100]] },
    { id: 'b-a', from: 'brk', to: 'alert', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'b-s', from: 'brk', to: 'store', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[820, 295], [820, 440]], hidden: true },
  ],
  steps: [
    {
      id: 'connect', title: 'Everyone connects to the broker',
      caption: 'Sensors and apps never talk to each other directly. Each opens one long-lived connection to the broker, over TLS, with a client ID and its own credentials or certificate.',
      actions: [{ do: 'packet', edge: 's1-b', label: 'CONNECT' }, { do: 'packet', edge: 's2-b', label: 'CONNECT', at: 200 }, { do: 'packet', edge: 'b-d', label: 'CONNACK', reverse: true, at: 700 }, { do: 'packet', edge: 'b-a', label: 'CONNACK', reverse: true, at: 700 }],
    },
    {
      id: 'subscribe', title: 'Subscribe with wildcards',
      caption: 'The dashboard subscribes to site/+/boiler/temp, where + matches one level, so it gets every site’s temperature. The alert service uses # to take everything under each boiler.',
      actions: [{ do: 'packet', edge: 'b-d', label: 'SUBSCRIBE', reverse: true }, { do: 'packet', edge: 'b-a', label: 'SUBSCRIBE', reverse: true, at: 300 }, { do: 'highlight', target: ['dash', 'alert'], colour: 'violet', at: 800 }],
    },
    {
      id: 'publish', title: 'Publish once, deliver to every match',
      caption: 'The Leeds sensor publishes 71.5 to site/leeds/boiler/temp. It does not know who is listening. The broker matches the topic against every subscription and forwards a copy to each.',
      actions: [{ do: 'packet', edge: 's1-b', label: '71.5' }, { do: 'packet', edge: 'b-d', label: '71.5', at: 700 }, { do: 'packet', edge: 'b-a', label: '71.5', at: 700 }],
    },
    {
      id: 'qos', title: 'Quality of service',
      caption: 'Each message has a QoS. 0 is fire and forget, 1 is at least once with an acknowledgement and resend, and 2 is exactly once with a four-step handshake. Telemetry usually uses 0 or 1.',
      actions: [{ do: 'packet', edge: 's2-b', label: 'QoS 1' }, { do: 'packet', edge: 's2-b', label: 'PUBACK', reverse: true, at: 700 }],
    },
    {
      id: 'retain', title: 'Retained messages',
      caption: 'The sensors set the retain flag, so the broker keeps the last value per topic. When the time-series store subscribes later, it gets the latest reading at once instead of waiting for the next one.',
      actions: [{ do: 'show', target: ['store', 'b-s'] }, { do: 'packet', edge: 'b-s', label: 'SUBSCRIBE', reverse: true, at: 300 }, { do: 'packet', edge: 'b-s', label: 'retained 71.5', at: 900 }],
    },
    {
      id: 'will', title: 'The Last Will',
      caption: 'When it connected, the York sensor left a Last Will: publish offline to its status topic. Its power fails, the broker notices the missed keepalives and publishes the will for it.',
      actions: [{ do: 'badge', target: 's2', text: 'Power lost', tone: 'fail' }, { do: 'badge', target: 'brk', text: 'Keepalive missed', tone: 'warn', at: 600 }, { do: 'packet', edge: 'b-a', label: 'york: offline', at: 1100 }],
    },
    {
      id: 'secure', title: 'Lock down topics',
      caption: 'Brokers enforce access lists per client: a sensor may only publish to its own site’s topics and subscribe to its command topic. Without that, one stolen device could read or spoof the whole estate.',
      actions: [{ do: 'highlight', target: 'brk', colour: 'cyan', pulse: true }],
    },
  ],
  transcript: 'MQTT 3.1.1 and 5.0 as specified by OASIS: CONNECT and CONNACK, topic levels and the + and # wildcards, QoS 0, 1 and 2, retained messages, keepalive and the Last Will and Testament, explained in our own words. Topics and values are fictional.',
  related: { tools: ['mqtt-topic-designer', 'iot-protocol-selector', 'iot-data-volume'], articles: ['mqtt-topic-design-acl-security', 'iot-sensor-data-volume-mqtt-overhead', 'choosing-iot-wireless-protocol'], walkthroughs: ['iot-device-provisioning', 'edge-vs-cloud-processing', 'event-driven-pub-sub'] },
}
