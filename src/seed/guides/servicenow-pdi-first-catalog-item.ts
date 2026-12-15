/**
 * G8 (enterprise apps), ServiceNow: a Personal Developer Instance (PDI) and a first Service Catalog item with
 * variables, previewed and kept safe from reclamation.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026 (servicenow.com/docs, ServiceNow's own product documentation):
 * - Obtaining a PDI: sign in to the Developer Site; Request Instance in the header; Request an Instance dialog,
 *   select a release, Request; the "Your instance is ready!" dialog gives the URL and password; Open Instance.
 * - Understanding PDIs: hibernation when idle (data kept; waking resets the timer); returned to the pool after ten
 *   days unused; activity = signing in or developer tasks; save work in source control or update sets; restrictions.
 * - Create or edit a catalog item (Brazil): All > Service Catalog > Catalog Definition > Maintain Items; New; fill
 *   the Catalog Item form; Submit. Role: admin.
 * - Catalog Item form: Name, Catalogs, Category (after Catalogs), Short Description, Description, Active, Owner,
 *   Flow / Workflow / Execution plan under Process Engine; Preview Item.
 * - Create a service catalog variable (Brazil): Maintain Items; select the item; Variables related list, New;
 *   select the type; Question, Name, Mandatory, Order.
 * - Resetting your PDI to its initial state; Releasing your PDI: Account menu > My Instance; Reset and wipe
 *   instance / Release instance.
 * ServiceNow's pages say "Catalog Definition" (create item) and "Catalog Definitions" (create variable) for the same
 * menu; the guide uses Maintain Items, which both share.
 */
import type { GuideSeed } from '.'

const D = 'https://www.servicenow.com/docs/r'
const S = {
  obtain: { title: 'Obtaining a PDI (ServiceNow)', url: `${D}/application-development/obtaining_a_pdi.html` },
  understand: { title: 'Understanding PDIs (ServiceNow)', url: `${D}/application-development/understanding_pdis.html` },
  reset: { title: 'Resetting your PDI to its initial state (ServiceNow)', url: `${D}/application-development/resetting_your_pdi_to_its_initial_state.html` },
  release: { title: 'Releasing your PDI (ServiceNow)', url: `${D}/application-development/releasing_your_pdi.html` },
  item: { title: 'Create or edit a catalog item (ServiceNow)', url: `${D}/servicenow-platform/service-catalog/t_DefineACatalogItem.html` },
  form: { title: 'Catalog Item form (ServiceNow)', url: `${D}/servicenow-platform/service-catalog/catalog-item-form.html` },
  variable: { title: 'Create a service catalog variable (ServiceNow)', url: `${D}/servicenow-platform/service-catalog/t_CreateAVariableForACatalogItem.html` },
}

