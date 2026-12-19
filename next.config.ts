import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'
import { SECURITY_HEADERS } from './src/lib/securityHeaders'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  output: 'standalone',
  // The social image route reads its WOFF fonts from disk; make sure the standalone build carries them.
  outputFileTracingIncludes: { '/og': ['./src/app/og/fonts/*.woff'] },
  // Old WordPress-style URLs end in "/": let the legacy catch-all redirect them in a single 301 hop
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  async redirects() {
    // Tool embed mode (competitive §6): /apps/<slug>?embed=1 is the chrome-less /embed/tools/<slug>, which 404s
    // for tools not on the embed allow-list (src/apps/embeddable.ts). Temporary, so it never replaces the tool page in search.
    return [{ source: '/apps/:slug([a-z0-9-]+)', has: [{ type: 'query', key: 'embed', value: '1' }], destination: '/embed/tools/:slug', permanent: false }]
  },
  async rewrites() {
    // Markdown twins (SEO/AI standard §5.5): /apps/<slug>.md etc. are served by route handlers under /md.
    return {
      beforeFiles: [
        ...['apps', 'articles', 'walkthroughs', 'cheat-sheets', 'templates', 'guides'].map((t) => ({ source: `/${t}/:slug([a-z0-9-]+)\\.md`, destination: `/md/${t}/:slug` })),
        { source: '/reference/:framework([a-z0-9-]+)\\.md', destination: '/md/reference/:framework' },
        { source: '/diagram-studio.md', destination: '/md/diagram-studio' },
        { source: '/document-studio.md', destination: '/md/document-studio' },
        // Patch Tuesday month twins: Markdown, plus the normalised data as JSON and the CVE table as CSV.
        { source: '/patch-tuesday/:month(\\d{4}-[a-z]{3})\\.md', destination: '/md/patch-tuesday/:month' },
        { source: '/patch-tuesday/:month(\\d{4}-[a-z]{3})\\.json', destination: '/data/patch-tuesday/:month/json' },
        { source: '/patch-tuesday/:month(\\d{4}-[a-z]{3})\\.csv', destination: '/data/patch-tuesday/:month/csv' },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: SECURITY_HEADERS,
      },
      {
        // Everything except /embed/* (walkthroughs other sites may frame) stays unframeable elsewhere.
        source: '/((?!embed/).*)',
        headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }],
      },
      {
        // Only the speech-to-text tool may ask for the microphone (later rules override earlier ones).
        source: '/apps/local-speech-to-text',
        headers: [{ key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' }],
      },
    ]
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
