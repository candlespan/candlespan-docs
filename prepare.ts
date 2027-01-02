// Writes what Astro reads and git does not have: the pages from the documents, their Markdown, the running examples, and the facts.
import { exec, execFile, spawnSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { isSingle, languageCount } from './api.ts'
import { EXPLAINED, withApiLinks } from './api-links.ts'
import { pageIndex, SEARCH } from './ask.ts'
import { withText } from './example-texts.ts'
import { examplesOf, packagesOf, withExamples } from './examples.ts'
import { exampleMarkdown, llmsText } from './for-agents.ts'
import { headersText } from './host-files.ts'
import { iconsOf } from './icons.ts'
import { KEY } from './indexnow.ts'
import { inOrder, withAnchors } from './api-text.ts'
import { addressOf, bodyOf, withAddresses, withBreaks, withMarkdownLinks, withNamedCode, withPinned, type Source } from './markdown.ts'
import { wrongSizes } from './packages.ts'
import { withOldAnchors } from './old-anchors.ts'
import type { Group, Page } from './pages.ts'
import { ADDRESS, OLDER_VERSIONS, RELEASED } from './release.ts'
import { speedOf } from './speed.ts'
import { BASE, LIBRARY, OLDER, treeOf } from './tree.ts'
import { contentOf, versionsOf } from './versions.ts'

const at = (path: string) => join(import.meta.dirname, path)
const write = (path: string, text: string) => {
  mkdirSync(dirname(at(path)), { recursive: true })
  writeFileSync(at(path), text)
}
/** NAME.md is what the page of an example explains besides its story. Written by hand, with addresses of the site. */
const ARTICLES = 'src/articles'
/** Generated pages only. */
const PAGES_FOLDER = 'src/content/docs'
const PUBLIC = '.public'
/** Astro keeps drawn pages here and does not see a change of the colors of code. */
const DRAWN = 'node_modules/.astro/data-store.json'

const { anchorsOf } = (await import(join(LIBRARY, 'test/helpers/documents.ts'))) as typeof import('./library/test/helpers/documents.ts')
const { ORDER } = (await import(join(LIBRARY, 'examples/gallery/order.ts'))) as typeof import('./library/examples/gallery/order.ts')
const { buildGallery } = (await import(join(LIBRARY, 'build/gallery.ts'))) as typeof import('./library/build/gallery.ts')

const tree = treeOf(OLDER)
const { read, isThere, listed } = tree
const { version, repository: { url } } = JSON.parse(read('package.json')) as { version: string; repository: { url: string } }
const repository = url.replace(/^git\+|\.git$/g, '')
/** What is not as the tag of this version has it: a link to such a file leads to the main branch. Without the tag that is each file. */
const { status, stdout: changed } = spawnSync('git', ['-C', LIBRARY, 'diff', '--name-only', `v${version}`], { encoding: 'utf8' })
const isReleased = (path: string) => status === 0 && !changed.split('\n').some((each) => each === path || each.startsWith(`${path.replace(/\/$/, '')}/`))
const source: Source = { read, isThere, anchorsOf, repository, tagOf: (path) => (isReleased(path) ? `v${version}` : undefined), ...(OLDER && { older: OLDER }) }

const { entryPoints, guides, api } = contentOf(tree, OLDER !== '')
const pages = [...guides, ...api].flatMap((group) => group.pages)
const versions = versionsOf(OLDER_VERSIONS)
/** The documents that have their text as Markdown too. An example has its code there, so a link to one that runs stays. */
const documents = new Set(['/docs/', '/api/', ...pages.map(({ path }) => path)])

const NOT_YET = 'Version 0.1 is not on npm yet, so the install commands on this page work only after the release.'

const isApi = ({ from }: Page) => from.startsWith('api/')
/** The reports of api/ once more, with the comments that the sources have. */
const REPORTS = '.reports'
const textOf = (page: Page) => (isApi(page) ? inOrder(readFileSync(at(`${REPORTS}/${page.from}`), 'utf8')) : read(page.from))

/** From the types that are built of the public tree, so nothing private can be in them. */
async function writeReports(): Promise<void> {
  await promisify(exec)(`npm run build && node test/package-api.ts --comments "${at(REPORTS)}"`, { cwd: tree.root, maxBuffer: 2 ** 26 })
}

/** Below its title and its lead. */
function markdownOf(page: Page): string {
  const guide = page.guide && pages.find(({ from, guide }) => !guide && from === page.guide!.replace(/#.*/, ''))
  const all = withAddresses(`${guide ? `Guide: [${guide.title}](../${page.guide})\n\n` : ''}${bodyOf(page, textOf(page))}`, page, pages, source)
  const text = OLDER ? withPinned(all, version) : withExamples(isApi(page) ? all : withApiLinks(all, page.from, anchorsOf), page.path, read)
  return !RELEASED && /^npm install @candlespan/m.test(text) ? `${NOT_YET}\n\n${text}` : text
}

/** The same page as Markdown. An older version has none, because such a file cannot say "noindex". */
function writeMarkdown(path: string, title: string, text: string): void {
  if (OLDER) return
  const older = versions.filter(({ base, paths }) => base && paths.includes(path)).map(({ version, base }) => `[${version}](${base}${path})`)
  write(`${PUBLIC}${path}index.md`, `## Search\n\n${pageIndex(ADDRESS)}\n\n${SEARCH}\n\n# ${title}\n\nCandlespan ${version}${older.length ? `. This page in an older version: ${older.join(', ')}` : ''}\n\n${withMarkdownLinks(text, documents, ADDRESS)}`)
}

/** A search shows about 160 characters, and the README says more of some entry points: only the sentences that fit. */
const shortened = (text: string) => (text.length > 160 && text.slice(0, text.lastIndexOf('. ', 159) + 1)) || text

/** What explains a name of a page of the API. Only in the newest version, whose documents the list is written for. */
const guidesTo = (page: Page) => (name: string) => ((!OLDER && EXPLAINED[`${page.path}#${name}`]) || []).map(([text, target]) => [text, addressOf(`../${target}`, page, pages, source)] as const)

function writePage(page: Page): void {
  const text = markdownOf(page)
  const shown = withBreaks(withNamedCode(isApi(page) ? withAnchors(text, guidesTo(page)) : OLDER ? text : withOldAnchors(text, page.path)))
  const { title, heading, description } = page
  const frontmatter = { title: heading, description: isApi(page) ? shortened(`TypeScript API of ${title}: ${description}`) : description }
  write(`${PAGES_FOLDER}${page.path.replace(/\/$/, '')}.md`, `---\n${JSON.stringify(frontmatter)}\n---\n\n${shown}`)
  writeMarkdown(page.path, heading, `${page.sections ? `${description}\n\n` : ''}${text}`)
}

/** A page that leads to others: /docs/ and /api/. */
function writeIndex(path: string, title: string, description: string, text: string): void {
  write(`${PAGES_FOLDER}${path}index.md`, `---\n${JSON.stringify({ title, description })}\n---\n\n${withBreaks(text)}`)
  writeMarkdown(path, title, text)
}
const linkOf = ({ title, path, description }: Page) => `- [${title}](${BASE}${path}): ${description}`
const sectionOf = ({ label, pages }: Group) => `## ${label}\n\n${pages.map(linkOf).join('\n')}\n`

function writeIndexes(): void {
  const examples = OLDER ? '' : ', and the [examples](/examples/) show each part of the library next to its code'
  const more = `## More\n\nThe [API](${BASE}/api/) has every name with its type${examples}.\n`
  writeIndex('/docs/', 'Candlestick chart documentation', 'Build your first chart, connect live market data, add indicators and drawing tools, and save layouts with Candlespan.', [...guides.map(sectionOf), more].join('\n'))
  // As in the menu.
  const packages = [...api.filter((group) => !isSingle(group)).map((group) => ({ ...group, label: `@candlespan/${group.label}` })), { label: 'Packages with one entry point', pages: api.filter(isSingle).flatMap(({ pages }) => pages) }]
  writeIndex('/api/', 'TypeScript chart API reference', 'Browse the exported types and functions of the core of Candlespan, its framework integrations and its optional chart modules.', `Each page has all that one entry point exports, as TypeScript sees it.\n\n${packages.map(sectionOf).join('\n')}`)
}

/** Charts of the examples take the look of the site. The code of an example stays as it is, and one that has a look of its own keeps it. */
const withLook: NonNullable<Parameters<typeof buildGallery>[2]>[number] = {
  name: 'candlespan-look',
  enforce: 'pre',
  transform: (code, id) =>
    /\/main\.ts$/.test(id) && !code.includes("'@candlespan/core/theme'") ? code.replace(/(import \{[^}]*\bcreateChart\b[^}]*\} from )'@candlespan\/core'/, `$1${JSON.stringify(at('src/chart/example-core.ts'))}`) : undefined,
}

/** Each example alone, at /examples/NAME/run/. */
async function writeExamples(): Promise<void> {
  await buildGallery(at('.gallery'), undefined, [withLook])
  cpSync(at('.gallery/assets'), at(`${PUBLIC}/examples/assets`), { recursive: true })
  // What the page of the scripts looks for beside its folder.
  for (const name of ['sandbox.html', 'candlespan-monaco']) cpSync(at(`.gallery/${name}`), at(`${PUBLIC}/examples/script-editor/${name}`), { recursive: true })
  // One folder deeper than the gallery has them.
  const head = readFileSync(at('example-head.html'), 'utf8')
  for (const name of ORDER) write(`${PUBLIC}/examples/${name}/run/index.html`, readFileSync(at(`.gallery/${name}/index.html`), 'utf8').replaceAll('"../assets/', '"../../assets/').replace('</style>', `</style>\n${head}`))
}

/** As test/size.ts measures it. It stops when the core is too large, and when the README says something else. */
async function sizeOfCore(): Promise<number> {
  const { stdout } = await promisify(execFile)(process.execPath, ['test/size.ts'], { cwd: LIBRARY })
  const wrong = wrongSizes(entryPoints, stdout)
  if (wrong.length) throw new Error(wrong.join('\n'))
  return entryPoints[0]!.kilobytes
}

/** The rest of what the newest version has: the front page, the examples, and what lies at the root of the site. */
async function writeRest(): Promise<object> {
  const [coreSize] = await Promise.all([sizeOfCore(), writeExamples()])
  // Without an address the pages say "noindex", and a search engine has to be able to read that.
  // The older versions are many times the pages of the newest one, and a crawler would spend its visits on them.
  const closed = ADDRESS && OLDER_VERSIONS.map((tag) => `Disallow: /${tag}/\n`).join('')
  write(`${PUBLIC}/robots.txt`, `User-agent: *\n${closed}Allow: /\n${ADDRESS && `Sitemap: ${new URL('/sitemap-index.xml', ADDRESS)}\n`}`)
  // shortcut: a year after the last deploy it is out of date, and then any deploy makes it new.
  write(`${PUBLIC}/.well-known/security.txt`, `Contact: ${repository}/security/advisories/new\nExpires: ${new Date(Date.now() + 364 * 86_400_000).toISOString()}\nPreferred-Languages: en, pl\nPolicy: ${repository}/blob/main/SECURITY.md\n`)
  write(`${PUBLIC}/_headers`, headersText(ADDRESS, OLDER_VERSIONS))
  write(`${PUBLIC}/${KEY}.txt`, KEY)
  copyFileSync(join(LIBRARY, 'LICENSE'), at(`${PUBLIC}/LICENSE.txt`))
  const own = (path: string) => ({ name: path.split('/').at(-1)!, code: readFileSync(at(path), 'utf8') })
  const examples = examplesOf(LIBRARY, ORDER, read).map(withText)
  const market = examples.flatMap(({ files }) => files).find(({ name }) => name === 'made-up-market.ts')!
  const about = 'Search, intervals, indicators and drawing tools, each loaded in a file of its own after the first candles.'
  const files = [own('src/chart/landing.ts'), own('src/chart/frame.ts'), market]
  const frontPage = withText({ name: 'front-page', title: 'The chart of the front page', about, files, install: `npm install ${packagesOf(files).join(' ')}` })
  const articles = new Map(readdirSync(at(ARTICLES)).filter((file) => file.endsWith('.md')).map((file) => [file.replace(/\.md$/, ''), readFileSync(at(`${ARTICLES}/${file}`), 'utf8')]))
  for (const example of [...examples, frontPage]) {
    writeMarkdown(`/examples/${example.name}/`, example.heading, exampleMarkdown(example, articles.get(example.name)))
    articles.delete(example.name)
  }
  if (articles.size) throw new Error(`${ARTICLES} has a text for no example: ${[...articles.keys()].join(', ')}`)
  // Its links need the address of the site.
  if (ADDRESS) write(`${PUBLIC}/llms.txt`, llmsText({ address: ADDRESS, version, repository, guides, api, examples, older: OLDER_VERSIONS }))
  for (const [name, icon] of Object.entries(await iconsOf(readFileSync(at('favicon.svg'), 'utf8')))) writeFileSync(at(`${PUBLIC}/${name}`), icon)
  copyFileSync(at('src/pictures/social.png'), at(`${PUBLIC}/social.png`))
  return {
    ...{ coreSize, speed: speedOf(read('docs/performance.md')), examples },
    languages: languageCount(api, read('docs/theme-and-language.md')),
    frontPage,
  }
}

export async function prepare(): Promise<void> {
  for (const path of [PAGES_FOLDER, PUBLIC, DRAWN, REPORTS]) if (existsSync(at(path))) rmSync(at(path), { recursive: true })
  const without = listed('docs/*.md').filter((path) => !pages.some(({ from }) => from === path))
  if (without.length) throw new Error(`pages.ts has no page for ${without.join(', ')}${OLDER && ` of ${OLDER}`}`)
  const [rest] = await Promise.all([OLDER ? {} : writeRest(), writeReports()])
  for (const page of pages) writePage(page)
  writeIndexes()
  write(`${PUBLIC}/favicon.svg`, readFileSync(at('favicon.svg'), 'utf8'))
  write('src/facts.json', JSON.stringify({ version, base: BASE, versions, repository, released: RELEASED, guides, api, ...rest }))
}
