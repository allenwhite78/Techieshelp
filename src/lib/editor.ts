import {
  BlocksFeature,
  EXPERIMENTAL_TableFeature,
  FixedToolbarFeature,
  HeadingFeature,
  LinkFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import { contentBlocks } from '../blocks'

export const richEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter((f) => f.key !== 'heading' && f.key !== 'link'),
    // Internal links: pick a tool, article, topic or tag instead of pasting URLs (they never break)
    LinkFeature({ enabledCollections: ['apps', 'articles', 'categories', 'tags'] }),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    BlocksFeature({ blocks: contentBlocks }),
    // Comparison tables in articles (rendered with the site's own table styles in RichText.tsx)
    EXPERIMENTAL_TableFeature(),
    FixedToolbarFeature(),
  ],
})
