/**
 * Words for the Diagram Studio landing page (/diagram-studio) and its Markdown twin, in one place
 * (decision-studio-landing.md §1). Only what's live is described: formats and features are added here as they
 * ship, never as "coming soon". Notations the admin has switched off in the designer are left out of the copy.
 */
import { NOTATION_LABELS, type StudioNotation } from './model'
import { TEMPLATES } from './templates'

export type LandingNotations = Record<StudioNotation, boolean> & { archimate4?: boolean }

export function landingContent(on: LandingNotations) {
  const names = (['aws', 'azure', 'c4', 'archimate'] as StudioNotation[]).filter((n) => on[n])
  const list = names.map((n) => (n === 'aws' ? 'AWS' : n === 'azure' ? 'Azure' : n === 'c4' ? 'C4' : 'ArchiMate'))
  const listText = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] ?? 'C4'
  const amVersions = on.archimate4 === false ? '3.2' : '3.2 and 4'
  const templates = TEMPLATES.filter((t) => on[t.notation])
  // The generator's full name mentions ArchiMate; when that's switched off in the designer, use the short name.
  const generator = on.archimate ? 'C4 & ArchiMate Diagram Generator' : 'Diagram Generator'

  const title = `Diagram Studio: free ${listText} diagrams`.length <= 60 ? `Diagram Studio: free ${listText} diagrams` : 'Diagram Studio: free architecture diagram tool'
  const description = `Free ${listText} diagrams in your browser, from ${templates.length} templates. No sign-up, nothing to install, and your diagrams never leave your device.`
  const inShort = `Diagram Studio is a free architecture diagram editor that runs in your browser. Draw with ${listText}, start from ${templates.length} ready-made templates, and keep one model behind many views. Nothing is uploaded: projects are saved in your browser and you can download them as a file.`

  const all: { key: StudioNotation; name: string; text: string }[] = [
    { key: 'aws' as const, name: 'AWS', text: 'The official AWS Architecture Icons, service and resource icons, with Region, Availability Zone, VPC and subnet frames in AWS’s group colours. Every icon keeps its product name.' },
    { key: 'azure' as const, name: 'Azure', text: 'The official Azure icons, with management group, subscription, resource group, virtual network and subnet frames. Every icon keeps its product name.' },
    { key: 'c4' as const, name: NOTATION_LABELS.c4, text: 'Person, software system, container, component, database, boundary and deployment node, in the colours C4 diagrams usually use.' },
    { key: 'archimate' as const, name: `ArchiMate ${amVersions}`, text: `ArchiMate ${amVersions} elements by layer, drawn as our own shapes. When you connect two elements, only the relationships ArchiMate allows between them are offered.` },
  ]
  const notations = all.filter((n) => on[n.key])

  const features: { title: string; points: string[] }[] = [
    { title: 'Draw', points: ['Drag shapes from the palette, or click one and then click where it goes', 'Move with grid snapping; frames carry what’s inside them', 'Resize from the corner, connect by dragging from one shape to another', 'Everything works from the keyboard too, including connecting'] },
    { title: 'Model', points: ['One model behind many views: an element can appear in several views', 'A model browser, and properties and documentation for every element', '“Remove from view” keeps the element; “Delete from model” removes it everywhere', `Mix notations freely on one canvas, such as ${list.slice(0, 2).join(' and ') || 'AWS and Azure'} side by side`] },
    ...(on.archimate ? [{ title: 'Check', points: [`ArchiMate relationships are checked as you connect, for ArchiMate ${amVersions}`, ...(on.archimate4 === false ? [] : ['ArchiMate 4 checks are labelled as guidance, built from public summaries of the specification'])] }] : []),
    { title: 'Export', points: ['A Word architecture report with every view, the element catalogue and the relationships', 'A PowerPoint deck with one slide per view', 'PNG and SVG of a view or just a selection, with a transparent background if you want one', 'PDF with one view per page, A4 or A3', 'All built in your browser, in the same house style as the rest of Techies Help'] },
    { title: 'Save', points: ['Projects are saved in your browser as you work', 'Automatic hourly snapshots and version history you can restore', 'Undo and redo for every change', 'Download a project file to keep, share or open on another computer'] },
  ]

  const formats = {
    import: [
      { name: 'Techies Help project file', ext: '.thdiagram.json' },
      { name: `Landscape from the ${generator}`, ext: '“Open in Diagram Studio”' },
    ],
    export: [
      { name: 'Word architecture report: every view, the element catalogue and relationships', ext: '.docx' },
      { name: 'PowerPoint deck: one slide per view', ext: '.pptx' },
      { name: 'PNG image of a view or a selection, at 1×, 2× or 4×', ext: '.png' },
      { name: 'SVG image of a view or a selection', ext: '.svg' },
      { name: 'PDF, one view per page, A4 or A3', ext: '.pdf' },
      { name: 'Techies Help project file', ext: '.thdiagram.json' },
    ],
  }

  const faqs = [
    { question: 'Is Diagram Studio free?', answer: 'Yes. There’s no sign-up, no trial and no limit on projects. It runs entirely in your browser.' },
    { question: 'Where are my diagrams stored?', answer: 'In your own browser, on your device. Nothing is uploaded to our server. Clearing your browser’s site data removes them, so download a project file for anything you want to keep.' },
    ...(on.aws || on.azure
      ? [{ question: `Can I use the ${[on.aws && 'AWS', on.azure && 'Azure'].filter(Boolean).join(' and ')} icons in my own diagrams?`, answer: 'Yes. Both vendors publish their icons for architecture diagrams. Studio shows them unchanged, with the product name under each one, as their terms ask.' }]
      : []),
    ...(on.archimate ? [{ question: 'Which ArchiMate versions does it support?', answer: on.archimate4 === false ? 'ArchiMate 3.2, with only valid relationships offered when you connect two elements.' : 'ArchiMate 3.2 and 4. Version 4 relationship checks are guidance, built from public summaries of the specification, until the licensed relationship tables are available.' }] : []),
    { question: 'How is it different from the Diagram Generator?', answer: `The ${generator} turns a description (text, Excel, CSV or JSON) into an auto-laid-out diagram. Diagram Studio is where you draw and refine by hand. Use “Open in Diagram Studio” in the generator to carry a generated diagram across.` },
    { question: 'Does it work on a phone?', answer: 'You can open, view and rename on a phone, but drawing works best on a tablet or computer.' },
  ]

  return { title, description, inShort, notations, features, formats, faqs, templates, listText }
}

export function landingMarkdown(c: ReturnType<typeof landingContent>, url: string, studioUrl: string): string {
  return [
    `# ${c.title}`,
    '',
    `> ${c.inShort}`,
    '',
    `Open Diagram Studio: ${studioUrl}`,
    '',
    '## Notations',
    ...c.notations.map((n) => `- **${n.name}:** ${n.text}`),
    '',
    ...c.features.flatMap((f) => [`## ${f.title}`, ...f.points.map((p) => `- ${p}`), '']),
    '## Templates',
    ...c.templates.map((t) => `- ${NOTATION_LABELS[t.notation]}: ${t.name}. ${t.description}`),
    '',
    '## Import and export',
    ...c.formats.import.map((f) => `- Import: ${f.name} (${f.ext})`),
    ...c.formats.export.map((f) => `- Export: ${f.name} (${f.ext})`),
    '',
    '## Privacy',
    'Your diagrams never leave your browser. Projects are saved on your device; nothing is uploaded.',
    '',
    '## Questions',
    ...c.faqs.flatMap((f) => [`### ${f.question}`, f.answer, '']),
    `Source: ${url}`,
    '',
  ].join('\n')
}
