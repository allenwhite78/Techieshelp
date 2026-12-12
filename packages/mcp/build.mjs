// Bundles the server and the shared tool logic (our own code) into dist/server.js. Third-party packages (the SDK,
// zod and yaml) stay as npm dependencies, so their licences ship with them.
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
await build({
  entryPoints: [new URL('./src/server.ts', import.meta.url).pathname],
  outfile: new URL('./dist/server.js', import.meta.url).pathname,
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  external: ['@modelcontextprotocol/sdk', 'zod', 'yaml'],
  banner: { js: '#!/usr/bin/env node' },
  define: { __VERSION__: JSON.stringify(pkg.version) },
  legalComments: 'none',
  logLevel: 'warning',
})
console.log(`built @techieshelp.com/mcp ${pkg.version}`)
