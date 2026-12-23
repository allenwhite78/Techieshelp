/**
 * Words for Document Studio's landing pages (handoff §14): the studio (/document-studio) and one page per module
 * (/apps/redact-documents, /apps/remove-document-metadata, /apps/pdf-workbench, /apps/document-bundle-builder,
 * /apps/compare-documents, /apps/fill-and-sign-pdf, /apps/screenshot-annotator, /apps/spreadsheet-cleaner,
 * /apps/mail-merge). Only what's built is described. Honest limits on
 * every page; never a claim of legal compliance. The pages stay noindex until the studio is live.
 */

export const DOCS_APP_PATH = '/studio/documents'

export type LandingSource = { label: string; url: string }
export type DocsLanding = {
  id: 'studio' | 'redact' | 'clean' | 'workbench' | 'bundle' | 'compare' | 'sign' | 'images' | 'sheet' | 'merge'
  path: string
  /** For links from the MCP and tool pages: the slug under /apps/, when the page is there. */
  slug?: string
  /** When the page was added, if later than the first ones. */
  added?: string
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
    inShort: 'Document Studio is a free set of tools for preparing documents to share. Redact finds personal data, identifiers and secrets with rules and your own lists, lets you review every match, removes it for good and then checks the new file. Clean before sharing removes hidden information such as authors, comments, tracked changes, speaker notes and photo locations. The PDF workbench and Bundle builder merge, split, number and bundle PDFs, and Compare versions shows what changed between two drafts and exports a redline with tracked changes. You can also fill in and sign PDF forms, annotate screenshots and turn them into step-by-step guides, tidy, match and summarise spreadsheets, and mail merge letters, labels and email drafts. Everything runs in your browser: nothing is uploaded, and there’s no AI.',
    shots: [
      { id: 'review', alt: 'Document Studio’s Redact review screen: a PDF page with highlighted matches, the rules on the left and a list of matches grouped by type on the right.', caption: 'Review every match before anything changes.' },
      { id: 'verified', alt: 'A “Verified” result after redacting: items removed, none found in the output, and the document properties that were removed.', caption: 'Every output is read back and checked.' },
      { id: 'clean', alt: 'Clean before sharing listing what a Word file carries: properties, comments, tracked changes, hidden text and revision IDs, each with a tick box.', caption: 'See what a file carries besides what you can see.' },
    ],
    features: [
      { title: 'Redact', points: ['PDF, Word, Excel, CSV, images and screenshots, text, logs, emails, JSON and Markdown', 'Rules for contact details, UK identifiers with check digits, card and bank numbers, dates of birth, IP and MAC addresses and secrets', 'Your own lists of names and terms, with other name orders, possessives and plurals', 'Boxes you draw on pages and pictures', 'Removal for good, then a check of the new file that blocks the download if anything is left'] },
      { title: 'Clean before sharing', points: ['Document properties, comments, tracked changes and hidden text in Word', 'Comments, notes, hidden sheets and hidden rows in Excel', 'Speaker notes and comments in PowerPoint', 'Attachments, form data and JavaScript in PDFs', 'Camera details and location in photos, without changing the picture'] },
      { title: 'For teams and bundles', points: ['Policies: a named set of rules, lists, labels and output style, shared as a file', 'Several files at once, with one zip and one log', 'A log of every redaction (CSV or PDF) without the values', 'FOI and DSAR labels such as s.40 drawn in the box'] },
      { title: 'PDF workbench', points: ['Reorder, turn, delete, duplicate and extract pages', 'Merge PDFs and pictures, with a bookmark per file; split by ranges, every N pages, bookmarks or size', 'Page numbers, headers, footers and watermarks', 'Lossless or re-rendered compression, pages to pictures and pictures to PDF'] },
      { title: 'Bundle builder and workflows', points: ['Sections of documents become one PDF with a cover, an index, page or Bates numbers and bookmarks', 'An evidence manifest with each file’s SHA-256 hash', 'Workflows that carry a file from one module to the next: a DSAR or FOI pack, logs for a vendor, a board pack, a contract review, or your own'] },
      { title: 'Compare versions', points: ['Two Word files, two PDFs, a Word file against a PDF, or text, compared word by word', 'Moved paragraphs, and changed numbers and dates, picked out', 'Side by side, or one redline; export Word with real tracked changes, a marked-up PDF or a report'] },
      { title: 'Fill, annotate and sign', points: ['Fill in PDF forms, and flatten them so the answers can’t be edited as fields', 'Text, highlights, arrows, boxes and stamps', 'A picture of your signature, drawn, typed or from a photo (not a certified electronic signature)'] },
      { title: 'Images and screenshots', points: ['Step numbers, arrows, callouts and solid redaction boxes on screenshots', 'Many pictures resized, converted and shrunk at once', 'Screenshots with captions turned into a Word or PDF guide'] },
      { title: 'Spreadsheet workbench', points: ['Tidy a CSV or Excel sheet, and give dates, phone numbers, postcodes and names one format', 'Duplicates and near duplicates, two lists matched, two versions compared', 'Steps saved as a recipe to run on next month’s file'] },
      { title: 'Mail merge', points: ['Letters from your own Word template or a ready-made layout, one per row of a spreadsheet', 'Certificates, A4 address labels and email drafts', 'Checks for missing columns and empty values first; it never sends anything'] },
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
      { label: 'PDF workbench', href: '/apps/pdf-workbench' },
      { label: 'Bundle builder', href: '/apps/document-bundle-builder' },
      { label: 'Compare documents', href: '/apps/compare-documents' },
      { label: 'Fill and sign PDF', href: '/apps/fill-and-sign-pdf' },
      { label: 'Screenshot annotator', href: '/apps/screenshot-annotator' },
      { label: 'Spreadsheet cleaner', href: '/apps/spreadsheet-cleaner' },
      { label: 'Mail merge', href: '/apps/mail-merge' },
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
  {
    id: 'workbench',
    path: '/apps/pdf-workbench',
    slug: 'pdf-workbench',
    kicker: 'PDF workbench',
    title: 'Merge, split, reorder and number PDFs in your browser',
    h1: 'Merge, split, reorder and number PDFs in your browser',
    description: 'Merge and split PDFs, reorder and turn pages, add page numbers and watermarks, compress, and convert to and from pictures. Free, nothing uploaded.',
    lede: 'The everyday PDF jobs, done on your own device: nothing is uploaded, and the original is never changed.',
    inShort: 'The PDF workbench is Document Studio’s module for everyday PDF jobs. It reorders, turns, deletes and extracts pages; merges PDFs and pictures with a bookmark per file; splits by page ranges, every N pages, bookmarks or file size; adds page numbers, headers, footers and watermarks; compresses losslessly or by redrawing pages; and converts pages to pictures and pictures to PDF. It runs in your browser and nothing is uploaded.',
    shots: [
      { id: 'workbench', alt: 'The PDF workbench’s Organise pages tab: a grid of page thumbnails with tick boxes, arrows and buttons to turn, duplicate, delete or extract pages.', caption: 'Pages as thumbnails: select, turn, move or extract.' },
      { id: 'workbench-compress', alt: 'The Compress tab with two options side by side: lossless, and re-rendering pages at a chosen resolution and quality.', caption: 'Two honest ways to make a file smaller.' },
    ],
    features: [
      { title: 'Pages', points: ['Reorder by dragging or with arrow buttons, turn, duplicate and delete pages', 'Insert blank pages; extract selected pages to a new PDF', 'Edit or clear the title, author, subject and keywords'] },
      { title: 'Merge and split', points: ['Merge PDFs and pictures in the order you choose, with a bookmark per file', 'Split by page ranges (1-3, 5, 8-), every N pages, at each bookmark, or into files of about N MB', 'Download the parts one by one or as a zip'] },
      { title: 'Numbers, headers and watermarks', points: ['Up to three lines in six positions, with page number, page count, file name and date', 'Start at any number and leave a cover page out', 'A text or picture watermark with opacity, angle and a choice of pages'] },
      { title: 'Compress and convert', points: ['Lossless: unused objects removed, nothing on the page changes', 'Re-render: pages redrawn at 96–150 dpi with the text kept searchable, with a before-and-after view', 'Pages to PNG or JPEG (zipped); pictures to a PDF in A4, Letter or their own size'] },
    ],
    steps: [
      { title: 'Add your PDF', text: 'Drop a PDF (or pictures) into Document Studio and open the PDF workbench.' },
      { title: 'Choose a tool', text: 'Organise pages, merge, split, page numbers, watermark, compress, convert or properties.' },
      { title: 'Download or carry on', text: 'Each result is a new file. Download it, or add it to your files and take it to the next tool or module.' },
    ],
    limits: [
      'Password-protected PDFs can’t be opened, and the workbench doesn’t add or remove passwords.',
      'Page numbers and headers use Helvetica: characters outside Western European alphabets show as “?”.',
      'Re-rendering drops links, bookmarks, form fields and comments, and turns vector drawings into pictures. Use lossless compression when those matter.',
      'A watermark labels a document; it doesn’t protect it. Anyone with a PDF editor can remove it.',
      'Very large files depend on your device’s memory.',
    ],
    faqs: [
      { question: 'Is it safe to merge confidential PDFs here?', answer: 'Yes, in the sense that they never leave your device: the workbench runs in your browser and nothing from your files is sent to our server or to analytics.' },
      { question: 'Why didn’t compressing make my PDF smaller?', answer: 'A PDF that’s mostly text is often already compact. Lossless compression can only remove unused data; re-rendering helps scans and photos but can make text-only pages bigger. The workbench says so rather than giving you a bigger file.' },
      { question: 'Can I split a PDF at its bookmarks?', answer: 'Yes. Each top-level bookmark starts a new file, named after the bookmark; pages before the first bookmark get a file of their own.' },
      { question: 'Will the page numbers be the right way up on landscape pages?', answer: 'Yes. Numbers, headers and footers are placed on the page as you see it, including pages that are turned.' },
    ],
    related: [
      { label: 'Document Studio', href: '/document-studio' },
      { label: 'Bundle builder', href: '/apps/document-bundle-builder' },
      { label: 'Compare documents', href: '/apps/compare-documents' },
      { label: 'Redact documents', href: '/apps/redact-documents' },
      { label: 'Remove document metadata', href: '/apps/remove-document-metadata' },
    ],
  },
  {
    id: 'bundle',
    path: '/apps/document-bundle-builder',
    slug: 'document-bundle-builder',
    kicker: 'Bundle builder',
    title: 'Build a document bundle with an index and Bates numbers',
    h1: 'Build a document bundle with an index, page numbers or Bates numbers',
    description: 'Turn PDFs and pictures into one bundle with a cover, an index, page or Bates numbers, bookmarks and a SHA-256 evidence manifest. Free, in your browser.',
    lede: 'For DSAR and FOI responses, HR and legal bundles, board packs and incident evidence. Nothing is uploaded.',
    inShort: 'The Bundle builder is Document Studio’s module for putting documents together into one PDF. You put PDFs, pictures and Word files into titled sections; it adds a cover page, an index with each document’s page range, continuous page numbers or Bates-style numbers on every document page, bookmarks and an optional watermark. An evidence manifest lists every source file with its SHA-256 hash, as a page and a CSV. It runs in your browser and nothing is uploaded.',
    shots: [
      { id: 'bundle', alt: 'The Bundle builder: two titled sections of documents, each with a title for the index, and options for the cover, index and numbering.', caption: 'Documents in sections, each with its title in the index.' },
      { id: 'bundle-pages', alt: 'Pages of a finished bundle: a cover, an index with Bates number ranges, a numbered document page, a Word file as text, and the evidence manifest with SHA-256 hashes.', caption: 'Cover, index, numbered pages and the manifest.' },
    ],
    features: [
      { title: 'Putting it together', points: ['PDFs, pictures and Word files (as plain text) in titled sections', 'A title for each document in the index; reorder and move documents between sections', 'Files redacted in Document Studio are listed in an appendix with how many items were removed (never the values)'] },
      { title: 'What it adds', points: ['A cover page with title, reference, date and prepared by', 'An index with section and document titles and page ranges', 'Continuous page numbers, or Bates-style numbers such as DSAR-0001, on every document page', 'Bookmarks for each section and document, and an optional watermark'] },
      { title: 'Evidence manifest', points: ['Each source file’s name, size, page range and SHA-256 hash as it was added', 'As the bundle’s last page and as a CSV', 'Anyone with the original files can recompute the hashes to check they’re the same files'] },
    ],
    steps: [
      { title: 'Add your documents', text: 'Drop PDFs, pictures and Word files into Document Studio, or redact and clean them first.' },
      { title: 'Arrange them', text: 'Open the Bundle builder, add sections, and put each document where it belongs with the title you want in the index.' },
      { title: 'Choose the extras', text: 'Cover details, page numbers or Bates numbers, a watermark and the manifest page.' },
      { title: 'Build and check', text: 'Download the bundle and its manifest CSV, and check the bundle before you send it.' },
    ],
    limits: [
      'Word files go in as plain text pages: formatting, tables and pictures aren’t kept. For an exact copy, save the Word file as PDF first.',
      'Numbers go on the documents’ pages only, not on the cover, index, appendix or manifest.',
      'The cover, index and numbers use Helvetica: characters outside Western European alphabets show as “?”.',
      'A bundle is your responsibility: the builder makes the mechanics reliable, but it isn’t legal advice.',
    ],
    faqs: [
      { question: 'What are Bates numbers?', answer: 'A prefix and a running number stamped on every page, such as DSAR-0001, DSAR-0002, so each page of a bundle can be referred to exactly. The builder lets you choose the prefix, the first number and how many digits.' },
      { question: 'What is the SHA-256 hash for?', answer: 'It’s a fingerprint of each file as you added it. If the recipient has the same original file, they can work out its hash and compare: any change to the file, however small, gives a different hash.' },
      { question: 'Can I build a DSAR bundle from redacted files?', answer: 'Yes. Use the “DSAR or FOI pack” workflow: it redacts with the DSAR policy, removes hidden data, then opens the Bundle builder with the result. The appendix lists how many items were redacted in each document.' },
      { question: 'Does it change my original files?', answer: 'No. The bundle is a new PDF; the originals are left as they were, and the manifest records their hashes as added.' },
    ],
    sources: [
      { label: 'NIST FIPS 180-4: Secure Hash Standard (defines SHA-256)', url: 'https://csrc.nist.gov/pubs/fips/180-4/upd1/final' },
    ],
    related: [
      { label: 'Document Studio', href: '/document-studio' },
      { label: 'PDF workbench', href: '/apps/pdf-workbench' },
      { label: 'Redact documents', href: '/apps/redact-documents' },
      { label: 'Remove document metadata', href: '/apps/remove-document-metadata' },
    ],
  },
  {
    id: 'compare',
    path: '/apps/compare-documents',
    slug: 'compare-documents',
    kicker: 'Compare versions',
    title: 'Compare two documents: Word, PDF or text, in your browser',
    h1: 'Compare two versions of a document and export a redline',
    description: 'Compare two Word files, two PDFs or a Word file against a PDF. See moved paragraphs and changed numbers, then export tracked changes. Free, nothing uploaded.',
    lede: 'See exactly what changed between two drafts, including the numbers and dates people miss, and send back a Word file with real tracked changes. Your files never leave this device.',
    inShort: 'Compare versions is Document Studio’s module for checking what changed between two drafts. It compares two Word files, two PDFs, a Word file against a PDF, or text files, word by word, ignoring layout. It picks out moved paragraphs and changed numbers and dates, shows the two side by side or as one redline, and exports a Word file with real tracked changes, a marked-up PDF or an HTML report. It runs in your browser and nothing is uploaded.',
    shots: [
      { id: 'compare', alt: 'Compare versions showing two versions of a contract side by side, with a summary of insertions, deletions and changed numbers, and a list of changes with filters.', caption: 'Side by side, with every change listed.' },
      { id: 'compare-redline', alt: 'The redline view: deleted words struck through, inserted words underlined, changed numbers boxed, and buttons to export Word with tracked changes, a marked-up PDF or a report.', caption: 'One redline, ready to export.' },
    ],
    features: [
      { title: 'What it compares', points: ['Two Word files, two PDFs, a Word file against a PDF, or two text or Markdown files', 'Word by word, with layout, spacing and line breaks ignored', 'Typed list numbering (“1.”, “(a)”) and capital letters can be ignored too'] },
      { title: 'What it picks out', points: ['Insertions, deletions and replacements, with a summary count', 'Moved paragraphs, shown as moved rather than deleted and added again', 'Changed numbers and dates, boxed and listed on their own, since those are what people miss'] },
      { title: 'Views', points: ['Side by side with synchronised scrolling', 'One redline with deletions in place', 'A change list with filters and jump-to'] },
      { title: 'Exports', points: ['Word with real tracked changes: accept or reject each one in Word', 'A marked-up PDF with a summary and a colour key', 'A self-contained HTML report with every change listed', 'The marked-up PDF can go into your files for the next module'] },
    ],
    steps: [
      { title: 'Add both versions', text: 'Drop the original and the revised version into Document Studio: Word, PDF or text, in any mix.' },
      { title: 'Compare', text: 'Open Compare versions, check which is the original and which the revised version, and choose what to ignore.' },
      { title: 'Check the changes', text: 'Go through the list, starting with the numbers and dates, side by side or as a redline.' },
      { title: 'Export the redline', text: 'Download Word with tracked changes to send back, a marked-up PDF to circulate, or the HTML report.' },
    ],
    limits: [
      'Text only: formatting and pictures aren’t compared, table cells are compared as paragraphs, and the exports carry the text without the original formatting.',
      'In Word files only the body is compared, not headers, footers, footnotes or comments.',
      'Scanned PDFs have no text to compare (there’s no OCR).',
      'PDF paragraphs are rebuilt from lines, so a paragraph split differently in the two files can show as a small change.',
      'Tracked changes already in a Word file are treated as accepted before comparing.',
      'Very long documents (over 300,000 words each) need comparing in sections.',
      'A comparison helps you review; it isn’t legal advice, and checking the result is up to you.',
    ],
    faqs: [
      { question: 'Can I compare a Word file with a PDF?', answer: 'Yes. Both are turned into paragraphs of text and compared word by word, so layout differences don’t count. It’s useful when one side sends a PDF of their changes to your Word draft.' },
      { question: 'Are the tracked changes in the Word export real?', answer: 'Yes. Insertions and deletions are written as Word revisions (w:ins and w:del in the Office Open XML format), so Word shows them in Track Changes and lets you accept or reject each one. Accept them all and you get the revised text; reject them all and you get the original.' },
      { question: 'Why is a number change shown separately?', answer: 'A changed amount, percentage or date is easy to miss in a long redline and usually matters most. Compare boxes them in the redline and lists them under their own filter.' },
      { question: 'Are my documents uploaded?', answer: 'No. Both files are read and compared in your browser, and the exports are made there too. Nothing from them is sent to our server or to analytics.' },
    ],
    sources: [
      { label: 'Ecma International: ECMA-376, Office Open XML file formats', url: 'https://ecma-international.org/publications-and-standards/standards/ecma-376/' },
      { label: 'Microsoft Learn: InsertedRun (w:ins, inserted run content)', url: 'https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.insertedrun' },
    ],
    related: [
      { label: 'Document Studio', href: '/document-studio' },
      { label: 'Remove document metadata', href: '/apps/remove-document-metadata' },
      { label: 'Bundle builder', href: '/apps/document-bundle-builder' },
      { label: 'PDF workbench', href: '/apps/pdf-workbench' },
    ],
  },
  {
    id: 'sign',
    path: '/apps/fill-and-sign-pdf',
    slug: 'fill-and-sign-pdf',
    added: '2026-12-22',
    kicker: 'Fill and sign PDF',
    title: 'Fill in and sign a PDF in your browser, without uploading it',
    h1: 'Fill in, annotate and sign a PDF without uploading it',
    description: 'Fill in PDF forms, add text, highlights and stamps, and place a picture of your signature. Free, no sign-up, and the PDF never leaves your device.',
    lede: 'Type into a form, mark up a page or add your signature, then download a new PDF. The file and your signature stay on this device.',
    inShort: 'Fill and sign PDF is Document Studio’s module for completing a PDF. It fills in the form fields a PDF already has (text, tick boxes, radio buttons and lists), adds text, highlights, underlines, strike-throughs, boxes, arrows and stamps, and places a signature you draw, type or take from a photo. The result is a new PDF, flattened if you like so the answers can’t be edited as fields. The signature is a picture, not a certified electronic signature. It runs in your browser and nothing is uploaded.',
    shots: [
      { id: 'sign-fill', alt: 'Filling in a fictional equipment request form: the form’s fields listed on the left and the same answers shown on the PDF page.', caption: 'Fill in the list or type on the page: they’re the same answers.' },
      { id: 'sign-place', alt: 'The Sign tab with a signature and today’s date placed on the form’s signature line, and a note that this is a picture of a signature.', caption: 'Place your signature and the date where they belong.' },
    ],
    features: [
      { title: 'Fill in forms', points: ['Text boxes, tick boxes, radio buttons, dropdowns and lists', 'Answer in a list at the side or on the page itself', 'Required fields you’ve missed are listed before you export', 'Download your answers and load them again next time you get the same form'] },
      { title: 'Annotate', points: ['Text, highlight, underline and strike-through', 'Boxes and arrows in six colours', 'Stamps such as APPROVED or RECEIVED, or your own words, with today’s date if you want it', 'Move and resize marks with the mouse, touch or arrow keys'] },
      { title: 'Sign', points: ['Draw it, type it in one of three handwriting fonts, or use a photo of your signature with the paper background removed', 'Black or blue ink, with today’s date placed separately', 'Your signature is never uploaded, and it isn’t saved with the project'] },
      { title: 'The finished PDF', points: ['Flatten the form so the answers become part of the page, or leave it fillable', 'Marks and signatures become part of the page', 'Your original isn’t changed', 'Take the result to Clean before sharing, the PDF workbench or a bundle'] },
    ],
    steps: [
      { title: 'Add the PDF', text: 'Drop it into Document Studio and open Fill, annotate and sign.' },
      { title: 'Fill it in', text: 'If the PDF has form fields, answer them in the list or on the page. If it doesn’t, use Annotate and Text to type on top.' },
      { title: 'Sign and date it', text: 'On the Sign tab, draw, type or add a photo of your signature, then click the line to sign on. Add today’s date the same way.' },
      { title: 'Make the PDF', text: 'Choose whether to flatten the form, make the PDF, and check it before you send it.' },
    ],
    limits: [
      'The signature is a picture. It isn’t a certified electronic signature: it doesn’t prove who signed, or show whether the file has changed since.',
      'It can’t send a document to other people to sign, and it keeps no signing record.',
      'If the PDF already has a digital signature, any change makes that signature invalid. The studio warns you first.',
      'Forms made only in Adobe’s XFA format can’t be filled in: type on top instead. Totals worked out by a form’s own script aren’t calculated.',
      'Typed answers and text use Helvetica, so only Western European letters are supported.',
      'Password-protected PDFs can’t be opened.',
      'A box or highlight doesn’t remove what’s underneath. To hide something for good, use Redact.',
    ],
    faqs: [
      { question: 'Is this a legally binding signature?', answer: 'This page can’t tell you that. What counts depends on the document, the country and what the other side accepts. For England and Wales, the Law Commission’s 2019 report says electronic signatures can be used to execute documents, provided the person means to authenticate the document and any formalities, such as a witness, are met. What we place is a picture of a signature, with no proof of who placed it. If you need that proof, use a signing service or a digital certificate, and take legal advice for anything important.' },
      { question: 'Is my signature stored anywhere?', answer: 'No. It stays in the browser tab while you work. It isn’t uploaded and it isn’t saved with your project, so you make it again next time. It is, of course, in the PDF you download.' },
      { question: 'My PDF has no boxes to type in. Can I still fill it in?', answer: 'Yes. Choose Annotate, then Text, and click where the answer goes. The text becomes part of the page when you make the PDF.' },
      { question: 'What does flattening a form do?', answer: 'It draws your answers onto the page and removes the form fields, so nobody can change them by typing in the form. Someone with a PDF editor can still alter the page, so flattening isn’t protection against tampering.' },
      { question: 'Can I reuse my answers on the same form?', answer: 'Yes. Download your answers as a small file and load it next time, or keep them in the project if you’ve turned on “Store data in this browser”. The studio tells you if the answers came from a different form.' },
    ],
    sources: [
      { label: 'Law Commission: electronic execution of documents (England and Wales, 2019)', url: 'https://www.gov.uk/government/publications/electronic-execution-of-documents' },
    ],
    related: [
      { label: 'Document Studio', href: '/document-studio' },
      { label: 'PDF workbench', href: '/apps/pdf-workbench' },
      { label: 'Remove document metadata', href: '/apps/remove-document-metadata' },
      { label: 'Redact documents', href: '/apps/redact-documents' },
    ],
  },
  {
    id: 'images',
    path: '/apps/screenshot-annotator',
    slug: 'screenshot-annotator',
    added: '2026-12-22',
    kicker: 'Screenshot annotator',
    title: 'Annotate screenshots and make step-by-step guides',
    h1: 'Annotate screenshots and turn them into step-by-step guides',
    description: 'Add numbered steps, arrows, callouts and solid redaction boxes to screenshots, then make a Word or PDF how-to guide. Free, in your browser, nothing uploaded.',
    lede: 'Paste a screenshot, number the steps, hide what shouldn’t be seen, and build a how-to guide. Nothing is uploaded.',
    inShort: 'The Screenshot annotator is Document Studio’s module for pictures. It adds step numbers that keep themselves in order, arrows, boxes, highlights, callouts and solid redaction boxes to screenshots, and crops them. It resizes, converts and shrinks many pictures at once and removes their location and camera details. And it turns a set of screenshots into a step-by-step guide in Word or PDF, with a caption for each step. It runs in your browser and nothing is uploaded.',
    shots: [
      { id: 'images-annotate', alt: 'A fictional password reset screen being annotated with numbered steps, an arrow, a callout and a solid black redaction box, with the list of marks on the right.', caption: 'Number the steps, point things out and black out what’s private.' },
      { id: 'images-guide', alt: 'The Make a guide tab: a title, an introduction and three screenshots in order, each with its caption.', caption: 'One caption per screenshot, then Word or PDF.' },
      { id: 'images-tidy', alt: 'The Tidy many tab after shrinking three pictures, with a table of sizes before and after.', caption: 'Shrink a batch and see what you saved.' },
    ],
    features: [
      { title: 'Annotate', points: ['Step numbers that renumber themselves when you delete one', 'Arrows, boxes, highlights, text and callouts in six colours', 'Solid redaction boxes, never blur, and a crop you can adjust', 'Paste more screenshots as you go: each keeps its own marks', 'Save as PNG, JPEG or WebP'] },
      { title: 'Make a guide', points: ['A title, an introduction and a caption for each screenshot, in the order you choose', 'Word, ready to edit, or PDF, in A4 or US Letter', 'Each caption is also the picture’s description in the Word file, for people using a screen reader'] },
      { title: 'Tidy many pictures', points: ['Resize by longest side or percentage; pictures are never enlarged', 'Convert between PNG, JPEG and WebP, with a quality setting', 'Sizes before and after, and one zip to download', 'Location, camera and other hidden details always removed'] },
    ],
    steps: [
      { title: 'Paste or drop your screenshots', text: 'Press Ctrl+V (⌘V on a Mac) in Document Studio, or drop in PNG, JPEG or WebP files, then open Images and screenshots.' },
      { title: 'Mark them up', text: 'Click where each step number goes, drag arrows and boxes, and cover anything private with a redaction box.' },
      { title: 'Add captions', text: 'On Make a guide, put the screenshots in order and say what to do in each step.' },
      { title: 'Download', text: 'Save a single picture, or the whole guide as Word or PDF.' },
    ],
    limits: [
      'Nothing is found for you: there’s no OCR, so look over each picture and cover what’s private yourself.',
      'It doesn’t take screenshots: use your computer’s own shortcut, then paste.',
      'Marks aren’t saved with the project. Download the picture or guide before you close the tab.',
      'Your original picture still shows what’s under a redaction box, so share the new one.',
      'Guides hold one screenshot per step. For more, edit the Word file.',
      'The PDF guide uses Helvetica: characters outside Western European alphabets show as “?”. Word keeps them.',
    ],
    faqs: [
      { question: 'Why is there no blur tool?', answer: 'Because blurred or pixelated text can sometimes be worked out again. Security firm Bishop Fox showed this with a tool that recovers pixelated text by guessing letters and comparing the result, and recommends solid black bars. A redaction box here replaces those pixels in the new picture, so there’s nothing left to recover.' },
      { question: 'Can I make a how-to guide in Word from screenshots?', answer: 'Yes. Add the screenshots, write a caption for each, and choose Download as Word. You get a title, an introduction, and a heading, caption and picture for each step, using Word’s own heading styles so you can restyle it or add a contents list.' },
      { question: 'Are my screenshots uploaded?', answer: 'No. They’re opened, drawn on and saved in your browser. Nothing from them is sent to our server or to analytics.' },
      { question: 'Does it remove location data from photos?', answer: 'Yes. Every picture it makes leaves out location, camera and other hidden details. To remove those without changing the picture at all, use Clean before sharing.' },
    ],
    sources: [
      { label: 'Bishop Fox: never use pixelation for redacting text', url: 'https://bishopfox.com/blog/unredacter-tool-never-pixelation' },
    ],
    related: [
      { label: 'Document Studio', href: '/document-studio' },
      { label: 'Redact documents', href: '/apps/redact-documents' },
      { label: 'Remove document metadata', href: '/apps/remove-document-metadata' },
      { label: 'Fill and sign PDF', href: '/apps/fill-and-sign-pdf' },
    ],
  },
  {
    id: 'sheet',
    path: '/apps/spreadsheet-cleaner',
    slug: 'spreadsheet-cleaner',
    added: '2026-12-23',
    kicker: 'Spreadsheet cleaner',
    title: 'Clean up a CSV or Excel file in your browser',
    h1: 'Clean up, match and compare spreadsheets without uploading them',
    description: 'Tidy a CSV or Excel sheet: fix dates and UK phone numbers, find near duplicates, match two lists and redact columns. Free, no AI, nothing uploaded.',
    lede: 'Fix messy columns, find duplicates and match two lists, then save the steps and run them on next month’s file. Your data stays on this device.',
    inShort: 'The Spreadsheet cleaner is Document Studio’s workbench for CSV and Excel files. It trims, splits, joins and replaces; gives dates, UK phone numbers, postcodes, emails and names one format; and finds exact and near duplicates. It also matches two lists without VLOOKUP, compares two versions row by row, merges and splits files, summarises with a chart, and redacts columns. Every change is a step you can undo, save as a recipe and run again on another file. It runs in your browser, with no AI, and nothing is uploaded.',
    shots: [
      { id: 'sheet-standardise', alt: 'A fictional starters list in the Spreadsheet workbench. The Standardise tab shows how a column of mixed dates will be rewritten, next to the table.', caption: 'See what will change before you add a step.' },
      { id: 'sheet-match', alt: 'Two fictional lists matched on company name, with a Match column showing which rows matched exactly and which matched by likeness.', caption: 'Near matches say how alike they are, so you can check them.' },
      { id: 'sheet-redact', alt: 'A name column redacted in a fictional list, with a warning that a redacted name is still in the Notes column.', caption: 'After redacting, it looks for the same values elsewhere in the sheet.' },
    ],
    features: [
      { title: 'Tidy', points: ['Trim stray spaces, including invisible ones', 'Find and replace text or patterns, change capitals, split and join columns', 'Fill down, rename or remove columns, and remove empty rows and columns'] },
      { title: 'One format per column', points: ['Dates in mixed styles written one way. If a column could be day first or month first, it asks', 'UK phone numbers grouped by area code, with a dropped leading zero put back', 'UK postcodes, email addresses, and names such as O’Brien and McDonald', 'Anything that doesn’t fit is left alone and listed'] },
      { title: 'Duplicates and matching', points: ['Exact duplicates by any columns; near duplicates, such as typing slips, checked by you before anything goes', 'Match two lists on up to four columns, bring columns across, and see what’s missing on each side', 'Compare two versions: rows added, removed and changed, with old and new values'] },
      { title: 'Merge, split and summarise', points: ['Files with the same columns stacked into one, lined up by name', 'One file per value of a column, in a zip', 'Count, sum, average, smallest and largest by group or by month, with a bar chart on screen'] },
      { title: 'Redact columns', points: ['Whole columns, or only the emails, phone numbers, identifiers and secrets found in them', 'Then a check for the same values left in other columns, such as a name in a notes field'] },
      { title: 'Recipes', points: ['Every change is a step you can undo', 'Save the steps in your project or as a small file, and run them on next month’s export', 'A recipe holds column names and the text you typed, never your rows'] },
    ],
    steps: [
      { title: 'Add the file', text: 'Drop a CSV or Excel file into Document Studio and open the Spreadsheet workbench. For a workbook, choose the sheet.' },
      { title: 'Add steps', text: 'Choose a change and add it. The table updates and the step joins the recipe.' },
      { title: 'Check what was left', text: 'Values that didn’t fit are listed under their step, with the reason. Fix them with another step, or in the original.' },
      { title: 'Download', text: 'Save as Excel or CSV. Save the recipe too if you’ll get the same file again.' },
    ],
    limits: [
      'It works on one sheet at a time, and the new file has values only: no formulas, colours, charts or other sheets. Your original isn’t changed.',
      'Formulas are read as the result Excel last saved, and numbers come in without their currency or percentage format.',
      'It was tested with 50,000 rows. The most it opens is 200,000, and large files depend on your device’s memory.',
      'Phone numbers and postcodes are UK only, and it checks the format, not whether they exist.',
      'Near matching counts letters. It doesn’t know that Bill is William, or that two companies are the same group.',
      'The redaction rules don’t find names: redact the whole column, or use the Redact module with your own list.',
      'Old .xls files aren’t supported: save them as .xlsx or CSV first.',
    ],
    faqs: [
      { question: 'Is my spreadsheet uploaded?', answer: 'No. It’s opened and changed in your browser. Nothing in it, including column names, is sent to our server or to analytics.' },
      { question: 'How does it know whether 03/04/2026 is April or March?', answer: 'It looks for proof in the rest of the column: 13/04/2026 can only be day first. If nothing in the column settles it, it asks you rather than guessing. Dates that can’t be read in the order you choose are left as they were and listed.' },
      { question: 'How do I put back the zeros missing from phone numbers?', answer: 'Choose Standardise, then UK phone numbers. A ten-digit number such as 7700900123 gets its 0 back, and the step tells you how many were changed. Download as Excel to keep them: the numbers are saved as text.' },
      { question: 'Can I look up values from another file without VLOOKUP?', answer: 'Yes. Open the first list, choose Combine, then Match with another list. Pick the column the lists share and the columns to bring across. If a key appears more than once in the second list, the first row is used, and it tells you.' },
      { question: 'What does the apostrophe option in the CSV download do?', answer: 'A cell that starts with a sign such as =, +, - or @ can run as a formula when someone opens the CSV in a spreadsheet. If your data came from people you don’t know, tick the option to put an apostrophe in front of those cells. OWASP calls this problem CSV injection, and warns that no single fix is safe in every program.' },
    ],
    sources: [
      { label: 'Ofcom: telephone numbering, including the National Telephone Numbering Plan', url: 'https://www.ofcom.org.uk/phones-and-broadband/phone-numbers/numbering/' },
      { label: 'NHS Data Dictionary: postcode formats and the letters they never use', url: 'https://v2.datadictionary.nhs.uk/data_dictionary/data_field_notes/p/postcode_de.asp@shownav=0.html' },
      { label: 'Microsoft: how Excel works with two-digit year numbers', url: 'https://learn.microsoft.com/en-us/troubleshoot/office/excel/two-digit-year-numbers' },
      { label: 'OWASP: CSV injection', url: 'https://community.owasp.org/attacks/CSV_Injection' },
    ],
    related: [
      { label: 'Document Studio', href: '/document-studio' },
      { label: 'Redact documents', href: '/apps/redact-documents' },
      { label: 'Remove document metadata', href: '/apps/remove-document-metadata' },
      { label: 'Compare documents', href: '/apps/compare-documents' },
    ],
  },
  {
    id: 'merge',
    path: '/apps/mail-merge',
    slug: 'mail-merge',
    added: '2026-12-23',
    kicker: 'Mail merge',
    title: 'Mail merge letters, labels and emails in your browser',
    h1: 'Mail merge letters, labels and email drafts without uploading your list',
    description: 'Merge a CSV or Excel list into Word letters, PDFs, certificates, A4 address labels or email drafts. Free, nothing uploaded, and it never sends anything.',
    lede: 'Turn a spreadsheet into letters, certificates, address labels or email drafts. Check every row first. Your list stays on this device.',
    inShort: 'Mail merge is part of Document Studio. Give it a CSV or Excel file and your own Word template with placeholders such as {{First name}}, or start from a ready-made letter, certificate, label sheet or email. It matches the columns, warns about missing columns, empty values and repeated file names, and previews any row. You get one Word file or PDF per row in a zip, one document to print, a sheet of A4 labels, or email drafts to send yourself. It runs in your browser: nothing is uploaded or sent.',
    shots: [
      { id: 'merge-letter', alt: 'A fictional Word template merged with a staff list: the checks at the top, then a preview of one letter with the values from the spreadsheet marked.', caption: 'Problems are listed before anything is made, and you can look at any row.' },
      { id: 'merge-labels', alt: 'A preview of an A4 sheet of 21 address labels with fictional names and addresses, starting part-way down the sheet.', caption: 'Labels to scale, starting from the first unused one.' },
      { id: 'merge-email', alt: 'An email draft with a subject and message filled in for one fictional person, and a warning about an address that doesn’t look right.', caption: 'Email drafts for you to check and send.' },
    ],
    features: [
      { title: 'Your own Word template', points: ['Type {{First name}} wherever a value should go, in the text, tables, headers, footers or notes', 'Word’s own merge fields are read too', 'Fonts, tables, pictures and layout stay as they are', 'One Word file per row, or one document where each person’s page numbers, lists and notes start again'] },
      { title: 'Ready-made layouts', points: ['A letter and a certificate, as Word or PDF', 'Download either as a Word template and add your own logo'] },
      { title: 'Address labels', points: ['A4 sheets of 8, 10, 14, 18, 21, 24 or 65 labels, or your own measurements', 'Start part-way through a used sheet', 'Long addresses get smaller text; outlines and small adjustments help you line up the printer'] },
      { title: 'Email drafts', points: ['One .eml file per person, with their own subject and message', 'You open, check and send each one from your own mail app'] },
      { title: 'Checks before you start', points: ['Placeholders with no column, empty values, and dates or amounts that can’t be read', 'Email addresses that look wrong or come up twice, and labels with too much text', 'Repeated file names, which get a number'] },
      { title: 'Values written properly', points: ['Dates as 23 December 2026 or 23/12/2026, amounts as £1,234.50, or capitals', 'Your own words when a value is empty', 'Blank address lines closed up'] },
    ],
    steps: [
      { title: 'Add the files', text: 'Drop your spreadsheet into Document Studio, and your Word template if you have one, then open Mail merge.' },
      { title: 'Match the columns', text: 'Columns with the same name as a placeholder are matched for you. Choose the rest, and how dates and amounts are written.' },
      { title: 'Check', text: 'Read the list of problems and look through a few rows in the preview.' },
      { title: 'Download', text: 'Make the files and read a few of them before you print, post or email anything.' },
    ],
    limits: [
      'It never sends anything. Email drafts are files for you to open and send.',
      'Your own Word template makes Word files. For PDFs that look like it, make one document, open it in Word and save it as a PDF.',
      'PDFs use a built-in font that covers western European letters. If a name needs others, such as Ł, it tells you and you can choose Word instead.',
      'Word’s IF, NEXT, ADDRESSBLOCK and GREETINGLINE fields aren’t supported, and placeholders in a link’s address aren’t filled in.',
      'Up to 5,000 rows at a time. A zip of about 400 MB is the most it makes.',
      'Label measurements are for common A4 sheets. Check them against your pack and print a test on plain paper.',
      'It takes one sheet of a workbook, and dates need to be like 2026-12-23 to be written another way: the Spreadsheet workbench can change them.',
    ],
    faqs: [
      { question: 'Is my mailing list uploaded?', answer: 'No. The spreadsheet and the template are opened in your browser, and the letters are made there. Nothing in them, including column names, is sent to our server or to analytics.' },
      { question: 'Can I use my existing Word mail merge template?', answer: 'Usually. Merge fields such as «First_Name» are read as placeholders and matched to your columns. Formats set inside a field aren’t used, so choose them on the page. If the template has rules such as IF or NEXT, it tells you, because those stay as they are.' },
      { question: 'How do I print labels in the right place?', answer: 'Tick the outlines, print one sheet on plain paper at actual size (100%, not “fit to page”), and hold it against a label sheet. If it’s slightly out, use “Printing slightly off?” to move everything by a millimetre or two.' },
      { question: 'Does it send the emails?', answer: 'No. You get a draft file for each person. Outlook and Thunderbird open them ready to send. Some mail apps, and some versions of the new Outlook, show them as received messages instead, so try one first.' },
      { question: 'What happens to an empty second address line?', answer: 'It’s closed up, so there’s no gap in the address. You can turn that off, or write your own words when a value is empty.' },
    ],
    sources: [
      { label: 'Microsoft: Word’s MergeField field', url: 'https://support.microsoft.com/en-US/Word/field-codes-mergefield-field' },
      { label: 'Microsoft: opening .eml files in the new Outlook', url: 'https://support.microsoft.com/en-US/Outlook/mail/open-eml-msg-and-oft-files-in-new-outlook-and-outlook-on-the-web' },
      { label: 'Mozilla: Thunderbird support for unsent .eml files', url: 'https://bugzilla.mozilla.org/show_bug.cgi?id=166541' },
    ],
    related: [
      { label: 'Document Studio', href: '/document-studio' },
      { label: 'Spreadsheet cleaner', href: '/apps/spreadsheet-cleaner' },
      { label: 'Bundle builder', href: '/apps/document-bundle-builder' },
      { label: 'Compare documents', href: '/apps/compare-documents' },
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
