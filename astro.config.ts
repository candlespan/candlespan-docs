import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import sitemap from '@astrojs/sitemap'
import starlight from '@astrojs/starlight'
import { defineConfig } from 'astro/config'
import { analyticsHead } from './analytics.ts'
import { isLanguage, isSingle } from './api.ts'
import { verificationTag } from './ask.ts'
import { historyOf, lastChanges, subjectsOf } from './changes.ts'
import type { Example } from './examples.ts'
import { frameworks } from './frameworks.ts'
import type { Group } from './pages.ts'
import { ADDRESS } from './release.ts'
import { iconTags } from './icons.ts'
import { pictureTags } from './structured-data.ts'
import { BASE, LIBRARY, OLDER } from './tree.ts'

const { aliases } = (await import(join(LIBRARY, 'build/packages.ts'))) as typeof import('./library/build/packages.ts')
// prepare.ts has written it.
const { version, guides, api, examples = [] } = JSON.parse(readFileSync(join(import.meta.dirname, 'src/facts.json'), 'utf8')) as { version: string; guides: Group[]; api: Group[]; examples?: Example[] }
const changed = OLDER ? {} : lastChanges(subjectsOf([...guides, ...api], examples), historyOf(import.meta.dirname))
const linksOf = ({ pages }: Group) => pages.map(({ label, title, path }) => ({ label: label ?? title, link: path }))
// The first group is open, and later that of the page.
const menuOf = (groups: readonly Group[]) => groups.map((group, i) => ({ label: group.label, items: linksOf(group), collapsed: i > 0 }))
const ours = (names: readonly string[]) => Object.fromEntries(names.map((name) => [name, `./src/components/${name}.astro`]))

const VIEWS = [['/', 'index'], ['/examples', 'examples/index'], ['/examples/[name]', 'examples/[name]'], ['/privacy', 'privacy'], ['/404', '404']] as const

export default defineConfig({
  // With it Starlight writes the canonical address of each page, and there is a sitemap.
  site: (!OLDER && ADDRESS) || undefined,
  base: BASE || '/',
  outDir: `./dist${BASE}`,
  // An older version begins with its guides. The other pages of the site are only there once.
  // The changelog of 0.1.7, also in its package, has the address of that guide by the name of its file.
  redirects: OLDER ? { '/': `${BASE}/docs/` } : { '/docs/tradingview/': '/docs/feed-adapter/' },
  publicDir: '.public',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  vite: {
    plugins: [frameworks],
    resolve: { alias: [...aliases(`${LIBRARY}/`), { find: /^#gallery\//, replacement: `${LIBRARY}/examples/gallery/` }] },
    build: { target: 'es2022' },
  },
  integrations: [
    sitemap({
      filter: (address) => !isLanguage(address),
      serialize: (item) => ({ ...item, lastmod: changed[new URL(item.url).pathname] }),
    }),
    {
      name: 'views',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          if (!OLDER) for (const [pattern, file] of VIEWS) injectRoute({ pattern, entrypoint: `./src/views/${file}.astro` })
        },
      },
    },
    starlight({
      title: OLDER ? `Candlespan ${version}` : 'Candlespan',
      titleDelimiter: '·',
      favicon: '/favicon.svg',
      disable404Route: true, // src/views/404.astro
      head: [verificationTag, ...analyticsHead(), ...(OLDER ? [] : iconTags), ...(ADDRESS && !OLDER ? pictureTags(ADDRESS) : [{ tag: 'meta' as const, attrs: { name: 'robots', content: 'noindex' } }])],
      customCss: ['./src/styles/site.css', './src/styles/docs.css', './src/styles/starlight.css'],
      components: ours(['Header', 'PageFrame', 'TwoColumnContent', 'PageTitle', 'PageSidebar', 'Footer']),
      routeMiddleware: './src/route.ts',
      // A text counts below 2. So the page of a name comes before those that use it, and the guide of a word before both. src/route.ts has these tags.
      pagefind: { ranking: { metaWeights: { title: 5, subject: 10, names: 6 } } },
      sidebar: [...menuOf(guides), ...menuOf(api.filter((group) => !isSingle(group))), ...api.filter(isSingle).flatMap(linksOf)],
    }),
  ],
})
