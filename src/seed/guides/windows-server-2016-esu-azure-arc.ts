/**
 * Deadline guide D2 (content plan 12 Dec 2026): Windows Server 2016 Extended Security Updates through Azure Arc (operate).
 * Sources checked 12 Dec 2026 against Microsoft Learn:
 * - Windows Server 2016 lifecycle: ESU Year 1 runs from 13 Jan 2027 to 11 Jan 2028; Year 2 to 9 Jan 2029; Year 3 to 8 Jan 2030 (updated 11 Nov 2026).
 * - Lifecycle FAQ, Extended Security Updates (11 Nov 2026):
 *   - Standard and Datacenter only. 2016 ESUs are a paid offering in Azure too: no free ESUs on Azure VMs, and Azure installation details
 *     come "when generally available".
 *   - Arc: vCore licensing is Standard rate, with an 8-core minimum per VM and VMs only. pCore licensing covers either edition, with a
 *     16-core minimum per server, and covers hosts, VMs or both.
 *   - Volume Licensing: annual SKUs; Years 2 and 3 need the earlier years; needs SA, a subscription or SPLA.
 *   - No technical support is included. (The FAQ's text says extended support ends "January 12, 2026", contradicting its own table and the
 *     lifecycle page; the guide uses the lifecycle page.)
 * - Prepare to deliver ESUs through Azure Arc (5 Oct 2026): configurable from 3 Aug 2026, billing from 13 Jan 2027, Connected Machine agent
 *   1.62 or later, SA through Volume Licensing (or SPLA or a Server Subscription), keyless and pay-as-you-go. AVS and Azure Local VMs get
 *   free ESUs and shouldn't enrol; VDI uses MAK keys.
 * - Deliver ESUs (5 Oct 2026): Azure Arc → Licenses → Windows Server 2016 ESU licenses → Create (resource group, name, activation status,
 *   region, SKU, cores). Then Eligible resources → Enable ESUs, where you choose the core type. Verify with `azcmagent show` (Extended
 *   Security Updates: Active).
 * - Programmatically manage ESU licences (5 Oct 2026): unlink is a PUT to the machine's licenseProfiles/default with an empty esuProfile;
 *   transitioning from Volume Licensing isn't supported for 2016. Its CLI syntax lists 2012 targets only, so the guide uses the portal.
 *   Learn doesn't say when billing stops after unlinking or deactivating, and the guide says so.
 * - azcmagent show reference (1 Dec 2025); Get-ADComputer (-Filter with -Properties, as in its examples).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  lifecycle: { title: 'Windows Server 2016 lifecycle', url: `${LEARN}/lifecycle/products/windows-server-2016` },
  faq: { title: 'Lifecycle FAQ: Extended Security Updates', url: `${LEARN}/lifecycle/faq/extended-security-updates` },
  prepare: { title: 'Prepare to deliver Extended Security Updates for Windows Server through Azure Arc', url: `${LEARN}/azure/azure-arc/servers/prepare-extended-security-updates` },
  deliver: { title: 'Deliver Extended Security Updates for Windows Server', url: `${LEARN}/azure/azure-arc/servers/deliver-extended-security-updates` },
  api: { title: 'Programmatically deploy and manage Azure Arc Extended Security Updates licenses', url: `${LEARN}/azure/azure-arc/servers/api-extended-security-updates` },
  disconnect: { title: 'azcmagent disconnect', url: `${LEARN}/azure/azure-arc/servers/azcmagent-disconnect` },
  show: { title: 'azcmagent show', url: `${LEARN}/azure/azure-arc/servers/azcmagent-show` },
  getAdComputer: { title: 'Get-ADComputer', url: `${LEARN}/powershell/module/activedirectory/get-adcomputer` },
}

export const windowsServer2016EsuAzureArc: GuideSeed = {
  slug: 'windows-server-2016-esu-azure-arc',
  title: 'Windows Server 2016 Extended Security Updates through Azure Arc',
  summary: 'Keep Windows Server 2016 servers you can’t upgrade by 12 January 2027 patched for up to three more years. Decide which servers really need ESUs, check they qualify, connect them to Azure Arc, create a Windows Server 2016 ESU licence, enable it on each server and confirm the agent shows ESUs as active.',
  outcome: 'By the end each 2016 server you can’t upgrade in time is enrolled in Extended Security Updates through Azure Arc, with the agent showing ESUs as Active and billing starting on 13 January 2027.',
  inShort: 'Windows Server 2016 Extended Security Updates give Critical and Important security updates after support ends on 12 January 2027, for up to three years (to 8 January 2030). Through Azure Arc, connect the server with agent 1.62 or later, create a Windows Server 2016 ESU licence in Azure Arc → Licenses (Standard or Datacenter, number of cores), then select the server under Eligible resources → Enable ESUs and choose physical or virtual cores. Check with azcmagent show. You need Software Assurance, a subscription or SPLA; billing starts on 13 January 2027.',
  keyPoints: [
    { point: 'ESUs are a paid, last-resort bridge: security updates only, no new features or technical support.' },
    { point: 'Standard and Datacenter only, for up to three years after 12 January 2027.' },
    { point: 'Azure Arc enrolment is keyless and billed monthly through Azure from 13 January 2027.' },
    { point: 'Virtual cores: 8-core minimum per VM. Physical cores: 16-core minimum per server.' },
    { point: 'Unlike 2012, Windows Server 2016 ESUs aren’t free on Azure VMs.' },
  ],
  guideType: 'operate',
  category: 'windows-server',
  vendors: ['microsoft', 'azure'],
  product: 'Azure Arc',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Paid per core, monthly through Azure, from 13 January 2027; needs Software Assurance, a subscription or SPLA',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Windows Server 2016 Standard and Datacenter, on-premises or at another cloud provider, with the Azure Connected Machine agent 1.62 or later (December 2026)',
  licences: 'Windows Server 2016 licences with active Software Assurance through Volume Licensing (EA, EAS, EES, SCE or Open Value), or licensed through SPLA or a Server Subscription. The ESUs themselves are billed through Azure.',
  roles: [{ role: 'Contributor (or Owner) on the resource group that holds the Arc machines and the licence' }, { role: 'Local administrator on each server, to install or update the agent' }],
  prerequisites: [
    { item: 'An Azure subscription and resource group ({{rg}}) for the Arc machines and the licence.' },
    { item: 'Proof of Software Assurance, a Server Subscription or SPLA for the Windows Server 2016 licences.' },
    { item: 'Outbound HTTPS from each server to the Azure Arc endpoints.' },
    { item: 'An upgrade or migration plan for every server you enrol: ESUs buy time, they don’t replace the upgrade.' },
  ],
  blastRadius: 'Billing for every core you put on the licence, and the update eligibility of the servers you link to it. Linking a licence doesn’t restart or change the server itself.',
  productionWarning: 'You pay for every core provisioned on the licence, so size it to the servers you’ll actually link. Microsoft doesn’t publish how quickly billing stops if you unlink or deactivate, so check Cost Management after any change.',
  sceneSlug: 'guide-ws2016-esu',
  variables: [
    { key: 'rg', label: 'Resource group', default: 'rg-arc-esu', pattern: '^[A-Za-z0-9._()-]{1,90}$' },
    { key: 'licence', label: 'ESU licence name', default: 'esu-ws2016-standard', pattern: '^[A-Za-z0-9-]{1,64}$' },
    { key: 'region', label: 'Azure region', default: 'uksouth', pattern: '^[a-z0-9]+$' },
    { key: 'server', label: 'Server name', default: 'APP01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'cores', label: 'Cores on the licence', default: '16', pattern: '^[0-9]{1,5}$', help: 'At least 8 per VM (virtual cores) or 16 per server (physical cores).' },
  ],
  steps: [
    {
      key: 'inventory',
      title: 'List the 2016 servers and decide which need ESUs',
      diagramFocus: ['servers'],
      why: 'ESUs cost the full licence price each year, so only enrol the servers you genuinely can’t upgrade or retire by 12 January 2027.',
      powershell: 'Get-ADComputer -Filter \'OperatingSystem -like "*2016*"\' -Properties OperatingSystem | Format-Table Name, OperatingSystem',
      watchOut: 'Servers outside your domain won’t appear: add them from your asset list. Upgrade what you can first (see the upgrade guide).',
      verify: { expected: 'A short list of 2016 servers that can’t be upgraded or retired in time, each with an owner and a date it will be.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.lifecycle, S.getAdComputer],
    },
    {
      key: 'eligible',
      title: 'Check each server qualifies for Arc ESUs',
      diagramFocus: ['servers'],
      why: 'Some editions, licences and hosting places aren’t eligible, and a few should get ESUs another way.',
      portal: {
        settings: [
          { setting: 'Edition', value: 'Windows Server 2016 Standard or Datacenter' },
          { setting: 'Licensing', value: 'Software Assurance through Volume Licensing, SPLA or a Server Subscription' },
          { setting: 'Azure VMware Solution or Azure Local VMs', value: 'Don’t enrol through Arc: Microsoft gives these ESUs free' },
          { setting: 'VDI machines', value: 'Don’t use Arc: use Multiple Activation Keys (MAK)' },
          { setting: 'Azure VMs', value: 'Paid for 2016 (not free as with 2012): follow Microsoft’s Azure instructions' },
        ],
      },
      verify: { expected: 'Every server on your list is Standard or Datacenter, covered by SA, SPLA or a subscription, and not in one of the excluded places.' },
      rollback: 'Nothing to undo.',
      sources: [S.prepare, S.faq],
    },
    {
      key: 'arc',
      title: 'Connect each server to Azure Arc',
      diagramFocus: ['servers', 'arc'],
      why: 'Arc ESUs are delivered to Arc-enabled servers, and Windows Server 2016 needs the Connected Machine agent 1.62 or later.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: 'Azure Arc' }, { item: 'Infrastructure' }, { item: 'Machines' }, { item: 'Onboard/Create' }, { item: 'Onboard existing machines' }],
        settings: [
          { setting: 'Resource group', value: '{{rg}}' },
          { setting: 'Agent version', value: '1.62 or later' },
          { setting: 'Network', value: 'Outbound HTTPS to the Arc endpoints (a smaller set is enough if Arc is only for ESUs)' },
        ],
      },
      watchOut: 'The Azure Arc-enabled servers guide covers onboarding step by step. If Arc is only for ESUs, Microsoft lists the reduced set of endpoints you need to allow.',
      verify: { shell: 'powershell', code: 'azcmagent show', expected: 'Agent status Connected, and an agent version of 1.62 or later.' },
      rollback: 'Run azcmagent disconnect on the server (it removes the Azure resource), then uninstall the agent.',
      sources: [S.prepare, S.show, S.disconnect],
    },
    {
      key: 'licence',
      title: 'Create a Windows Server 2016 ESU licence',
      diagramFocus: ['licence'],
      why: 'The licence is what you’re billed for: one licence covers the cores of the servers you link to it.',
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: 'Azure Arc' }, { item: 'Licenses' }, { item: 'Windows Server 2016 ESU licenses' }, { item: 'Create' }],
        settings: [
          { setting: 'Resource group', value: '{{rg}}' },
          { setting: 'License name', value: '{{licence}}' },
          { setting: 'Activation status', value: 'Activated (billing starts on 13 January 2027)' },
          { setting: 'Region', value: '{{region}}' },
          { setting: 'SKU', value: 'Windows Server 2016 Standard or Windows Server 2016 Datacenter' },
          { setting: 'Number of cores', value: '{{cores}}' },
          { setting: 'Next', value: 'Confirm Software Assurance, then Create' },
        ],
      },
      watchOut: 'Core type (physical or virtual) isn’t chosen here: you pick it when you enable ESUs on each server. Virtual cores need 8 per VM; physical cores 16 per server.',
      verify: { expected: '{{licence}} appears under Windows Server 2016 ESU licenses with the SKU and cores you chose.' },
      rollback: 'Delete the licence before you link any servers to it.',
      sources: [S.deliver, S.faq],
    },
    {
      key: 'enable',
      title: 'Enable ESUs on each server',
      diagramFocus: ['licence', 'servers'],
      why: 'Linking the licence to a server is what makes it eligible for 2016 ESU updates.',
      portal: {
        breadcrumb: [{ item: 'Azure Arc' }, { item: 'Licenses' }, { item: 'Windows Server 2016 ESU licenses' }, { item: 'Eligible resources' }],
        settings: [
          { setting: 'Select', value: '{{server}} (and the other servers on your list)' },
          { setting: 'Action', value: 'Enable ESUs' },
          { setting: 'Core type', value: 'Physical cores or Virtual cores' },
          { setting: 'License', value: '{{licence}}' },
        ],
      },
      verify: { expected: 'The ESUs status column shows Enabled for {{server}}.' },
      rollback: 'Unlink the licence: Microsoft documents this as a PUT to the machine’s licenseProfiles/default resource with an empty esuProfile. Then check Cost Management, because Microsoft doesn’t say when billing stops.',
      sources: [S.deliver, S.api],
    },
    {
      key: 'check',
      title: 'Confirm the server sees its ESUs',
      diagramFocus: ['servers'],
      why: 'The portal shows the link; the agent on the server confirms it will actually receive the updates.',
      powershell: 'azcmagent show',
      verify: { shell: 'powershell', code: 'azcmagent show', expected: 'The Extended Security Updates section shows Active.' },
      rollback: 'Nothing to undo: this only reads.',
      sources: [S.deliver, S.show],
    },
  ],
  finalChecks: 'After 13 January 2027, check each enrolled server installs that month’s security update as normal, and keep the upgrade date for each one in your plan. Years 2 and 3 cost the same again, so retire servers as early as you can.',
  teardown: 'When a server is upgraded or retired, unlink it from the licence and reduce the licence’s core count, so you stop paying for cores you don’t use.',
  related: {
    tools: ['m365-license-matrix', 'windows-error-translator'],
    walkthroughs: ['azure-arc-servers'],
    articles: ['windows-event-ids-every-admin-should-know'],
    guides: ['azure-arc-servers', 'windows-server-2016-upgrade-2025', 'wsus-windows-updates'],
  },
  nextSteps: [
    { label: 'Plan the upgrade itself: Windows Server 2016 to 2025', href: '/guides/windows-server-2016-upgrade-2025' },
    { label: 'Onboard servers to Azure Arc', href: '/guides/azure-arc-servers' },
  ],
  faqs: [
    { question: 'Are there Extended Security Updates for Windows Server 2016?', answer: 'Yes. Microsoft offers paid ESUs for Windows Server 2016 Standard and Datacenter for up to three years after support ends on 12 January 2027, to 8 January 2030.' },
    { question: 'Are Windows Server 2016 ESUs free on Azure?', answer: 'No. Unlike Windows Server 2012, Microsoft says 2016 ESUs are a paid offering in Azure. VMs on Azure VMware Solution and Azure Local get them free and shouldn’t enrol through Arc.' },
    { question: 'When does billing start?', answer: 'You could configure Windows Server 2016 ESUs from 3 August 2026, and billing begins on 13 January 2027.' },
    { question: 'Do I need a product key?', answer: 'Not through Azure Arc: enrolment is keyless and billed through Azure. VDI machines use Multiple Activation Keys instead.' },
    { question: 'Can I move from Volume Licensing ESUs to Azure Arc later?', answer: 'Microsoft says transitioning from Volume Licensing isn’t supported for Windows Server 2016 ESUs, so choose your route at the start.' },
    { question: 'Do ESUs include support?', answer: 'Only for deploying the ESUs and for problems a security update causes. There’s no general technical support, new features or non-security fixes.' },
  ],
  status: 'published',
  reviewIntervalDays: 30,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan D2) from Microsoft Learn: the Windows Server 2016 lifecycle page, the ESU lifecycle FAQ, and the Arc ESU prepare, deliver and API pages, plus azcmagent show and Get-ADComputer. Portal steps are copied from the deliver page. No Azure CLI: Learn’s az connectedmachine license syntax lists only 2012 targets. The unlink rollback is the API page’s REST call. Learn doesn’t say when billing stops after an unlink or deactivation, and the guide says so. The FAQ page’s text gives the end of support as 12 January 2026, against its own table and the lifecycle page (2027); the guide uses 2027. Azure VM 2016 ESU delivery is “to be provided when generally available”, so the guide doesn’t cover it. Review every 30 days until the deadline passes.',
}
