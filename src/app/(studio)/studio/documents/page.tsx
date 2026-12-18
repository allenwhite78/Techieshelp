import type { Metadata } from 'next'
import DocumentStudioApp from '@/docstudio/ui/DocumentStudioApp'

/** Document Studio. The app is never indexed, like the other studios' apps; its landing page will be /document-studio (DS5). */
export const metadata: Metadata = {
  title: 'Document Studio',
  description: 'Redact and clean documents in your browser. Your files are never uploaded, and there’s no AI.',
  robots: { index: false, follow: false },
}

export default function DocumentStudioPage() {
  return (
    <main>
      <h1 className="sr-only">Document Studio</h1>
      <DocumentStudioApp />
    </main>
  )
}
