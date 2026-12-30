// What Starlight gets to know of a page before it draws it.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data'
import { isLanguage } from '../api.ts'
import type { Page } from '../pages.ts'
import { ADDRESS } from '../release.ts'
import { structuredData } from '../structured-data.ts'
import facts from './facts.json'

/** What Pagefind finds a page by besides its text: astro.config.ts has how much each counts. */
const searchTag = (name: string, content: string) => ({ tag: 'meta' as const, attrs: { name: `search-${name}`, content, 'data-pagefind-meta': `${name}[content]` } })

export const isApi = (path: string) => path.startsWith(`${facts.base}/api/`)

export const onRequest = defineRouteMiddleware(({ locals, url }) => {
  const route = locals.starlightRoute
  type Entry = (typeof route.sidebar)[number]
  const first = (entry: Entry): string => (entry.type === 'link' ? entry.href : first(entry.entries[0]!))
  // The menu beside a page of the API has the API, and that of a guide the guides.
  route.sidebar = route.sidebar.filter((entry) => isApi(first(entry)) === isApi(url.pathname))
  // The last guide does not lead on to the first package.
  const { next } = route.pagination
  if (next && isApi(next.href) !== isApi(url.pathname)) route.pagination.next = undefined
  // Starlight does not see the headings that are written as HTML, one for each name of the API.
  const names = isApi(url.pathname) ? [...(route.entry.body?.matchAll(/^<h2 id="(\w+)">/gm) ?? [])].map(([, name]) => name!) : []
  for (const name of names) route.toc?.items.push({ depth: 2, slug: name, text: name, children: [] })
  // A guide is found by its name in the menu, and by the codes that a table of it explains, such as `webgl-unavailable`.
  const guide = facts.guides.flatMap(({ pages }) => pages as Page[]).find(({ path }) => `${facts.base}${path}` === url.pathname)
  const codes = guide ? [...(route.entry.body?.matchAll(/^\| `([a-z]+-[a-z-]+)` +\|/gm) ?? [])].map(([, code]) => code!) : []
  if (guide) route.head.push(searchTag('subject', guide.label ?? guide.title))
  // In small letters, or Pagefind takes the parts of ChartOptions for names too.
  if (names.length || codes.length) route.head.push(searchTag('names', [...names, ...new Set(codes)].join(' ').toLowerCase()))
  // An older version has "noindex" on every page, and no Markdown.
  if (!facts.base) {
    if (ADDRESS && isLanguage(url.pathname)) route.head.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex' } })
    if (facts.versions[0]!.paths.includes(url.pathname) || /^\/examples\/[^/]+\/$/.test(url.pathname)) route.head.push({ tag: 'link', attrs: { rel: 'alternate', type: 'text/markdown', href: `${url.pathname}index.md` } })
  }
  const data = ADDRESS && !facts.base && structuredData(url.pathname, route.entry.data.title, { ...facts, address: ADDRESS })
  // A "</script>" in a text would end it.
  if (data) route.head.push({ tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(data).replaceAll('<', '\\u003c') })
  // The page for a wrong address has none of its own.
  if (/^\/404\b/.test(url.pathname)) route.head = route.head.filter(({ attrs }) => attrs?.rel !== 'canonical' && attrs?.property !== 'og:url')
})
