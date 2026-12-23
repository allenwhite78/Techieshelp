import DocsLandingPage, { docsLandingMeta } from '@/docstudio/LandingPage'
import '@/studio/landing.css'
import '@/cost/landing.css'
import '@/docstudio/landing.css'

export const generateMetadata = () => docsLandingMeta('sheet')

export default function SpreadsheetCleanerLanding() {
  return <DocsLandingPage id="sheet" />
}
