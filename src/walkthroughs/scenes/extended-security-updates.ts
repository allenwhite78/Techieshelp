import type { Scene } from '../types'

/**
 * YW2 (content plan §7): what Extended Security Updates buy, using Windows Server 2016. Checked 22 Dec 2026 against
 * Microsoft Learn: Lifecycle FAQ, Extended Security Updates (a last-resort paid option; Critical and Important updates;
 * up to three years; 2016 ESUs are paid in Azure too); Prepare to deliver ESUs through Azure Arc (support ends 12 Jan
 * 2027; no new features, non-security fixes or design changes; keyless, monthly); and the Windows Server blog of
 * 20 Dec 2026 (Azure VMs opt in one by one; Arc needs Software Assurance, SPLA or a server subscription). Year ends are
 * those in our ESU guide: 11 Jan 2028, 9 Jan 2029, 8 Jan 2030. Contoso is fictional.
 */
const Y = { w: 190, h: 90 }
export const extendedSecurityUpdates: Scene = {
  slug: 'extended-security-updates',
  title: 'Extended Security Updates vs migrating',
  summary: 'What happens when Windows Server 2016 support ends on 12 January 2027: what Extended Security Updates include and leave out, how you get them, what drives the cost, and how to use the time to move.',
  category: 'windows',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  groups: [
    { id: 'buy', kind: 'archimate:grouping', label: 'Buy time: Extended Security Updates (ESU)', x: 300, y: 30, w: 870, h: 190 },
    { id: 'move', kind: 'archimate:grouping', label: 'Move: a supported platform', x: 300, y: 320, w: 870, h: 190 },
  ],
  nodes: [
    { id: 'now', kind: 'archimate:plateau', label: 'Windows Server 2016', sublabel: 'supported to 12 Jan 2027', x: 30, y: 225, w: 220, h: 100 },
    { id: 'y1', kind: 'archimate:plateau', label: 'ESU year 1', sublabel: 'to 11 Jan 2028', x: 325, y: 90, ...Y },
    { id: 'y2', kind: 'archimate:plateau', label: 'ESU year 2', sublabel: 'to 9 Jan 2029', x: 535, y: 90, ...Y },
    { id: 'y3', kind: 'archimate:plateau', label: 'ESU year 3', sublabel: 'to 8 Jan 2030', x: 745, y: 90, ...Y },
    { id: 'end', kind: 'archimate:gap', label: 'No more updates', x: 955, y: 90, ...Y },
    { id: 'plan', kind: 'archimate:work-package', label: 'Find what still runs on it', x: 325, y: 380, w: 230, h: 90 },
    { id: 'do', kind: 'archimate:work-package', label: 'Upgrade, move or retire', x: 610, y: 380, w: 230, h: 90 },
    { id: 'new', kind: 'archimate:plateau', label: 'Supported platform', sublabel: 'all updates, full support', x: 905, y: 380, w: 240, h: 90 },
  ],
  edges: [
    { id: 'n-y1', from: 'now', to: 'y1', kind: 'archimate:triggering', fromSide: 'top', toSide: 'left' },
    { id: 'y1-y2', from: 'y1', to: 'y2', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'y2-y3', from: 'y2', to: 'y3', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'y3-e', from: 'y3', to: 'end', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'n-p', from: 'now', to: 'plan', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'left' },
    { id: 'p-d', from: 'plan', to: 'do', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'd-n', from: 'do', to: 'new', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'y1-d', from: 'y1', to: 'do', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', hidden: true },
  ],
  steps: [
    {
      id: 'ends', title: 'Support ends on one day',
      caption: 'On 12 January 2027 Windows Server 2016 stops getting free security updates. Nothing breaks that day. But each flaw found afterwards stays open, and attackers can study the fixes made for newer versions to find it.',
      actions: [{ do: 'highlight', target: 'now', colour: 'amber' }, { do: 'badge', target: 'now', text: 'ends 12 Jan 2027', tone: 'warn', at: 700 }],
    },
    {
      id: 'buys', title: 'What ESU buys: time',
      caption: 'Extended Security Updates are a paid way to keep getting security updates for up to three more years, one year at a time. Microsoft calls them a last resort for servers you can’t move in time.',
      actions: [{ do: 'packet', edge: 'n-y1', label: 'ESU', colour: 'violet' }, { do: 'highlight', target: ['y1', 'y2', 'y3'], colour: 'violet', at: 900 }],
    },
    {
      id: 'not', title: 'What it leaves out',
      caption: 'You get updates rated Critical or Important, and nothing else: no new features, no fixes for ordinary bugs and only limited technical support. Software makers may drop the old version too, ESU or not.',
      actions: [{ do: 'badge', target: 'y1', text: 'security updates', tone: 'ok' }, { do: 'badge', target: 'y2', text: 'no bug fixes', tone: 'fail', at: 700 }, { do: 'badge', target: 'y3', text: 'no features', tone: 'fail', at: 1200 }],
    },
    {
      id: 'get', title: 'How you get it',
      caption: 'On your own hardware or in another cloud, connect the server to Azure Arc and link an ESU licence. You also need Software Assurance, SPLA or a server subscription. Azure VMs aren’t enrolled automatically: you opt in each one.',
      actions: [{ do: 'packet', edge: 'n-y1', label: 'Azure Arc', colour: 'cyan' }, { do: 'badge', target: 'now', text: 'eligible? enrolled?', tone: 'warn', at: 900 }],
    },
    {
      id: 'cost', title: 'What it costs',
      caption: 'The bill depends on the edition and number of cores, and it’s paid through Azure. Running the server in Azure doesn’t make it free: that was true for Windows Server 2012, but 2016 ESUs are charged on Azure VMs as well.',
      actions: [{ do: 'badge', target: 'y1', text: '£ per core', tone: 'warn' }, { do: 'badge', target: 'y2', text: '£ per core', tone: 'warn', at: 500 }, { do: 'badge', target: 'y3', text: '£ per core', tone: 'warn', at: 1000 }],
    },
    {
      id: 'move', title: 'Moving is the real fix',
      caption: 'List what each server does and who depends on it. Some can be upgraded in place, some rebuilt or moved to a cloud service, and some switched off. Every server you retire needs no ESU at all.',
      actions: [{ do: 'packet', edge: 'n-p', label: 'inventory' }, { do: 'packet', edge: 'p-d', label: 'plan', at: 800 }, { do: 'packet', edge: 'd-n', label: 'migrate', colour: 'lime', at: 1600 }],
    },
    {
      id: 'both', title: 'Use both: pay only for the stragglers',
      caption: 'Move most servers before the deadline and enrol the few you can’t. Through Azure Arc the charge is monthly and stops once a server is upgraded or retired, so give each one an owner and a leaving date.',
      actions: [{ do: 'draw', edge: 'y1-d' }, { do: 'packet', edge: 'y1-d', label: 'moved: stop paying', colour: 'lime', at: 600 }, { do: 'highlight', target: 'new', colour: 'lime', at: 1400 }],
    },
    {
      id: 'cliff', title: 'After year three there’s nothing left to buy',
      caption: 'ESU for Windows Server 2016 ends on 8 January 2030. A server still running then gets no more updates at any price. Three years goes quickly if the move hasn’t started.',
      actions: [{ do: 'highlight', target: 'end', colour: 'rose', pulse: true }, { do: 'badge', target: 'end', text: '8 Jan 2030', tone: 'fail', at: 500 }],
    },
  ],
  transcript: 'Extended Security Updates for Windows Server 2016 compared with migrating, from Microsoft’s lifecycle FAQ, its Azure Arc documentation and the Windows Server team’s blog (checked 22 December 2026): support ends on 12 January 2027; ESUs give Critical and Important security updates for up to three years, to 8 January 2030; they’re a paid offering in Azure too. Drawn with ArchiMate plateaus, work packages and a gap, in our own words.',
  related: { tools: ['it-deadline-calendar'], articles: ['it-end-of-support-dates'], walkthroughs: ['windows-update-wsus-wufb-autopatch', 'cloud-migration-7rs'] },
}
