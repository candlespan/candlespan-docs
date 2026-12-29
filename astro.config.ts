import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import starlight from '@astrojs/starlight'
import { defineConfig } from 'astro/config'
import { isSingle } from './api.ts'
import type { Group } from './pages.ts'
import { ADDRESS } from './release.ts'
import { TREE } from './tree.ts'

const { aliases } = (await import(join(TREE, 'build/packages.ts'))) as typeof import('./library/build/packages.ts')
// prepare.ts has written it.
const { guides, api } = JSON.parse(readFileSync(join(import.meta.dirname, 'src/facts.json'), 'utf8')) as { guides: Group[]; api: Group[] }
const linksOf = ({ pages }: Group) => pages.map(({ label, title, path }) => ({ label: label ?? title, link: path }))
// The first group is open, and later that of the page.
const menuOf = (groups: readonly Group[]) => groups.map((group, i) => ({ label: group.label, items: linksOf(group), collapsed: i > 0 }))
const ours = (names: readonly string[]) => Object.fromEntries(names.map((name) => [name, `./src/components/${name}.astro`]))

export default defineConfig({
  // With it Starlight writes the canonical address of each page and the sitemap.
  site: ADDRESS || undefined,
  publicDir: '.public',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  vite: {
    resolve: { alias: [...aliases(`${TREE}/`), { find: /^#gallery\//, replacement: `${TREE}/examples/gallery/` }] },
    build: { target: 'es2022' },
  },
  integrations: [
    starlight({
      title: 'Candlespan',
      titleDelimiter: '·',
      favicon: '/favicon.svg',
      disable404Route: true, // src/pages/404.astro
      head: ADDRESS ? [] : [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } }],
      customCss: ['./src/styles/site.css', './src/styles/docs.css', './src/styles/starlight.css'],
      components: ours(['Header', 'PageFrame', 'TwoColumnContent', 'PageTitle', 'PageSidebar', 'Footer']),
      routeMiddleware: './src/route.ts',
      sidebar: [...menuOf(guides), ...menuOf(api.filter((group) => !isSingle(group))), ...api.filter(isSingle).flatMap(linksOf)],
    }),
  ],
})
