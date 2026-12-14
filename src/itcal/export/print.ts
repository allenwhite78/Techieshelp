/**
 * The PDF export: the lifecycle report as a print-ready page, opened in a new tab for the browser's "Save as PDF".
 * Printing from real HTML gives a tagged PDF with real headings and tables (handoff §9), which a script-built PDF
 * wouldn't. Optionally starts with the timeline picture (the "one-page print of the current view").
 */
import { parseInline, parseMarkdown } from '../../apps/kit/export/md'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function inline(text: string): string {
  return parseInline(text).map((r) => {
    let h = esc(r.text)
    if (r.code) h = `<code>${h}</code>`
    if (r.bold) h = `<strong>${h}</strong>`
    if (r.italic) h = `<em>${h}</em>`
    if (r.href && /^https?:\/\//.test(r.href)) h = `<a href="${esc(r.href)}">${h}</a>`
    return h
  }).join('')
}

export function markdownToHtml(md: string): string {
  return parseMarkdown(md).map((b) => {
    switch (b.type) {
      case 'heading': return `<h${b.level}>${inline(b.text)}</h${b.level}>`
      case 'para': return `<p>${inline(b.text)}</p>`
      case 'list': return `<${b.ordered ? 'ol' : 'ul'}>${b.items.map((i) => `<li>${inline(i.text)}</li>`).join('')}</${b.ordered ? 'ol' : 'ul'}>`
      case 'table': return `<table><thead><tr>${b.header.map((h) => `<th scope="col">${inline(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
      case 'code': return `<pre><code>${esc(b.text)}</code></pre>`
      case 'quote': return `<blockquote>${inline(b.text)}</blockquote>`
      default: return '<hr>'
    }
  }).join('\n')
}

const CSS = `@page{size:A4;margin:16mm 14mm}*{box-sizing:border-box}body{font:10.5pt/1.45 Calibri,"Segoe UI",Arial,sans-serif;color:#1f2937;margin:0}h1{font-size:20pt;color:#1f3a5f;margin:0 0 4pt}h2{font-size:13.5pt;color:#1f3a5f;margin:16pt 0 6pt;break-after:avoid}p,li{margin:0 0 5pt}table{width:100%;border-collapse:collapse;margin:4pt 0 10pt;font-size:9pt}th{background:#e8eef5;color:#1f3a5f;text-align:left}th,td{border:1px solid #cbd5e1;padding:3pt 5pt;vertical-align:top}thead{display:table-header-group}tr{break-inside:avoid}a{color:#0563c1;text-decoration:none}figure{margin:8pt 0 12pt}figure img{width:100%;border:1px solid #cbd5e1}figcaption{font-size:8.5pt;color:#64748b}.bar{display:flex;gap:8px;align-items:center;padding:10px 14px;background:#e8eef5;margin-bottom:14px;font:10pt system-ui}.bar button{font:inherit;padding:4px 10px}main{max-width:190mm;margin:0 auto;padding:0 4mm}@media print{.bar{display:none}}`

/** A complete HTML document; `timeline` is a PNG data URL with its alt text. */
export function printDocument(md: string, opts: { title: string; timeline?: { image: string; alt: string } }): string {
  const fig = opts.timeline ? `<figure><img src="${opts.timeline.image}" alt="${esc(opts.timeline.alt)}"><figcaption>Supported, extended support (hatched), paid updates (dotted) and ended (faded); the line marks today.</figcaption></figure>` : ''
  const body = markdownToHtml(md)
  const withFig = fig ? body.replace(/(<\/p>)/, `$1${fig}`) : body
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>${esc(opts.title)}</title><style>${CSS}</style></head><body><div class="bar"><span>Choose <b>Save as PDF</b> as the printer to keep a PDF.</span><button onclick="print()">Print or save as PDF</button></div><main>${withFig}</main><script>addEventListener('load',function(){setTimeout(function(){print()},300)})</script></body></html>`
}
