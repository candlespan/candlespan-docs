// What Starlight gets to know of a page before it draws it.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data'
import { ADDRESS } from '../release.ts'
import { structuredData } from '../structured-data.ts'
import facts from './facts.json'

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
  if (route.toc && isApi(url.pathname)) {
    for (const [, name] of route.entry.body?.matchAll(/^<h2 id="(\w+)">/gm) ?? []) route.toc.items.push({ depth: 2, slug: name!, text: name!, children: [] })
  }
  const data = ADDRESS && !facts.base && structuredData(url.pathname, route.entry.data.title, { ...facts, address: ADDRESS })
  // A "</script>" in a text would end it.
  if (data) route.head.push({ tag: 'script', attrs: { type: 'application/ld+json' }, content: JSON.stringify(data).replaceAll('<', '\\u003c') })
  // The page for a wrong address has none of its own.
  if (/^\/404\b/.test(url.pathname)) route.head = route.head.filter(({ attrs }) => attrs?.rel !== 'canonical' && attrs?.property !== 'og:url')
})