export const servicenowPdiFirstCatalogItem: GuideSeed = {
  slug: 'servicenow-pdi-first-catalog-item',
  title: 'ServiceNow: a free developer instance and your first catalogue item',
  summary: 'Get a free ServiceNow Personal Developer Instance, keep it from being reclaimed, and build a first Service Catalog item: name, catalogue and category, two questions for the requester, a fulfilment flow, and a preview before anyone orders it.',
  outcome: 'By the end you have your own ServiceNow instance and an active catalogue item that asks two questions, is fulfilled by a flow you chose, and has been previewed as a requester would see it.',
  inShort: 'Sign in to the ServiceNow Developer Site, select Request Instance, pick a release and open the instance with the password it shows (store it in your password manager). Go to Maintain Items, select New, fill in Name, Catalogs, Category and Short Description, pick a flow, and Submit. Add two variables from the Variables related list, then use Preview Item. Sign in at least every ten days, or the instance can be reclaimed.',
  keyPoints: [
    { point: 'A PDI is free, but it hibernates when idle and is returned to the pool after ten days unused.' },
    { point: 'Save anything you want to keep in an update set or source control; a reclaimed PDI is reset.' },
    { point: 'Pick Catalogs before Category: the Category field only works once Catalogs is filled in.' },
    { point: 'Variables are the questions on the order form; Order sets their position, lowest first.' },
    { point: 'PDIs can’t be cloned to or from customer instances, so build real work on your company’s own instances.' },
  ],
  guideType: 'deploy',
  category: 'enterprise-apps',
  vendors: ['servicenow'],
  product: 'ServiceNow Personal Developer Instance',
  difficulty: 'beginner',
  timeMinutes: 40,
  costNote: 'Free (ServiceNow Developer Program)',
  freeToTry: true,
  worksWith: 'ServiceNow PDI on a current release (December 2026)',
  licences: 'None: PDIs are free through the ServiceNow Developer Program.',
  roles: [{ role: 'ServiceNow Developer Site account' }, { role: 'admin on the PDI (you get this with the instance)' }],
  prerequisites: [
    { item: 'A ServiceNow ID to sign in to the Developer Site (developer.servicenow.com).' },
    { item: 'A password manager to keep the instance password in.' },
    { item: 'An idea for a first item, for example a request for new software.' },
  ],
  blastRadius: 'Your own developer instance only. Nothing here touches a company instance.',
  productionWarning: 'A PDI is for learning and testing. Don’t put company data in it, and build real catalogue items on your organisation’s own instances.',
  sceneSlug: 'guide-servicenow-pdi-catalog',
  variables: [
    { key: 'itemName', label: 'Catalogue item name', default: 'Request new software', pattern: '^[A-Za-z0-9 ,&()._-]{2,80}$' },
    { key: 'question1', label: 'First question', default: 'Which software do you need?', pattern: '^[A-Za-z0-9 ,&()?._-]{2,120}$' },
    { key: 'question2', label: 'Second question', default: 'Why do you need it?', pattern: '^[A-Za-z0-9 ,&()?._-]{2,120}$' },
  ],
  steps: [
    {
      key: 'request',
      title: 'Request your developer instance',
      diagramFocus: ['devsite', 'pdi'],
      why: 'A PDI gives you a full instance to learn and test on without touching a company instance. The Developer Site assigns one on the release you pick.',
      portal: {
        breadcrumb: [{ item: 'Developer Site' }, { item: 'Request Instance' }],
        settings: [
          { setting: 'Request an Instance', value: 'Select a ServiceNow release, then Request' },
          { setting: 'Your instance is ready!', value: 'Copy the instance URL and password into your password manager, then Open Instance' },
        ],
      },
      watchOut: 'The instance password isn’t your Developer Site password. Keep it in your password manager, not in notes or email.',
      verify: { expected: 'The instance opens in a new tab and you can sign in.' },
      rollback: 'Release the instance (see Tear down).',
      sources: [S.obtain],
    },
    {
      key: 'keep',
      title: 'Keep it from being reclaimed',
      diagramFocus: ['pdi'],
      why: 'Idle PDIs hibernate: the database and application server stop, but data is kept, and waking resets the timer. After ten days unused the instance goes back to the pool and is reset, so anything not saved elsewhere is lost.',
      portal: {
        settings: [
          { setting: 'Activity', value: 'Sign in, or do developer work such as creating a table or a field, at least every ten days' },
          { setting: 'Your work', value: 'Capture it in an update set or commit it to source control' },
        ],
      },
      watchOut: 'If you come back to a hibernating instance, sign in to the Developer Site to wake it.',
      verify: { expected: 'You can open the instance and sign in.' },
      rollback: 'Nothing to undo.',
      sources: [S.understand],
    },
    {
      key: 'item',
      title: 'Create the catalogue item',
      diagramFocus: ['item'],
      why: 'A catalogue item is what people order. Its Short Description shows on the catalogue home page, in search results and on the order form, so make it plain.',
      portal: {
        breadcrumb: [{ item: 'All' }, { item: 'Service Catalog' }, { item: 'Catalog Definition' }, { item: 'Maintain Items' }, { item: 'New' }],
        settings: [
          { setting: 'Name', value: '{{itemName}}' },
          { setting: 'Catalogs', value: 'The catalogue it should appear in (fill this before Category)' },
          { setting: 'Category', value: 'The category it belongs in' },
          { setting: 'Short Description', value: 'One line saying what people get' },
          { setting: 'Active', value: 'Ticked' },
          { setting: 'Owner', value: 'Yourself (the owner can edit the item)' },
        ],
      },
      verify: { expected: '{{itemName}} appears in the Maintain Items list after you select Submit.' },
      rollback: 'Untick Active so it can’t be ordered.',
      sources: [S.item, S.form],
    },
    {
      key: 'fulfil',
      title: 'Choose how it’s fulfilled',
      diagramFocus: ['item', 'flow'],
      why: 'Under Process Engine, a flow, workflow or execution plan defines how a request for the item is fulfilled. Pick one of them, not several.',
      portal: {
        breadcrumb: [{ item: '{{itemName}}' }, { item: 'Process Engine' }],
        settings: [
          { setting: 'Flow', value: 'The flow that should fulfil requests for {{itemName}}' },
          { setting: 'Workflow / Execution plan', value: 'Empty' },
        ],
      },
      watchOut: 'If you build your own flow later, test it on the PDI with a request before copying the pattern anywhere else.',
      verify: { expected: 'Process Engine on {{itemName}} names your flow.' },
      rollback: 'Clear the Flow field.',
      sources: [S.form],
    },
    {
      key: 'variables',
      title: 'Ask the requester two questions',
      diagramFocus: ['item', 'requester'],
      why: 'Variables are the questions on the order form; their answers travel with the request to whoever fulfils it. Make the important one mandatory so requests arrive complete.',
      portal: {
        breadcrumb: [{ item: 'Maintain Items' }, { item: '{{itemName}}' }, { item: 'Variables' }, { item: 'New' }],
        settings: [
          { setting: 'Type', value: 'The kind of answer you want (for example a single line of text)' },
          { setting: 'Question', value: '{{question1}}, then a second variable for {{question2}}' },
          { setting: 'Name', value: 'Leave empty to fill it from the question, or enter a short name' },
          { setting: 'Mandatory', value: 'Ticked for {{question1}}' },
          { setting: 'Order', value: '100 for the first, 200 for the second (lower appears higher)' },
        ],
      },
      watchOut: 'Don’t add questions that ask for passwords or other secrets. Request forms are stored and shown to the people who fulfil them.',
      verify: { expected: 'The Variables related list on {{itemName}} shows both questions in the right order.' },
      rollback: 'Delete the variable from the Variables related list.',
      sources: [S.variable],
    },
    {
      key: 'preview',
      title: 'Preview it as a requester',
      diagramFocus: ['requester', 'item'],
      why: 'Preview Item shows the item as it will look in the catalogue, in a new window, so you can check the wording and the questions before anyone orders it.',
      portal: {
        breadcrumb: [{ item: '{{itemName}}' }, { item: 'Preview Item' }],
        settings: [{ setting: 'Check', value: 'Short Description, both questions in order, and the mandatory marker on {{question1}}' }],
      },
      verify: { expected: 'The preview shows {{itemName}} with {{question1}} then {{question2}}.' },
      rollback: 'Nothing to undo.',
      sources: [S.form],
    },
  ],
  finalChecks: 'Your PDI opens with the password from your password manager, {{itemName}} is active with a flow under Process Engine, its two questions appear in order in Preview Item, and your work is in an update set or source control.',
  teardown: 'To start again, use Account menu, My Instance, Reset and wipe instance (back up first; it can take a couple of hours). To give the instance up, use Account menu, My Instance, Release instance, pick a reason and select Release instance.',
  related: {
    tools: ['service-catalogue-entry', 'sla-ola-builder'],
    walkthroughs: ['incident-lifecycle'],
    articles: ['service-catalogue-entries'],
    cheatSheets: [],
    guides: ['jira-service-management-it-service-space'],
  },
  nextSteps: [
    { label: 'Write a service catalogue entry', href: '/apps/service-catalogue-entry' },
    { label: 'Service catalogue entries explained', href: '/articles/service-catalogue-entries' },
  ],
  faqs: [
    { question: 'Is a ServiceNow developer instance free?', answer: 'Yes. Personal Developer Instances come free with the ServiceNow Developer Program; you request one from the Developer Site.' },
    { question: 'Why did my ServiceNow PDI disappear?', answer: 'PDIs hibernate when idle and are returned to the pool after ten days unused, when they are reset. Sign in regularly and keep your work in update sets or source control.' },
    { question: 'Where do I create a catalog item in ServiceNow?', answer: 'Go to All, Service Catalog, Catalog Definition, Maintain Items and select New. Fill in the Catalog Item form and select Submit.' },
    { question: 'How do I add questions to a catalog item?', answer: 'Open the item from Maintain Items, select New in the Variables related list, pick the variable type, and fill in Question, Name, Mandatory and Order.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G8) under the label-to-source check, from ServiceNow’s own docs only (community posts were read but not used as sources). The Developer Site’s menus have moved between releases; the guide uses the labels on ServiceNow’s Obtaining, Releasing and Resetting pages. ServiceNow says “Catalog Definition” on the create-item page and “Catalog Definitions” on the variable page, so the create step follows the newer create-item page. The Catalog Item form page doesn’t list a fulfilment group or user criteria fields, so the guide leaves them out; it also says Preview Item, not Try It. The example Order values (100, 200) and the advice to choose one fulfilment method are ours. Not run on a live PDI here.',
}
