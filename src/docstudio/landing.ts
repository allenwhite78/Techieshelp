/**
 * Words for Document Studio's landing pages (handoff §14): the studio (/document-studio) and one page per release 1
 * module (/apps/redact-documents, /apps/remove-document-metadata). Only what's built is described. Honest limits on
 * every page; never a claim of legal compliance. The pages stay noindex until the studio is live.
 */

export const DOCS_APP_PATH = '/studio/documents'

export type LandingSource = { label: string; url: string }
export type DocsLanding = {
  id: 'studio' | 'redact' | 'clean'
  path: string
  /** For links from the MCP and tool pages: the slug under /apps/, when the page is there. */
  slug?: string
  kicker: string
  title: string
  h1: string
  description: string
  lede: string
  inShort: string
  shots: { id: string; alt: string; caption: string }[]
  features: { title: string; points: string[] }[]
  steps?: { title: string; text: string }[]
  limits: string[]
  faqs: { question: string; answer: string }[]
  sources?: LandingSource[]
  related: { label: string; href: string }[]
}

const PRIVACY = 'Your files are opened and changed in your browser. Nothing from them is sent to our server or to analytics, and there’s no AI and nothing to download: Redact and Clean work with rules, check digits and your own lists. Projects keep your settings; the files themselves are kept only if you turn on “Store data in this browser”.'

