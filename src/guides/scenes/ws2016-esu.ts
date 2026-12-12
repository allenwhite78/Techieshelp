import type { Scene } from '../../walkthroughs/types'

/** Deadline guide D2: Windows Server 2016 servers connect to Azure Arc, a 2016 ESU licence is linked, and ESU updates flow after 12 Jan 2027. Azure icons + generic nodes. */
export const ws2016EsuScene: Scene = {
  slug: 'guide-ws2016-esu',
  title: 'Windows Server 2016 ESUs through Azure Arc',
  summary: 'Windows Server 2016 servers connect to Azure Arc with the Connected Machine agent. A Windows Server 2016 ESU licence is linked to them, so they keep receiving Critical and Important security updates after support ends, billed monthly through Azure.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 340 },
  nodes: [
    { id: 'servers', kind: 'net:server', label: '{{server}}', sublabel: 'Windows Server 2016', x: 40, y: 120, w: 260, h: 104 },
    { id: 'arc', kind: 'azure:arc', label: 'Azure Arc', sublabel: 'agent 1.62 or later', x: 450, y: 120, w: 240, h: 104 },
    { id: 'licence', kind: 'net:certificate', label: '{{licence}}', sublabel: '2016 ESU licence · {{cores}} cores', x: 850, y: 120, w: 260, h: 104 },
  ],
  edges: [
    { id: 'connect', from: 'servers', to: 'arc', kind: 'net:flow', route: 'straight', text: 'HTTPS 443' },
    { id: 'link', from: 'licence', to: 'arc', kind: 'net:link', route: 'straight', text: 'Enable ESUs' },
  ],
  steps: [
    { id: 'connect', title: 'Connect to Arc', caption: 'Each 2016 server runs the Connected Machine agent and appears as an Arc machine.', actions: [{ do: 'packet', edge: 'connect', label: 'connect' }] },
    { id: 'licence', title: 'Create and link a licence', caption: 'A Windows Server 2016 ESU licence, Standard or Datacenter, is linked to each server with physical or virtual cores.', actions: [{ do: 'packet', edge: 'link', label: 'ESU' }] },
    { id: 'active', title: 'ESUs active', caption: 'azcmagent show reports Extended Security Updates as Active; billing starts on 13 January 2027.', actions: [{ do: 'badge', target: 'servers', text: 'ESU active', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['azure-arc-servers'] },
}
