import DocsLandingPage, { docsLandingMeta } from '@/docstudio/LandingPage'
import '@/studio/landing.css'
import '@/cost/landing.css'
import '@/docstudio/landing.css'

export const generateMetadata = () => docsLandingMeta('clean')

export default function RemoveDocumentMetadataLanding() {
  return <DocsLandingPage id="clean" />
}
