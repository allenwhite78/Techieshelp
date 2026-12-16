import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: a Citrix Virtual Apps and Desktops site moves from 2203 LTSR to 2607 LTSR in Citrix's order. Generic notation. */
export const citrixLtsrUpgradeScene: Scene = {
  slug: 'guide-citrix-ltsr-upgrade',
  title: 'Citrix 2203 LTSR to 2607 LTSR',
  summary: 'The License Server is upgraded first, then StoreFront and half the Delivery Controllers; the database and site are upgraded from Site Manager, then the other Controllers and the VDAs.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'old', kind: 'net:server', label: '2203 LTSR site', sublabel: 'End of Life 23 Mar 2027', x: 40, y: 60, w: 260, h: 100 },
    { id: 'lic', kind: 'net:server', label: 'License Server', sublabel: 'first · LicServVerify', x: 40, y: 230, w: 260, h: 100 },
    { id: 'sf', kind: 'net:server', label: 'StoreFront · Director', sublabel: 'App_Data backed up', x: 40, y: 400, w: 260, h: 100 },
    { id: 'ddc1', kind: 'net:server', label: 'Controllers 1–2', sublabel: 'upgraded first', x: 445, y: 60, w: 260, h: 100 },
    { id: 'db', kind: 'net:database', label: 'Site databases', sublabel: 'backed up · Site Manager', x: 445, y: 230, w: 260, h: 100 },
    { id: 'ddc2', kind: 'net:server', label: 'Controllers 3–4', sublabel: 'upgraded after the site', x: 445, y: 400, w: 260, h: 100 },
    { id: 'vda', kind: 'net:client', label: 'VDAs', sublabel: 'master image · catalog', x: 860, y: 230, w: 260, h: 100 },
  ],
  edges: [
    { id: 'l', from: 'old', to: 'lic', kind: 'net:flow', route: 'straight', text: 'licensing first' },
    { id: 'c', from: 'ddc1', to: 'db', kind: 'net:flow', route: 'straight', text: 'upgrade site' },
    { id: 'r', from: 'db', to: 'ddc2', kind: 'net:flow', route: 'straight', text: 'then the rest' },
    { id: 'v', from: 'db', to: 'vda', kind: 'net:flow', route: 'straight', text: 'VDAs last' },
  ],
  steps: [
    { id: 'lic', title: 'License Server first', caption: 'Upgrade the License Server and check it with LicServVerify before any other core component.', actions: [{ do: 'packet', edge: 'l', label: 'licence' }] },
    { id: 'half', title: 'Half the Controllers, then the site', caption: 'With the databases backed up, upgrade half the Controllers, then the database and site from Site Manager.', actions: [{ do: 'packet', edge: 'c', label: 'site' }] },
    { id: 'rest', title: 'The rest, then the VDAs', caption: 'Upgrade the remaining Controllers, then the VDAs on the master image and the catalogs.', actions: [{ do: 'packet', edge: 'r', label: 'install' }, { do: 'packet', edge: 'v', label: 'VDA' }, { do: 'badge', target: 'vda', text: '2607', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
