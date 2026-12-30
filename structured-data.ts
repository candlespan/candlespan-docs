// What a page says of itself to search engines and to sites that show a link to it. Only what the page shows too.
import type { Group } from './pages.ts'
import { NPM } from './release.ts'

const ALT = 'A Candlespan chart with made-up prices: candles with two moving averages, volume below, drawing tools at the left and buttons above.'

/** One picture for all pages. `npm run pictures` makes it. */
export const pictureTags = (address: string) =>
  Object.entries({ 'og:image': `${address}/social.png`, 'og:image:type': 'image/png', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': ALT }).map(([property, content]) => ({
    tag: 'meta' as const,
    attrs: { property, content },
  }))

interface Facts {
  readonly address: string
  readonly version: string
  readonly repository: string
  readonly guides: readonly Group[]
  readonly api: readonly Group[]
}

const NAME = 'Candlespan'

function ofFrontPage({ address, version, repository }: Facts): object[] {
  const url = `${address}/`
  return [
    { '@type': 'WebSite', '@id': `${url}#site`, name: NAME, url },
    {
      ...{ '@type': 'SoftwareSourceCode', '@id': `${url}#library`, name: NAME, url, version },
      description: 'An open source JavaScript and TypeScript library for live candlestick charts, drawn with WebGL2. It works in React, Vue, Svelte, Angular or a plain web page.',
      codeRepository: repository,
      sameAs: NPM,
      programmingLanguage: 'TypeScript',
      license: 'https://www.apache.org/licenses/LICENSE-2.0',
    },
  ]
}

/** The way to a page, as the line above its heading and the menu name it. A page that begins such a way has none. */
function wayTo(path: string, heading: string, { address, guides, api }: Facts): object | undefined {
  const pageIn = (groups: readonly Group[]) => groups.flatMap(({ pages }) => pages).find((page) => page.path === path)
  const guide = pageIn(guides)
  const page = guide ?? pageIn(api)
  const isExample = /^\/examples\/[^/]+\/$/.test(path)
  if (!page && !isExample) return
  const [start, first] = isExample ? ['/examples/', 'Examples'] : guide ? ['/docs/', 'Docs'] : ['/api/', 'API reference']
  const steps = [[start, first], [path, page ? (page.label ?? page.title) : heading]] as const
  return { '@type': 'BreadcrumbList', itemListElement: steps.map(([to, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${address}${to}` })) }
}

/** The JSON-LD of a page, or nothing. `heading` is that of the page. */
export function structuredData(path: string, heading: string, facts: Facts): object | undefined {
  if (path === '/') return { '@context': 'https://schema.org', '@graph': ofFrontPage(facts) }
  const way = wayTo(path, heading, facts)
  return way && { '@context': 'https://schema.org', ...way }
}