export const DOCS_LANDINGS: DocsLanding[] = [
  {
    id: 'studio',
    path: '/document-studio',
    kicker: 'Document Studio',
    title: 'Document Studio: redact and clean documents in your browser',
    h1: 'Document Studio: redact, clean and prepare documents in your browser',
    description: 'Redact PDFs, Word and Excel files, images and logs, and remove hidden data before sharing. Free, nothing uploaded, no AI. Every output is checked.',
    lede: 'Hide names, numbers and secrets for good, and strip out the comments, tracked changes and properties people forget are there. Your files never leave this device.',
    inShort: 'Document Studio is a free set of tools for preparing documents to share. Redact finds personal data, identifiers and secrets with rules and your own lists, lets you review every match, removes it for good and then checks the new file. Clean before sharing removes hidden information such as authors, comments, tracked changes, speaker notes and photo locations. Everything runs in your browser: nothing is uploaded, and there’s no AI.',
    shots: [
      { id: 'review', alt: 'Document Studio’s Redact review screen: a PDF page with highlighted matches, the rules on the left and a list of matches grouped by type on the right.', caption: 'Review every match before anything changes.' },
      { id: 'verified', alt: 'A “Verified” result after redacting: items removed, none found in the output, and the document properties that were removed.', caption: 'Every output is read back and checked.' },
      { id: 'clean', alt: 'Clean before sharing listing what a Word file carries: properties, comments, tracked changes, hidden text and revision IDs, each with a tick box.', caption: 'See what a file carries besides what you can see.' },
    ],
    features: [
      { title: 'Redact', points: ['PDF, Word, Excel, CSV, images and screenshots, text, logs, emails, JSON and Markdown', 'Rules for contact details, UK identifiers with check digits, card and bank numbers, dates of birth, IP and MAC addresses and secrets', 'Your own lists of names and terms, with other name orders, possessives and plurals', 'Boxes you draw on pages and pictures', 'Removal for good, then a check of the new file that blocks the download if anything is left'] },
      { title: 'Clean before sharing', points: ['Document properties, comments, tracked changes and hidden text in Word', 'Comments, notes, hidden sheets and hidden rows in Excel', 'Speaker notes and comments in PowerPoint', 'Attachments, form data and JavaScript in PDFs', 'Camera details and location in photos, without changing the picture'] },
      { title: 'For teams and bundles', points: ['Policies: a named set of rules, lists, labels and output style, shared as a file', 'Several files at once, with one zip and one log', 'A log of every redaction (CSV or PDF) without the values', 'FOI and DSAR labels such as s.40 drawn in the box'] },
    ],
    limits: [
      'Text inside pictures and scanned pages isn’t found automatically (there’s no OCR): draw boxes over it.',
      'Rules can miss unusual formats and can match things that aren’t personal, so always review.',
      'Old .doc, .xls and .ppt files aren’t supported: save them as .docx, .xlsx or PDF first.',
      'Very large files depend on your device’s memory. In our tests a 100-page PDF took about 10 seconds to redact and check.',
      'Document Studio makes the mechanics reliable and shows what it did; deciding what to redact, and whether that meets your legal duties, is up to you.',
    ],
    faqs: [
      { question: 'Is Document Studio free?', answer: 'Yes. There’s no sign-up and no limit on files or projects.' },
      { question: 'Are my documents uploaded?', answer: 'No. Files are opened and changed in your browser. Nothing from them is sent to our server or to analytics; we only count actions, such as “a file was redacted”, and its type.' },
      { question: 'Does it use AI?', answer: 'No. Matches come from rules (patterns, check digits and nearby words), your own lists and searches, and boxes you draw. Nothing is downloaded and no model runs.' },
      { question: 'How do I know the text is really gone?', answer: 'PDFs are rebuilt from pictures of their pages, so the original text and its hidden layers don’t come across; only the text you didn’t redact is put back so the file stays searchable. Every output is then read back and searched for everything you redacted, and the download is blocked if anything is found.' },
      { question: 'Is a redacted file legally compliant?', answer: 'Document Studio doesn’t make that judgement. It removes what you choose, reliably, and gives you a log; whether that’s the right redaction for a DSAR, FOI request or court bundle is for you or your adviser to decide.' },
    ],
    related: [
      { label: 'Redact documents', href: '/apps/redact-documents' },
      { label: 'Remove document metadata', href: '/apps/remove-document-metadata' },
      { label: 'AI paste redactor', href: '/apps/ai-paste-redactor' },
      { label: 'Log sanitiser', href: '/apps/log-sanitizer' },
      { label: 'Secrets scanner', href: '/apps/secrets-scanner' },
    ],
  },
  {
    id: 'redact',
    path: '/apps/redact-documents',
    slug: 'redact-documents',
    kicker: 'Redact documents',
    title: 'Redact PDF, Word and Excel files in your browser',
    h1: 'Redact PDF, Word and Excel files in your browser',
    description: 'Find and remove names, NI and NHS numbers, card numbers, emails and secrets in PDFs, Word, Excel, images and logs. Free, nothing uploaded, every output checked.',
    lede: 'Find what needs hiding, review every match, remove it for good, then let the studio check the new file. Nothing is uploaded.',
    inShort: 'Redact documents is Document Studio’s redaction module. It finds personal data and secrets with rules (including NHS number, IBAN and card check digits) and your own lists, shows every match for you to keep or redact, and removes the text for good: PDFs are rebuilt, Word and Excel files are edited in place and their hidden parts removed. The new file is then searched for everything you redacted before you can download it.',
    shots: [
      { id: 'review', alt: 'The Redact review screen with a PDF page, highlighted matches and a grouped list of matches with tick boxes.', caption: 'Highlights on the page and a list grouped by type.' },
      { id: 'verified', alt: 'A verified result: items removed, none found in the output, with downloads for the file and its log.', caption: 'Checked before you can download it.' },
    ],
    features: [
      { title: 'Finding', points: ['Email addresses, UK and international phone numbers, UK postcodes', 'National Insurance, NHS (check digit), driving licence, VAT and passport numbers', 'Card numbers (Luhn), IBANs (check digits), SWIFT/BIC, sort codes and account numbers', 'Dates of birth, next to “DOB” or “born”', 'IP and MAC addresses, URLs with passwords, and the secrets scanner’s patterns for keys and tokens', 'Your lists: “Jo Bloggs” also finds “Bloggs, Jo”, “J. Bloggs” and “Jo Bloggs’s”; and a list of values never to redact'] },
      { title: 'Reviewing', points: ['Highlights on the page and a list grouped by type, each with why it matched and where', 'Keep or redact one match, every match of a value, or a whole type, with keyboard shortcuts', 'Boxes you draw, move and resize on pages and pictures', 'Labels in the box: none, “Redacted”, or codes such as s.40', 'For text, Word and Excel: █████, [REDACTED], or the same placeholder for the same value ([PERSON-1])'] },
      { title: 'Removing and checking', points: ['PDF: each page rebuilt as a picture with the boxes burnt in, the text you kept put back as a searchable layer, and nothing else carried over', 'Word: tracked changes accepted and hidden text removed first; redaction across formatting; comments, properties and revision IDs removed', 'Excel: cells, sheet names, comments, headers and footers; formulas that would carry a redacted value replaced by their values', 'Images: a new PNG with solid boxes and no camera details or location', 'The new file is read back and searched for every redacted value; anything found blocks the download'] },
    ],
    steps: [
      { title: 'Add your file', text: 'Drop a PDF, Word, Excel, image, text, log or email file into Document Studio, or paste a screenshot.' },
      { title: 'Choose what to look for', text: 'Pick rules or a ready-made policy (DSAR, FOI or logs for a vendor), and add names to your “Always redact” list.' },
      { title: 'Review', text: 'Go through the matches on the page and in the list. Untick anything that should stay, and draw boxes over pictures and scanned pages.' },
      { title: 'Apply and check', text: 'The studio removes what you ticked, makes a new file and searches it for every redacted value. Download it with its log.' },
    ],
    limits: [
      'Text inside pictures and scanned pages isn’t read (there’s no OCR): draw boxes over it.',
      'Rules can miss unusual formats and can over-match: always review before applying.',
      'Redacted PDFs are made of page pictures, so they’re larger than the original and vector drawings become pictures at the quality you choose (200 dpi by default).',
      'Pictures inside Word files can’t be read; you can choose to remove them.',
      'Old .doc and .xls files aren’t supported: save them as .docx or .xlsx first.',
    ],
    faqs: [
      { question: 'Why not just draw black boxes in my PDF editor?', answer: 'A box drawn on top of text leaves the text underneath, where anyone can copy it out. Redact rebuilds each page from a picture with the box burnt in, so the text under it is gone, and then checks the new file.' },
      { question: 'Can people still search the redacted PDF?', answer: 'Yes, for what you didn’t redact. The text that stays is put back as an invisible layer in the same places, so the file is searchable and selectable everywhere except the redactions.' },
      { question: 'What happens to tracked changes and comments in Word?', answer: 'Tracked changes are accepted before you review, so deleted text never reaches the output. Comments are removed by default, or redacted like the rest if you keep them. Document properties, revision IDs and the template path are removed too.' },
      { question: 'Can I redact several files with the same settings?', answer: 'Yes. Save your rules and lists as a policy, share it with your team as a file, and redact several files at once: each output is still checked, and you get one zip with a combined log.' },
      { question: 'Is the log safe to share?', answer: 'The log lists each redaction’s type, rule, location and label, but not the values. A key file with the values is available if you need it, behind a warning: it’s as sensitive as the original.' },
    ],
    sources: [
      { label: 'NHS Data Dictionary: NHS Number (Modulus 11 check digit)', url: 'https://archive.datadictionary.nhs.uk/DD%20Release%20May%202024/attributes/nhs_number.html' },
      { label: 'HMRC National Insurance Manual NIM39110: what a NINO looks like', url: 'https://www.gov.uk/hmrc-internal-manuals/national-insurance-manual/nim39110' },
      { label: 'Swift: IBAN (ISO 13616) and the IBAN Registry', url: 'https://www.swift.com/standards/data-standards/iban' },
      { label: 'ISO/IEC 7812-1: card numbering (Luhn check digit)', url: 'https://www.iso.org/standard/70484.html' },
    ],
    related: [
      { label: 'Document Studio', href: '/document-studio' },
      { label: 'Remove document metadata', href: '/apps/remove-document-metadata' },
      { label: 'AI paste redactor', href: '/apps/ai-paste-redactor' },
      { label: 'Log sanitiser', href: '/apps/log-sanitizer' },
    ],
  },
  {
    id: 'clean',
    path: '/apps/remove-document-metadata',
    slug: 'remove-document-metadata',
    kicker: 'Remove document metadata',
    title: 'Remove hidden data from Word, Excel, PowerPoint, PDF and photos',
    h1: 'Remove hidden data from Word, Excel, PowerPoint, PDF and photos',
    description: 'See and remove authors, comments, tracked changes, speaker notes, hidden sheets, PDF attachments and photo location before you share. Free, in your browser.',
    lede: 'See what a file carries besides what’s on the page, tick what to remove, and download a clean copy with a short report.',
    inShort: 'Remove document metadata is Document Studio’s Clean before sharing module. Drop in a Word, Excel, PowerPoint, PDF or photo and it lists what’s hidden in it: author and company, comments, tracked changes, hidden text, speaker notes, hidden sheets, attachments, JavaScript, camera details and location. Tick what to remove; the cleaned file is inspected again before you can download it. It runs in your browser and nothing is uploaded.',
    shots: [
      { id: 'clean', alt: 'Clean before sharing listing what a Word file carries, each item with a tick box and a short explanation.', caption: 'Everything it found, explained.' },
      { id: 'clean-done', alt: 'The result after cleaning: what was removed and checked, with downloads for the clean file and its report.', caption: 'Checked again before download.' },
    ],
    features: [
      { title: 'Word', points: ['Author, last modified by, company, manager and custom properties', 'Comments, tracked changes (accepted) and hidden text', 'Revision IDs, the template path, document variables, custom XML and embedded files'] },
      { title: 'Excel and PowerPoint', points: ['Properties, comments and notes', 'Hidden sheets (deleted only if you choose) and hidden rows and columns (shown, if you choose)', 'Speaker notes and comments in PowerPoint; hidden slides listed'] },
      { title: 'PDF and photos', points: ['PDF properties and XMP, comments, form fields, attachments and JavaScript, without changing the pages', 'Photo location (GPS), camera details, XMP and comments in JPEG, PNG and WebP, without re-compressing the picture'] },
    ],
    steps: [
      { title: 'Add your file', text: 'Drop a Word, Excel, PowerPoint, PDF or image file into Document Studio and choose Clean before sharing.' },
      { title: 'See what’s hidden', text: 'Clean lists what the file carries, with a line on each. Things it can’t remove are listed with what to do instead.' },
      { title: 'Tick and clean', text: 'Untick anything you want to keep, then clean. The new file is inspected again, and the download is blocked if anything you ticked is still there.' },
    ],
    limits: [
      'Clean removes hidden information, not what’s visible on the page: use Redact for that.',
      'Pictures inside documents, pivot table caches, links to other workbooks and hidden PDF layers are listed but not removed; the page says what to do instead.',
      'A photo turned by its camera settings is redrawn the right way up as a new JPEG, which changes the picture data slightly.',
      'Old .doc, .xls and .ppt files aren’t supported.',
    ],
    faqs: [
      { question: 'What metadata does a Word document keep?', answer: 'Usually the author and the person who last saved it, the company, sometimes a manager, a template path that can include a user or server name, revision IDs from each editing session, and any comments, tracked changes and hidden text. Clean lists each one it finds.' },
      { question: 'Does removing photo location change the photo?', answer: 'No, for most photos: the location, camera details and other metadata are removed without re-compressing the picture. The exception is a photo turned by its camera settings, which is redrawn the right way up and says so.' },
      { question: 'Will the file still open normally?', answer: 'Yes. Only the parts you tick are removed, and the rest of the file is left as it was. The cleaned file is checked again before you download it.' },
    ],
    related: [
      { label: 'Document Studio', href: '/document-studio' },
      { label: 'Redact documents', href: '/apps/redact-documents' },
    ],
  },
]

export const docsLanding = (id: DocsLanding['id']) => DOCS_LANDINGS.find((l) => l.id === id)!

export const DOCS_PRIVACY = PRIVACY

/** A landing page as Markdown, for its `.md` twin and AI assistants (SEO/AI standard §5.5). */
export function docsLandingMarkdown(l: DocsLanding, url: string, appUrl: string): string {
  return [
    `# ${l.h1}`,
    '',
    `> ${l.inShort}`,
    '',
    `Open Document Studio: ${appUrl}`,
    '',
    ...l.features.flatMap((f) => [`## ${f.title}`, ...f.points.map((p) => `- ${p}`), '']),
    ...(l.steps ? ['## How to use it', ...l.steps.map((s, i) => `${i + 1}. **${s.title}.** ${s.text}`), ''] : []),
    '## Privacy',
    PRIVACY,
    '',
    '## Limits',
    ...l.limits.map((x) => `- ${x}`),
    '',
    '## Questions',
    ...l.faqs.flatMap((f) => [`### ${f.question}`, f.answer, '']),
    ...(l.sources ? ['## Sources', ...l.sources.map((s) => `- [${s.label}](${s.url})`), ''] : []),
    `Source: ${url}`,
  ].join('\n')
}
