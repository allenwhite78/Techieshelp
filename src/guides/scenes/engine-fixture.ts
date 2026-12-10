import type { Scene } from '../../walkthroughs/types'

/** Tiny diagram for the engine fixture guide (tests and preview only): you, the CLI and a resource group. */
export const engineFixtureScene: Scene = {
  slug: 'guide-engine-fixture',
  title: 'A tagged resource group',
  summary: 'You use the Azure CLI to create a tagged resource group in a subscription.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 900, h: 360 },
  groups: [{ id: 'sub', kind: 'azure:subscription', label: 'Subscription', x: 380, y: 40, w: 480, h: 280 }],
  nodes: [
    { id: 'you', kind: 'net:user', label: 'You', sublabel: 'Contributor', x: 40, y: 128, w: 130, h: 104 },
    { id: 'rg', kind: 'azure:resource-group', label: '{{resourceGroup}}', sublabel: 'owner tag', x: 545, y: 128, w: 150, h: 104, hidden: true },
  ],
  edges: [{ id: 'you-rg', from: 'you', to: 'rg', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'az group create', hidden: true }],
  steps: [
    { id: 'start', title: 'Your subscription', caption: 'You start with an Azure subscription and the Contributor role on it.', actions: [{ do: 'highlight', target: 'sub' }] },
    { id: 'create', title: 'Create the group', caption: 'One command creates the resource group in your chosen region, with an owner tag.', actions: [{ do: 'show', target: 'rg' }, { do: 'draw', edge: 'you-rg' }, { do: 'packet', edge: 'you-rg', label: 'create', at: 600 }] },
    { id: 'check', title: 'Check it', caption: 'The group reports Succeeded and shows the owner tag.', actions: [{ do: 'badge', target: 'rg', text: 'Succeeded', tone: 'ok', sticky: true }] },
  ],
  related: {},
}
