import DocsLandingPage, { docsLandingMeta } from '@/docstudio/LandingPage'
import '@/studio/landing.css'
import '@/cost/landing.css'
import '@/docstudio/landing.css'

export const generateMetadata = () => docsLandingMeta('sign')

export default function FillAndSignPdfLanding() {
  return <DocsLandingPage id="sign" />
}
