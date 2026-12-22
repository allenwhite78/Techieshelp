import type { Scene } from '../types'

/**
 * YW4 (content plan §7): what replaces the UK's analogue phone network. Checked 22 Dec 2026: Openreach, "Switching off PSTN"
 * (31 January 2027) and its guide for care providers (battery backup); GOV.UK, "Moving landlines to digital technologies"
 * (devices affected; VoIP, Digital Voice) and "UK transition from analogue to digital landlines" (ISDN goes too; not
 * every provider's analogue service ends in 2027); Ofcom's minimum of one hour's access to emergency calls in a power
 * cut for people who depend on their landline. Late lines: Openreach's switch-off report (Emergency Voice Access from
 * 1 February 2027) and ITPro (not for ISDN or multi-line services). Matches our article uk-pstn-switch-off. Contoso is fictional.
 */
const N = { w: 210, h: 100 }
export const pstnReplacement: Scene = {
  slug: 'pstn-replacement',
  title: 'What replaces the PSTN: digital voice, SIP trunks and SoGEA',
  summary: 'The UK’s analogue phone network closes on 31 January 2027. Follow three kinds of line in one office, a phone, a phone system and an alarm, from copper to their digital replacements, and see what changes in a power cut.',
  category: 'networking',
  notation: 'network',
  canvas: { w: 1200, h: 620 },
  groups: [{ id: 'office', kind: 'zone', label: 'Contoso’s office', x: 20, y: 30, w: 610, h: 560 }],
  nodes: [
    { id: 'phone', kind: 'net:client', label: 'Desk phone', sublabel: 'on an analogue line', x: 50, y: 90, ...N },
    { id: 'pbx', kind: 'net:server', label: 'Phone system', sublabel: 'on ISDN lines', x: 50, y: 270, ...N },
    { id: 'alarm', kind: 'net:client', label: 'Alarm and lift lines', sublabel: 'dial out by themselves', x: 50, y: 450, ...N },
    { id: 'router', kind: 'net:router', label: 'Broadband router', sublabel: 'needs mains power', x: 390, y: 270, ...N },
    { id: 'exchange', kind: 'net:switch', label: 'Telephone exchange', sublabel: 'the PSTN', x: 690, y: 90, ...N },
    { id: 'voice', kind: 'net:cloud', label: 'Voice provider', sublabel: 'calls over the internet', x: 690, y: 270, ...N },
    { id: 'mobile', kind: 'net:cloud', label: 'Mobile network', x: 690, y: 450, ...N, hidden: true },
    { id: 'world', kind: 'net:user', label: 'Everyone you call', x: 960, y: 270, ...N },
  ],
  edges: [
    { id: 'ph-ex', from: 'phone', to: 'exchange', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', offset: -14 },
    { id: 'pbx-ex', from: 'pbx', to: 'exchange', kind: 'net:link', fromSide: 'right', toSide: 'left', route: [[310, 320], [310, 140]], offset: [0, 0] },
    { id: 'al-ex', from: 'alarm', to: 'exchange', kind: 'net:link', fromSide: 'right', toSide: 'left', route: [[340, 500], [340, 166]], offset: [0, 26] },
    { id: 'ex-w', from: 'exchange', to: 'world', kind: 'net:link', fromSide: 'right', toSide: 'top' },
    { id: 'ro-v', from: 'router', to: 'voice', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', text: 'broadband' },
    { id: 'v-w', from: 'voice', to: 'world', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'ph-ro', from: 'phone', to: 'router', kind: 'net:link', fromSide: 'right', toSide: 'top', offset: [20, 0], hidden: true },
    { id: 'pbx-ro', from: 'pbx', to: 'router', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', offset: 20, hidden: true },
    { id: 'al-m', from: 'alarm', to: 'mobile', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight', offset: 14, hidden: true },
    { id: 'm-w', from: 'mobile', to: 'world', kind: 'net:link', fromSide: 'right', toSide: 'bottom', hidden: true },
  ],
  steps: [
    {
      id: 'copper', title: 'How it has always worked',
      caption: 'A copper wire runs from each phone socket to the telephone exchange. The exchange sends power down the wire, so a simple phone works even in a power cut. Alarms, lifts and door entry systems often have lines of their own.',
      actions: [{ do: 'packet', edge: 'ph-ex', label: 'call' }, { do: 'packet', edge: 'ex-w', label: 'call', at: 900 }, { do: 'packet', edge: 'pbx-ex', label: 'ISDN', colour: 'violet', at: 900 }, { do: 'packet', edge: 'al-ex', label: 'alarm', colour: 'amber', at: 1500 }],
    },
    {
      id: 'off', title: 'On 31 January 2027 it closes',
      caption: 'Openreach’s analogue phone network shuts on 31 January 2027. ISDN lines, which many office phone systems use, go with it. A single line that misses the date may get a limited emergency service for a while. ISDN and multi-line services can’t.',
      actions: [{ do: 'hide', target: ['ph-ex', 'pbx-ex', 'al-ex', 'ex-w'] }, { do: 'badge', target: 'exchange', text: 'closes 31 Jan 2027', tone: 'fail' }, { do: 'highlight', target: 'exchange', colour: 'rose' }],
    },
    {
      id: 'sogea', title: 'SoGEA: broadband without a phone line',
      caption: 'Older broadband was sold on top of a phone line. SoGEA is the same kind of copper and fibre connection without the phone service, for places that can’t yet get full fibre. Either way, the router becomes the way out for calls.',
      actions: [{ do: 'highlight', target: 'router', colour: 'cyan' }, { do: 'packet', edge: 'ro-v', label: 'data only', at: 700 }, { do: 'badge', target: 'router', text: 'SoGEA or full fibre', tone: 'ok', at: 700 }],
    },
    {
      id: 'digital', title: 'A single phone: digital voice',
      caption: 'For one or two lines, the broadband provider supplies a digital landline. The phone plugs into the router instead of the wall socket, and you can usually keep the number. Order the move from your provider rather than cancelling the old line first.',
      actions: [{ do: 'draw', edge: 'ph-ro' }, { do: 'packet', edge: 'ph-ro', label: 'call', at: 500 }, { do: 'packet', edge: 'ro-v', label: 'call', at: 1300 }, { do: 'packet', edge: 'v-w', label: 'call', at: 2100 }],
    },
    {
      id: 'sip', title: 'A phone system: SIP trunks',
      caption: 'A SIP trunk does the job of ISDN lines over your internet connection, so a sound phone system can stay. An older one may need a gateway or an upgrade. The alternative is a cloud phone system, with nothing on site but the phones.',
      actions: [{ do: 'draw', edge: 'pbx-ro' }, { do: 'packet', edge: 'pbx-ro', label: 'SIP', colour: 'violet', at: 500 }, { do: 'packet', edge: 'ro-v', label: 'SIP trunk', colour: 'violet', at: 1300 }],
    },
    {
      id: 'alarm', title: 'Alarms and lifts: ask the supplier',
      caption: 'These are the ones people forget. Their signals may not survive the change to digital voice, so don’t just plug them into the router. Many suppliers fit a mobile (4G) unit. Test each device after the change: make the real call.',
      actions: [{ do: 'show', target: 'mobile' }, { do: 'draw', edge: 'al-m', at: 400 }, { do: 'draw', edge: 'm-w', at: 400 }, { do: 'packet', edge: 'al-m', label: 'alarm', colour: 'amber', at: 900 }, { do: 'packet', edge: 'm-w', label: 'alarm', colour: 'amber', at: 1700 }],
    },
    {
      id: 'power', title: 'What changes in a power cut',
      caption: 'No mains, no router, no calls. Put a battery (UPS) behind the router and anything that must keep working. If someone depends on a landline or telecare alarm, tell the provider: they must offer a way to reach emergency services for at least an hour.',
      actions: [{ do: 'badge', target: 'router', text: 'no power', tone: 'fail' }, { do: 'highlight', target: ['router', 'phone', 'pbx'], colour: 'rose' }, { do: 'badge', target: 'mobile', text: 'own battery?', tone: 'warn', at: 900 }],
    },
    {
      id: 'plan', title: 'Start with a list of lines',
      caption: 'Find every line on the bill and the device on the end of it. Then choose for each: digital voice, SIP trunk, cloud phones, mobile, or cancel it. Some providers other than BT are working to their own dates, so check yours.',
      actions: [{ do: 'badge', target: 'phone', text: 'digital voice', tone: 'ok' }, { do: 'badge', target: 'pbx', text: 'SIP or cloud', tone: 'ok', at: 500 }, { do: 'badge', target: 'alarm', text: 'supplier’s 4G unit', tone: 'ok', at: 1000 }],
    },
  ],
  transcript: 'What replaces the UK’s Public Switched Telephone Network when Openreach closes it on 31 January 2027, from Openreach, GOV.UK and Ofcom guidance (checked 22 December 2026): SoGEA and full fibre broadband, digital voice, SIP trunks and mobile units for alarms and lifts, and the need for battery backup. Explained in our own words; Contoso is fictional.',
  related: { tools: ['ups-runtime-estimator', 'it-deadline-calendar'], articles: ['uk-pstn-switch-off'], walkthroughs: ['nat-port-forwarding', 'quic-http3'] },
}
