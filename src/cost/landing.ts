/**
 * Words for Cloud Cost Explorer's landing page (/apps/cloud-cost-explorer), in one place, like Diagram Studio's
 * (src/studio/landing.ts). Only what's built is described: no "coming soon". Beta until a real bill of each
 * supported format has reconciled (premium studios handoff, amendment C), and the page says so plainly.
 */
import { FORMAT_LABEL } from './model'

export const COST_LANDING_PATH = '/apps/cloud-cost-explorer'
export const COST_APP_PATH = '/studio/cloud-costs'

export function costLandingContent() {
  const title = 'Cloud Cost Explorer: AWS, Azure, Google Cloud and OCI bills'
  const description = 'Explore AWS, Azure, Google Cloud and Oracle (OCI) bills, or any FOCUS export, month after month: what changed and why, and who it belongs to. Never uploaded.'
  const inShort = 'Cloud Cost Explorer is a free studio for reading cloud bills. Drop in an AWS, Azure, Google Cloud or Oracle (OCI) bill, or any FOCUS export, and it shows what you spent, what changed since last month and why, and who it belongs to. It runs entirely in your browser: your bills are never uploaded. It’s in Beta until we’ve seen a real bill of every supported kind reconcile.'

  const centrepieces: { id: string; title: string; text: string; alt: string }[] = [
    { id: 'overview', title: 'The month at a glance', text: 'Spend, the change on last month, a month-end forecast with its range and your budget, with unusual days marked on the trend.', alt: 'Cloud Cost Explorer’s overview for the fictional sample: headline figures with sparklines, and a daily trend chart with a forecast band, a budget line and anomaly markers.' },
    { id: 'changes', title: 'What changed, in plain words', text: 'A waterfall from last month’s total to this month’s, through the biggest increases and decreases, with a summary written from fixed rules: every number comes from your bill.', alt: 'A waterfall chart from last month’s total to this month’s, with bars for the services that went up or down, and a plain-language summary above it.' },
    { id: 'map', title: 'Where the money goes', text: 'A zoomable spend map from provider to account, service and resource. Click to zoom; every other view follows.', alt: 'A treemap of the sample’s spend by provider, account and service.' },
    { id: 'teams', title: 'Who it belongs to', text: 'Rules that map accounts, tags and services to teams, shared costs split evenly, by proportion or by a fixed share, and the flow from services to teams.', alt: 'A flow diagram from cloud services through allocation rules to teams, with team totals beside it.' },
  ]

  const features: { title: string; points: string[] }[] = [
    { title: 'Import', points: [`${FORMAT_LABEL.focus}s, any version, from AWS, Azure, Google Cloud, Oracle or others`, FORMAT_LABEL['aws-cur2'], `Azure cost details, actual or amortized`, `Google Cloud’s BigQuery billing export, as JSON or Parquet`, FORMAT_LABEL['oci-cost'] + 's', 'CSV, gzipped CSV, JSON or Parquet; several months at once', 'Every file’s total is checked against what was imported, to the penny'] },
    { title: 'Every month', points: ['Drop in next month’s bill and every view compares it with the month before', 'A monthly reminder for your calendar to import the new bill', 'Saved views and filters for accounts, services, regions and tags'] },
    { title: 'Understand', points: ['A daily heat calendar with unusual days marked', 'Tag coverage, and rules that merge “Env”, “env” and “environment” into one', 'Reservations and savings plans: utilisation, coverage and the dates they end, which you can add to the IT Calendar', 'Budgets with amber and red levels, unit costs, and notes on the timeline', 'A SQL console with a query library, for anything the views don’t cover'] },
    { title: 'Share', points: ['Review boards: pin the cards you look at each month, in the order you want', 'A PowerPoint board pack with native charts and speaker notes', 'An Excel workbook with a sheet per team, and a showback PDF for each team', 'An offline HTML dashboard you can send to someone, and CSV of any view'] },
  ]

  const faqs = [
    { question: 'Is Cloud Cost Explorer free?', answer: 'Yes. There’s no sign-up and no limit on projects or months. It runs entirely in your browser.' },
    { question: 'Are my bills uploaded anywhere?', answer: 'No. Files are read and analysed in your browser with an embedded database engine (DuckDB). Nothing about your bill is sent to our server or to analytics: we only count actions, such as “a file was imported” and its format.' },
    { question: 'Which bills does it read?', answer: 'FOCUS exports of any version (AWS, Azure, Google Cloud, Oracle and others publish them), the AWS Cost and Usage Report 2.0, Azure cost details (actual or amortized), and Google Cloud’s billing export from BigQuery, exported as JSON or Parquet (BigQuery can’t put its credits into CSV), and OCI cost reports. FOCUS, AWS and Azure exports can be CSV, gzipped CSV or Parquet; Google Cloud’s must be JSON (gzipped or not) or Parquet; OCI cost reports are the gzipped CSV files OCI provides.' },
    { question: 'Why is it in Beta?', answer: 'Every import is checked against the file’s own total, and the test bills reconcile to the penny, but we haven’t yet seen a real bill of every kind. Under each bill you import there’s a one-click “Does the total match your invoice?”: only the format and your answer are sent, never a figure. Once real bills of each kind have matched, the Beta label comes off.' },
    { question: 'Does it keep my bills between visits?', answer: 'Your project settings, rules and boards are kept in your browser. The bills themselves are only kept if you turn on “Store data in this browser” for that project; otherwise drop them in again next time.' },
    { question: 'How big a bill can it handle?', answer: 'The work happens in a database engine inside your browser, so the limit is your computer’s memory rather than our server. In our tests a one-million-row bill (about 300 MB) imported and reconciled in under 20 seconds on a modest two-core machine. Import large files on a computer rather than a phone; the sample works anywhere.' },
    { question: 'Can I try it without a bill?', answer: 'Yes. The sample is six months of a fictional company, Contoso, on AWS and Azure, with a new data pipeline, a savings plan, a reservation ending soon and some messy tags, so every view has something to show.' },
  ]

  return { title, description, inShort, centrepieces, features, faqs }
}

/** The landing page as Markdown, for its `.md` twin and AI assistants (SEO/AI standard §5.5). */
export function costLandingMarkdown(url: string, appUrl: string): string {
  const c = costLandingContent()
  return [
    `# ${c.title}`,
    '',
    `> ${c.inShort}`,
    '',
    `Open Cloud Cost Explorer: ${appUrl} (or try the fictional sample: ${appUrl}#sample)`,
    '',
    '## What you’ll see',
    ...c.centrepieces.map((p) => `- **${p.title}:** ${p.text}`),
    '',
    ...c.features.flatMap((f) => [`## ${f.title}`, ...f.points.map((p) => `- ${p}`), '']),
    '## Questions',
    ...c.faqs.flatMap((f) => [`### ${f.question}`, f.answer, '']),
    `Source: ${url}`,
  ].join('\n')
}
