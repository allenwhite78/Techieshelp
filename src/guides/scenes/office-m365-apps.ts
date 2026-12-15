import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: the Office Deployment Tool removes MSI Office and installs Microsoft 365 Apps from a share. Generic notation. */
export const officeM365AppsScene: Scene = {
  slug: 'guide-office-m365-apps',
  title: 'Office 2016, 2019 and 2021 to Microsoft 365 Apps',
  summary: 'The Office Deployment Tool downloads Microsoft 365 Apps to a file share once. Each device then runs it from the share: it removes the old MSI Office and installs Microsoft 365 Apps, which is licensed per user.',
  category: 'windows',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'odt', kind: 'net:client', label: 'Office Deployment Tool', sublabel: 'setup.exe · configuration.xml', x: 40, y: 90, w: 270, h: 104 },
    { id: 'share', kind: 'net:database', label: '{{share}}', sublabel: 'installation files', x: 40, y: 330, w: 270, h: 104 },
    { id: 'old', kind: 'net:server', label: 'Device', sublabel: 'Office 2016 (MSI)', x: 445, y: 330, w: 270, h: 104 },
    { id: 'new', kind: 'net:server', label: 'Device', sublabel: 'Microsoft 365 Apps · {{channel}}', x: 860, y: 330, w: 260, h: 104 },
    { id: 'licences', kind: 'net:cloud', label: 'Microsoft 365', sublabel: 'user licences', x: 860, y: 90, w: 260, h: 104 },
  ],
  edges: [
    { id: 'd', from: 'odt', to: 'share', kind: 'net:flow', route: 'straight', text: '/download' },
    { id: 'c', from: 'share', to: 'old', kind: 'net:flow', route: 'straight', text: '/configure' },
    { id: 'u', from: 'old', to: 'new', kind: 'net:flow', route: 'straight', text: 'RemoveMSI' },
    { id: 'a', from: 'new', to: 'licences', kind: 'net:flow', route: 'straight', text: 'licensed per user' },
  ],
  steps: [
    { id: 'download', title: 'Download once', caption: 'setup.exe /download puts the installation files on your share.', actions: [{ do: 'packet', edge: 'd', label: 'files' }] },
    { id: 'install', title: 'Replace Office', caption: 'setup.exe /configure removes the MSI Office and installs Microsoft 365 Apps; settings and documents stay.', actions: [{ do: 'packet', edge: 'c', label: 'install' }, { do: 'packet', edge: 'u', label: 'upgrade', at: 300 }] },
    { id: 'activate', title: 'Licensed per user', caption: 'Each user needs an account and a Microsoft 365 Apps licence.', actions: [{ do: 'packet', edge: 'a', label: 'licence' }, { do: 'badge', target: 'new', text: 'supported', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
