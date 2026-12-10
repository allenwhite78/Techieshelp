import type { Scene } from '../types'

/**
 * No. 184 (handoff part 2 §3.12, no. 175): a digital twin of a building updated from telemetry: a model of
 * twins and relationships, ingestion and mapping, properties rolling up, queries, and a what-if before a
 * command goes back. Building and values are fictional.
 */
const B = { w: 180, h: 76 }
export const digitalTwinTelemetry: Scene = {
  slug: 'digital-twin-telemetry',
  title: 'A digital twin updating from telemetry',
  summary: 'How a digital twin of an office stays live: a model of floors, rooms and an air handling unit, sensor telemetry mapped onto twin properties, changes rolling up the graph, and an app that queries the twin before sending a command back.',
  category: 'cloud-infrastructure',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'twin', kind: 'archimate:grouping', label: 'Twin graph', x: 560, y: 30, w: 620, h: 400 }],
  nodes: [
    { id: 'ahu', kind: 'archimate:equipment', label: 'Air handling unit', sublabel: 'real, on the roof', x: 20, y: 60, ...B },
    { id: 'sen', kind: 'archimate:device', label: 'Room sensors', sublabel: 'temp · CO₂ · occupancy', x: 20, y: 250, ...B },
    { id: 'hub', kind: 'archimate:technology-service', label: 'IoT ingestion', x: 300, y: 250, w: 170, h: 76 },
    { id: 'map', kind: 'archimate:application-function', label: 'Map to twins', sublabel: 'sensor id → twin id', x: 300, y: 420, w: 170, h: 76, hidden: true },
    { id: 'bld', kind: 'archimate:data-object', label: 'Building: Contoso House', x: 780, y: 60, ...B },
    { id: 'fl', kind: 'archimate:data-object', label: 'Floor 3', sublabel: 'avg temp', x: 600, y: 190, ...B },
    { id: 'rm', kind: 'archimate:data-object', label: 'Room 3.14', sublabel: 'temp 21.0 · 4 people', x: 600, y: 320, ...B },
    { id: 'tahu', kind: 'archimate:data-object', label: 'AHU-2 twin', sublabel: 'fan 60%', x: 960, y: 190, ...B },
    { id: 'app', kind: 'archimate:application-component', label: 'Facilities app', sublabel: '3D view · alerts', x: 960, y: 480, ...B, hidden: true },
  ],
  edges: [
    { id: 'a-s', from: 'ahu', to: 'sen', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 's-h', from: 'sen', to: 'hub', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'telemetry' },
    { id: 'h-m', from: 'hub', to: 'map', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'm-r', from: 'map', to: 'rm', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', route: [[690, 458]], text: 'update', hidden: true },
    { id: 'b-f', from: 'bld', to: 'fl', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', route: [[870, 160], [690, 160]] },
    { id: 'f-r', from: 'fl', to: 'rm', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 't-f', from: 'tahu', to: 'fl', kind: 'archimate:serving', fromSide: 'left', toSide: 'right', route: 'straight', text: 'serves' },
    { id: 'r-f', from: 'rm', to: 'fl', kind: 'archimate:flow', fromSide: 'right', toSide: 'right', route: [[820, 358], [820, 240]], text: 'roll up', hidden: true },
    { id: 'app-t', from: 'app', to: 'tahu', kind: 'archimate:access', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 't-a', from: 'tahu', to: 'ahu', kind: 'archimate:flow', fromSide: 'top', toSide: 'right', route: [[1050, 14], [240, 14], [240, 98]], text: 'command', hidden: true },
  ],
  steps: [
    {
      id: 'model', title: 'A model, not a 3D picture',
      caption: 'The twin is a graph: a building contains floors, floors contain rooms, and an air handling unit serves a floor. Each twin has typed properties, defined in a model language such as DTDL.',
      actions: [{ do: 'highlight', target: ['bld', 'fl', 'rm', 'tahu'], colour: 'violet' }],
    },
    {
      id: 'telemetry', title: 'Telemetry arrives',
      caption: 'Sensors in room 3.14 send temperature, CO₂ and occupancy every minute to the IoT ingestion service, which knows devices, not rooms.',
      actions: [{ do: 'packet', edge: 's-h', label: '24.8 °C, 11 people' }],
    },
    {
      id: 'map', title: 'Map device to twin',
      caption: 'A small function looks up which twin each device belongs to and patches that twin’s properties. Room 3.14 is now 24.8 °C with 11 people: a meeting has started.',
      actions: [{ do: 'show', target: ['map', 'h-m', 'm-r'] }, { do: 'packet', edge: 'h-m' }, { do: 'packet', edge: 'm-r', label: 'patch', at: 500 }, { do: 'morph', target: 'rm', to: { sublabel: 'temp 24.8 · 11 people' }, at: 1100 }],
    },
    {
      id: 'rollup', title: 'Changes ripple through the graph',
      caption: 'The update raises an event, and rules follow the relationships: the floor’s average temperature is recalculated from its rooms. Nobody had to wire room 3.14 to the floor by hand.',
      actions: [{ do: 'show', target: 'r-f' }, { do: 'packet', edge: 'r-f', label: 'event' }, { do: 'morph', target: 'fl', to: { sublabel: 'avg temp 23.1' }, at: 800 }],
    },
    {
      id: 'query', title: 'Ask the twin',
      caption: 'The facilities app queries the graph, not individual sensors: which rooms on floors served by AHU-2 are over 24 °C and occupied? The answer comes back as twins, with context.',
      actions: [{ do: 'show', target: ['app', 'app-t'] }, { do: 'packet', edge: 'app-t', label: 'query', reverse: true }, { do: 'highlight', target: ['rm', 'tahu'], colour: 'amber', at: 600 }],
    },
    {
      id: 'whatif', title: 'Try it on the twin first',
      caption: 'Before acting, the app runs a what-if on the twin’s model: raising AHU-2’s fan to 80% should bring the room under 23 °C in about 15 minutes, within the energy budget.',
      actions: [{ do: 'badge', target: 'tahu', text: 'What-if: fan 80%', tone: 'ok' }],
    },
    {
      id: 'command', title: 'Close the loop',
      caption: 'The command goes back to the real unit through the building management system. New telemetry then confirms the change, and the twin shows the room cooling.',
      actions: [{ do: 'show', target: 't-a' }, { do: 'packet', edge: 't-a', label: 'fan 80%' }, { do: 'morph', target: 'tahu', to: { sublabel: 'fan 80%' }, at: 900 }, { do: 'packet', edge: 's-h', label: '22.9 °C', at: 1300 }],
    },
  ],
  transcript: 'Digital twin graphs, models in the Digital Twins Definition Language (DTDL), ingesting telemetry through an IoT hub and functions, event routes and graph queries, as described in the Azure Digital Twins documentation, explained in our own words. The building, devices and values are fictional.',
  related: { tools: ['iot-platform-cost', 'iot-data-volume', 'home-assistant-yaml'], articles: ['iot-sensor-data-volume-mqtt-overhead'], walkthroughs: ['edge-vs-cloud-processing', 'mqtt-publish-subscribe', 'iot-device-provisioning'] },
}
