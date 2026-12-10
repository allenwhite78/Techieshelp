import type { Metadata } from 'next'
import Breadcrumbs from '@/components/Breadcrumbs'
import { pageMeta } from '@/lib/seo'
import Toolkit from './Toolkit'

export const metadata: Metadata = pageMeta({
  title: 'My toolkit',
  description: 'The tools, walkthroughs, templates and articles you saved on Techies Help. Kept only in this browser, with export and import.',
  path: '/my-toolkit',
  noindex: true,
})

export default function MyToolkitPage() {
  return (
    <div className="wrap">
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'My toolkit', href: '/my-toolkit' }]} />
        <h1>My toolkit</h1>
        <p className="lede">Everything you’ve saved with ☆ Save. It’s kept only in this browser: nothing is sent to us, and clearing your browser data removes it. Export it to move it to another browser.</p>
      </header>
      <Toolkit />
    </div>
  )
}
