/**
 * Test fixtures built in code (no binary files in the repo): one of every release-1 type, with the awkward cases
 * Document Studio must handle (text split across Word runs, tracked deletions, hidden sheets, form fields).
 * Content is fictional (Contoso, RFC 5737 addresses).
 */
import JSZip from 'jszip'
import { PDFDocument, PDFName, StandardFonts } from 'pdf-lib'

const enc = (s: string) => new TextEncoder().encode(s)
const zipOf = async (files: Record<string, string>) => {
  const z = new JSZip()
  for (const [k, v] of Object.entries(files)) z.file(k, v)
  return new Uint8Array(await z.generateAsync({ type: 'uint8array' }))
}

export async function pdfFixture(opts: { pages?: number; form?: boolean; encrypted?: boolean } = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < (opts.pages ?? 2); i++) {
    const page = doc.addPage([595, 842])
    page.drawText(`Page ${i + 1}: contact jo.bloggs@contoso.com or 192.0.2.10`, { x: 50, y: 780, size: 12, font })
  }
  if (opts.form) doc.getForm().createTextField('name').addToPage(doc.getPage(0), { x: 50, y: 700, width: 200, height: 20 })
  if (opts.encrypted) doc.context.trailerInfo.Encrypt = doc.context.register(doc.context.obj({ Filter: PDFName.of('Standard'), V: 2, R: 3 }))
  return doc.save()
}

export const docxFixture = () => zipOf({
  '[Content_Types].xml': '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>',
  'word/document.xml': '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
    + '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Incident report</w:t></w:r></w:p>'
    + '<w:p><w:r><w:t xml:space="preserve">Raised by Jo </w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>Blog</w:t></w:r><w:r><w:t>gs &amp; team</w:t></w:r></w:p>'
    + '<w:p><w:del w:id="1" w:author="Contoso"><w:r><w:delText>old server 192.0.2.99</w:delText></w:r></w:del><w:r><w:t>Server</w:t></w:r><w:r><w:tab/><w:t>app01</w:t></w:r></w:p>'
    + '<w:p/></w:body></w:document>',
  'word/header1.xml': '<?xml version="1.0"?><w:hdr xmlns:w="x"><w:p><w:r><w:t>Contoso internal</w:t></w:r></w:p></w:hdr>',
  'word/comments.xml': '<?xml version="1.0"?><w:comments xmlns:w="x"><w:comment w:id="0"><w:p><w:r><w:t>Check with Sam</w:t></w:r></w:p></w:comment></w:comments>',
})

export const xlsxFixture = () => zipOf({
  '[Content_Types].xml': '<?xml version="1.0"?><Types/>',
  'xl/workbook.xml': '<?xml version="1.0"?><workbook xmlns:r="r"><sheets><sheet name="Staff" sheetId="1" r:id="rId1"/><sheet name="Pay &amp; grades" sheetId="2" state="hidden" r:id="rId2"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<?xml version="1.0"?><Relationships><Relationship Id="rId1" Type="ws" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="ws" Target="worksheets/sheet2.xml"/></Relationships>',
  'xl/sharedStrings.xml': '<?xml version="1.0"?><sst><si><t>Name</t></si><si><t>Email</t></si><si><r><t>Jo </t></r><r><t>Bloggs</t></r></si></sst>',
  'xl/worksheets/sheet1.xml': '<?xml version="1.0"?><worksheet><sheetData>'
    + '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>'
    + '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2" t="inlineStr"><is><t>jo.bloggs@contoso.com</t></is></c><c r="D2"><f>1+1</f><v>2</v></c><c r="E2" t="b"><v>1</v></c></row>'
    + '</sheetData></worksheet>',
  'xl/worksheets/sheet2.xml': '<?xml version="1.0"?><worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Salary band</t></is></c></row></sheetData></worksheet>',
})

export const pptxFixture = () => zipOf({
  '[Content_Types].xml': '<?xml version="1.0"?><Types/>',
  'ppt/presentation.xml': '<?xml version="1.0"?><p:presentation xmlns:p="p"/>',
  'ppt/slides/slide1.xml': '<?xml version="1.0"?><p:sld xmlns:p="p"/>',
  'ppt/slides/slide2.xml': '<?xml version="1.0"?><p:sld xmlns:p="p"/>',
  'ppt/notesSlides/notesSlide1.xml': '<?xml version="1.0"?><p:notes xmlns:p="p"/>',
})

/** A PNG header and IHDR chunk for a 640 × 480 image (enough for intake; not a viewable image). */
export function pngFixture(width = 640, height = 480): Uint8Array {
  const b = new Uint8Array(33)
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52])
  const dv = new DataView(b.buffer)
  dv.setUint32(16, width); dv.setUint32(20, height)
  b.set([8, 6, 0, 0, 0], 24)
  return b
}

/** A JPEG header with an EXIF segment and a baseline frame of 1024 × 768. */
export function jpegFixture(): Uint8Array {
  const exif = [0xff, 0xe1, 0x00, 0x0a, ...enc('Exif\0\0'), 0, 0]
  const sof = [0xff, 0xc0, 0x00, 0x11, 0x08, 0x03, 0x00, 0x04, 0x00, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01]
  return new Uint8Array([0xff, 0xd8, ...exif, ...sof, 0xff, 0xd9])
}

/** A WebP (VP8X) header for 800 × 600. */
export function webpFixture(): Uint8Array {
  const b = new Uint8Array(30)
  b.set(enc('RIFF'), 0); b.set(enc('WEBP'), 8); b.set(enc('VP8X'), 12)
  const w = 800 - 1, h = 600 - 1
  b.set([w & 255, (w >> 8) & 255, (w >> 16) & 255, h & 255, (h >> 8) & 255, (h >> 16) & 255], 24)
  return b
}

export const csvFixture = () => enc('name,email,notes\r\nJo Bloggs,jo.bloggs@contoso.com,"Asked about ""VPN"", then\nleft"\r\nSam Lee,sam@contoso.com,\r\n')
export const emlFixture = () => enc('Received: from mail.contoso.com (192.0.2.25)\r\n\tby mx.fabrikam.com\r\nSubject: VPN access\r\nFrom: Jo Bloggs <jo.bloggs@contoso.com>\r\nTo: helpdesk@fabrikam.com\r\n\r\nHi,\r\nMy laptop is 198.51.100.7.\r\n')
export const textFixture = () => enc('\ufeff2026-12-18T10:00:00Z login ok user=jo.bloggs ip=203.0.113.5\n2026-12-18T10:01:00Z token=abc\n')
export const oleFixture = () => new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0])
