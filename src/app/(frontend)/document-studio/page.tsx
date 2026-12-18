import DocsLandingPage, { docsLandingMeta } from '@/docstudio/LandingPage'
import '@/studio/landing.css'
import '@/cost/landing.css'
import '@/docstudio/landing.css'

export const generateMetadata = () => docsLandingMeta('studio')

export default function DocumentStudioLanding() {
  return <DocsLandingPage id="studio" />
}
