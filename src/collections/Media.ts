import { refreshContent, refreshContentOnDelete } from '../lib/contentCache'
import path from 'path'
import type { CollectionConfig } from 'payload'
import { anyone, isAdmin } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Content' },
  hooks: { afterChange: [refreshContent], afterDelete: [refreshContentOnDelete] },
  access: { read: anyone, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      admin: { description: 'Describe the image for screen readers and search/AI engines.' },
    },
    { name: 'caption', type: 'text' },
  ],
  upload: {
    // Stored on a Docker volume in production (see docker-compose.yml)
    staticDir: path.resolve(process.cwd(), 'media'),
    // Raster formats only: an SVG can carry script, and uploads are served from our own address.
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif'],
    focalPoint: true,
    imageSizes: [
      { name: 'thumb', width: 480 },
      { name: 'card', width: 960 },
      { name: 'og', width: 1200, height: 630, position: 'centre' },
    ],
  },
}
