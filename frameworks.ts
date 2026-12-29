// React, Vue, Svelte and Angular, for the running charts of their guides. They are the ones that the library is tested with, so this site installs none.
import { createRequire } from 'node:module'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { LIBRARY } from './tree.ts'

const FROM = join(LIBRARY, 'package.json')
const { compile } = createRequire(FROM)('svelte/compiler') as { compile(code: string, options: { filename: string; generate: 'client' }): { js: { code: string; map: string } } }

export const frameworks: Plugin = {
  name: 'candlespan-frameworks',
  enforce: 'pre',
  // What the build of an app with Angular or Vue sets: no messages for developers, and nothing that these charts do not use.
  // Without `exclude` the dev server makes two copies of Svelte, which do not know each other.
  config: () => ({ optimizeDeps: { exclude: ['svelte'] }, define: { ngDevMode: 'false', __VUE_OPTIONS_API__: 'false', __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' } }),
  // The core in one file. Otherwise the many charts that need it cut it into small ones, also for the front page.
  configEnvironment: (name) => (name === 'client' ? { build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'core', test: `${LIBRARY}/src/index.ts` }] } } } } } : undefined),
  resolveId(id) {
    return /^(react|react-dom|vue|svelte|@angular\/[\w-]+)($|\/)/.test(id) ? this.resolve(id, FROM, { skipSelf: true }) : undefined
  },
  transform: (code, id) => (id.endsWith('.svelte') ? compile(code, { filename: id, generate: 'client' }).js : undefined),
}
