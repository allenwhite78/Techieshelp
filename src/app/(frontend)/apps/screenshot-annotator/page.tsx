import DocsLandingPage, { docsLandingMeta } from '@/docstudio/LandingPage'
import '@/studio/landing.css'
import '@/cost/landing.css'
import '@/docstudio/landing.css'

export const generateMetadata = () => docsLandingMeta('images')

export default function ScreenshotAnnotatorLanding() {
  return <DocsLandingPage id="images" />
}
