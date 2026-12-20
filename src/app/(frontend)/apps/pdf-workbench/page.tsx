import DocsLandingPage, { docsLandingMeta } from '@/docstudio/LandingPage'
import '@/studio/landing.css'
import '@/cost/landing.css'
import '@/docstudio/landing.css'

export const generateMetadata = () => docsLandingMeta('workbench')

export default function PdfWorkbenchLanding() {
  return <DocsLandingPage id="workbench" />
}
