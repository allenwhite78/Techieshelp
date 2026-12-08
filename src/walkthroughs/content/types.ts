/**
 * Answer-first content for each walkthrough page (SEO/AI standard §5): written and reviewed in the repo,
 * synced into the CMS by `npm run sync:walkthroughs` only where the admin fields are empty.
 */
export type WalkthroughContent = {
  /** Topic name used in the default title: "<topic> explained: animated walkthrough". */
  topic: string
  /** Default meta description, 140–160 characters. */
  description: string
  /** Two or three sentences that answer the topic on their own. */
  inShort: string
  /** Three to five standalone bullets. */
  keyPoints: string[]
  /** Three to six questions people ask, each answered in its first sentence. */
  faqs: { question: string; answer: string }[]
  /** What a reader learns (schema.org `teaches`). */
  teaches: string[]
  level: 'Beginner' | 'Intermediate' | 'Advanced'
}
