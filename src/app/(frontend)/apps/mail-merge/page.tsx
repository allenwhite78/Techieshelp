import DocsLandingPage, { docsLandingMeta } from '@/docstudio/LandingPage'
import '@/studio/landing.css'
import '@/cost/landing.css'
import '@/docstudio/landing.css'

export const generateMetadata = () => docsLandingMeta('merge')

export default function MailMergeLanding() {
  return <DocsLandingPage id="merge" />
}
