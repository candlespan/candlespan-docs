// The pages of the website from the documents: a build is not needed here.
import { existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { apiOf, languageCount } from '../api.ts'
import { lostAnchors, wrongLinks } from '../check.ts'
import { rowBelow, withApiLinks } from '../api-links.ts'
import { inOrder, withAnchors } from '../api-text.ts'
import { SEARCH } from '../ask.ts'
import { addressOf, bodyOf, withAddresses, withBreaks, withMarkdownLinks, withNamedCode, withPinned, type Source } from '../markdown.ts'
import { withText } from '../example-texts.ts'
import { examplesOf, packagesOf } from '../examples.ts'
import { exampleMarkdown, llmsText } from '../for-agents.ts'
import { structuredData } from '../structured-data.ts'
import { withOldAnchors } from '../old-anchors.ts'
import { ORDER } from '../library/examples/gallery/order.ts'
import { entryPointsOf, wrongSizes } from '../packages.ts'
import { addressIn, guidesOf, type Page } from '../pages.ts'
import { speedOf } from '../speed.ts'
import { anchorsOf } from '../library/test/helpers/documents.ts'

const root = fileURLToPath(new URL('../library/', import.meta.url))
const FILES: Record<string, string> = {
  'README.md': '# All\n\n## Start\n\nA\n\n```md\n## Real prices\n```\n\n## Real prices\n\nB\n\n## Browsers\n\nC\n',
  'docs/feed.md': '# Feed\n\n## Rules\n\nD\n',
  'docs/other.md': '# Other\n\n## Here\n',
  'examples/gallery/first-chart/': '',
}
const source: Source = { read: (path) => FILES[path]!, isThere: (path) => path in FILES, anchorsOf, repository: 'https://host/us' }
const page = (path: string, from: string, title: string, ...sections: string[]): Page => ({ path, from, title, heading: title, description: '', ...(sections.length && { sections }) })
const start = page('/docs/start/', 'README.md', 'Start', 'Start', 'Real prices')
const browsers = page('/docs/browsers/', 'README.md', 'Browsers', 'Browsers')
const feed = page('/docs/feed/', 'docs/feed.md', 'Feed')
const pages = [start, browsers, feed]

test('every page can be made from the documents of today, and every link of them leads somewhere', () => {
  const real: Source = { read: (path) => readFileSync(root + path, 'utf8'), isThere: (path) => existsSync(root + path), anchorsOf, repository: 'https://host/us' }
  const reports = globSync('api/*.md', { cwd: root })
  const entries = entryPointsOf(real.read('README.md'))
  const api = apiOf(reports, entries, real.read)
  const all = [...guidesOf(real.read), ...api].flatMap(({ pages }) => pages)
  for (const each of all) expect(withAddresses(bodyOf(each, real.read(each.from)), each, all, real).length, each.path).toBeGreaterThan(50)
  expect(new Set(all.map(({ path }) => path)).size).toBe(all.length)
  // The first package of the README, and each entry point of its table, has a page.
  expect(api[0]!.label).toBe('core')
  expect(entries.filter(({ name }) => !all.some(({ title }) => title === name))).toEqual([])
  // The columns of a table can be filled up with spaces.
  expect(entries.filter(({ about }) => about !== about.trim())).toEqual([])
  expect(speedOf(real.read('docs/performance.md')).chromium).toMatch(/^\d+/)
})

test('the front page counts English and all documented translations', () => {
  const read = (path: string) => readFileSync(root + path, 'utf8')
  const api = apiOf(globSync('api/*.md', { cwd: root }), entryPointsOf(read('README.md')), read)
  const guide = read('docs/theme-and-language.md')
  expect(languageCount(api, guide)).toBe(12)
  expect(() => languageCount([], guide)).toThrow('translation entry points')
  expect(() => languageCount(api, guide.replaceAll('@candlespan/core/i18n/fr', ''))).toThrow('translation entry points')
})

test('every guide and example has a heading and a description of its own that a search can show whole', () => {
  const read = (path: string) => readFileSync(root + path, 'utf8')
  const all = [...guidesOf(read).flatMap(({ pages }) => pages), ...examplesOf(root, ORDER, read).map(withText), withText({ name: 'front-page' })]
  for (const { heading, description, ...others } of all) {
    const title = ('pageTitle' in others && others.pageTitle) || heading
    expect(`${title} · Candlespan`.length, title).toBeLessThanOrEqual(61)
    expect(description.length, description).toBeLessThanOrEqual(160)
  }
  for (const key of ['heading', 'description'] as const) expect(new Set(all.map((each) => each[key])).size).toBe(all.length)
  expect(() => withText({ name: 'new' })).toThrow('nothing about new')
})

test('an example as Markdown has every file that its code imports, at the place where the code looks for it', () => {
  const read = (path: string) => readFileSync(root + path, 'utf8')
  for (const example of examplesOf(root, ORDER, read)) {
    const paths = example.files.map(({ name }) => name)
    for (const { name, code } of example.files) {
      // Code is whole, and a fence in it would end its block.
      expect(code, name).not.toContain('```')
      for (const [, to] of code.matchAll(/(?:from |import\(|href=|src=)['"](\.[^'"]+)['"]/g)) expect(paths, `${name} needs ${to}`).toContain(new URL(to!, `file:///${name}`).pathname.slice(1))
    }
    const text = exampleMarkdown(withText(example))
    for (const { name, code } of example.files) expect(text).toContain(`### ${name}\n\n\`\`\`${name.split('.').at(-1)}\n${code.trimEnd()}\n\`\`\``)
  }
  const [first] = examplesOf(root, ORDER, read).map(withText)
  // The name of a block of code is for the site only.
  expect(exampleMarkdown(first!, '## Why\n\n```ts title="main.ts"\nlet a\n```\n')).toContain('\n\n## Why\n\n```ts\nlet a\n```\n\n## Install\n')
  expect(exampleMarkdown(first!)).toContain(`\n## How it works\n\n${first!.story!.how}\n\n## Install\n`)
  const file = (code: string) => ({ name: 'a.ts', code })
  expect(packagesOf([file("import '@candlespan/toolbar/more'"), file("import x from '@candlespan/core/theme' // node_modules/@candlespan/scripts/dist")])).toEqual(['@candlespan/core', '@candlespan/toolbar'])
})

const site = {
  ...{ address: 'https://us.example', version: '0.1.1', repository: 'https://host/us', older: ['v0.1.0'] },
  guides: [{ label: 'Start', pages: [{ ...feed, label: 'Prices', heading: 'Connect prices', description: 'Live.' }] }],
  api: [{ label: 'core', pages: [page('/api/core/', 'api/core.md', '@candlespan/core'), page('/api/core/i18n/de/', 'api/core.md', '@candlespan/core/i18n/de')] }],
  examples: [{ name: 'drawings', heading: 'Draw', description: 'Lines.' }],
}

test('llms.txt has the version, and whole addresses of the Markdown of every guide, example and entry point', () => {
  const text = llmsText(site)
  expect(text).toMatch(/^# Candlespan\n\n> /)
  expect(text).toContain('- Version: 0.1.1.')
  expect(text).toContain('`export interface Datafeed`')
  expect(text).toContain(`\n\n## Search\n\n${SEARCH}\n\n## Start\n`)
  expect(text).toContain('## Start\n\n- [Connect prices](https://us.example/docs/feed/index.md): Live.\n')
  expect(text).toContain('## Examples\n\n- [Draw](https://us.example/examples/drawings/index.md): Lines.\n')
  expect(text.slice(text.indexOf('## API'), text.indexOf('## Optional'))).toContain('/api/core/index.md')
  expect(text.slice(text.indexOf('## Optional'))).toContain('/api/core/i18n/de/index.md')
  expect(llmsText({ ...site, older: [] })).not.toContain('Older versions')
})

test('a page tells a search engine the way to it, by the short names of the menu', () => {
  const stepsOf = (path: string) => (structuredData(path, 'The heading', site) as { itemListElement: { name: string; item: string }[] } | undefined)?.itemListElement.map(({ name, item }) => [name, item])
  expect(stepsOf('/docs/feed/')).toEqual([['Docs', 'https://us.example/docs/'], ['Prices', 'https://us.example/docs/feed/']])
  expect(stepsOf('/api/core/')).toEqual([['API reference', 'https://us.example/api/'], ['@candlespan/core', 'https://us.example/api/core/']])
  expect(stepsOf('/examples/drawings/')).toEqual([['Examples', 'https://us.example/examples/'], ['The heading', 'https://us.example/examples/drawings/']])
  for (const none of ['/docs/', '/examples/', '/404/']) expect(stepsOf(none)).toBeUndefined()
  expect(structuredData('/', 'x', site)).toMatchObject({ '@graph': [{ '@type': 'WebSite' }, { '@type': 'SoftwareSourceCode', version: '0.1.1' }] })
})

test('a page has its sections only, and no title twice', () => {
  expect(bodyOf(start, FILES['README.md']!)).toBe('A\n\n```md\n## Real prices\n```\n\n## Real prices\n\nB\n\n')
  expect(bodyOf(feed, FILES['docs/feed.md']!)).toBe('## Rules\n\nD\n')
  expect(() => bodyOf(page('/x/', 'README.md', 'X', 'Gone'), FILES['README.md']!)).toThrow('README.md has no section "Gone"')
})

test.each([
  ['../README.md#real-prices', '/docs/start/#real-prices'],
  ['../README.md#browsers', '/docs/browsers/'], // the title of that page
  ['../README.md', 'https://host/us/blob/main/README.md'], // no page has all of it
  ['#rules', '#rules'],
  ['other.md#here', 'https://host/us/blob/main/docs/other.md#here'],
  ['../examples/gallery/first-chart/', '/examples/first-chart/'],
  ['https://else.where/', 'https://else.where/'],
])('%s leads to %s', (target, address) => {
  expect(addressOf(target, feed, pages, source)).toBe(address)
})

test.each([
  ['other.md#here', 'https://host/us/blob/v0.1.0/docs/other.md#here'],
  ['../README.md#real-prices', '/v0.1.0/docs/start/#real-prices'],
  ['#rules', '#rules'],
  ['../examples/gallery/first-chart/', 'https://host/us/blob/v0.1.0/examples/gallery/first-chart/'],
])('in an older version %s leads to %s, which is of that version', (target, address) => {
  expect(addressOf(target, feed, pages, { ...source, older: 'v0.1.0' })).toBe(address)
})

test('a link to a file leads to the tag of the version, if that has the same file', () => {
  const tagOf = (path: string) => (path === 'docs/other.md' ? 'v0.1.1' : undefined)
  expect(addressOf('other.md#here', feed, pages, { ...source, tagOf })).toBe('https://host/us/blob/v0.1.1/docs/other.md#here')
  expect(addressOf('../README.md', feed, pages, { ...source, tagOf })).toBe('https://host/us/blob/main/README.md')
})

test('in Markdown a link to a document leads to its Markdown, and one to a running example or an older version stays', () => {
  const made = (text: string) => withMarkdownLinks(text, new Set(['/docs/', '/docs/feed/']), 'https://us.example')
  expect(made('[a](/docs/feed/#rules) [b](/docs/)')).toBe('[a](/docs/feed/index.md#rules) [b](/docs/index.md)')
  expect(made('[a](https://us.example/docs/feed/)')).toBe('[a](https://us.example/docs/feed/index.md)')
  for (const same of ['[a](/examples/drawings/)', '[a](/v0.1.0/docs/feed/)', '[a](#rules)', '[a](https://else.where/docs/feed/)', '`[a](/docs/feed/)`']) expect(made(same)).toBe(same)
})

test('an older version leaves out the guides that it does not have, and the newest one never', () => {
  const read = (path: string) => (path === 'docs/react.md' ? '# React\n' : (() => { throw new Error(`no ${path}`) })())
  expect(guidesOf(read, (path) => path === 'docs/react.md').map(({ label, pages }) => [label, pages.map(({ title }) => title)])).toEqual([['Frameworks', ['React']]])
  expect(() => guidesOf(read)).toThrow('no docs/')
})

test('an older version installs itself and not the newest one', () => {
  expect(withPinned("npm install @candlespan/core @candlespan/react react # two\nimport '@candlespan/core'", '0.1.0')).toBe("npm install @candlespan/core@0.1.0 @candlespan/react@0.1.0 react # two\nimport '@candlespan/core'")
})

test('a page leads to the same one of another version, or to all guides where it is gone', () => {
  const older = { version: '0.1.0', base: '/v0.1.0', paths: ['/docs/', '/docs/feed/'] }
  expect(addressIn(older, '/docs/feed/')).toBe('/v0.1.0/docs/feed/')
  expect(addressIn(older, '/docs/later/')).toBe('/v0.1.0/docs/')
  expect(addressIn({ ...older, base: '' }, '/docs/later/')).toBe('/docs/')
})

test('a link to nothing stops the build, and code stays as it is', () => {
  expect(() => withAddresses('[a](gone.md)', feed, pages, source)).toThrow('docs/feed.md: nothing is at gone.md')
  expect(() => withAddresses('[a](other.md#gone)', feed, pages, source)).toThrow('nothing is at other.md#gone')
  const code = '`[a](gone.md)`\n\n```md\n[a](gone.md)\n```\n'
  expect(withAddresses(code, feed, pages, source)).toBe(code)
})

test('a block of code has the name of its file or language', () => {
  expect(withNamedCode('The whole `src/main.ts`:\n\n```ts\na\n```\n\nSee `b.ts`.\n\n```ts\nb\n```\n')).toBe('The whole `src/main.ts`:\n\n```ts title="src/main.ts"\na\n```\n\nSee `b.ts`.\n\n```ts title="TypeScript"\nb\n```\n')
  expect(withNamedCode('Into `AGENTS.md` or `CLAUDE.md`:\n\n```md\na\n```\n')).toContain('```md title="Markdown"')
})

const TABLE = '| Package | What you import | kB | |\n|---|---|---|---|\n| `@candlespan/core` | `@candlespan/core` | 60 | Candles |\n| | [`@candlespan/core/a`, `@candlespan/core/b`](docs/a.md#x) | 4, 5 | Two |\n| `@candlespan/feed` | [`@candlespan/feed`](docs/feed.md) | 9 | Prices |\n'

test('the table of the README gives the entry points, and a size that is not true any more is found', () => {
  const entries = entryPointsOf(TABLE)
  expect(entries.map(({ name, guide, kilobytes }) => [name, guide, kilobytes])).toEqual([
    ['@candlespan/core', undefined, 60],
    ['@candlespan/core/a', 'docs/a.md#x', 4],
    ['@candlespan/core/b', 'docs/a.md#x', 5],
    ['@candlespan/feed', 'docs/feed.md', 9],
  ])
  const sizes = '@candlespan/core: 180.0 kB minified, 60.4 kB gzip\n@candlespan/core/a adds 9 kB minified, 4.9 kB gzip\n@candlespan/core/b adds 9 kB minified, 6.1 kB gzip\n'
  expect(wrongSizes(entries, sizes)).toEqual(['README.md: @candlespan/core/b has 6.1 kB, not 5', 'README.md: test/size.ts does not measure @candlespan/feed'])
})

test('the API has a page for each entry point, also for one without a row in the README', () => {
  const reports: Record<string, string> = { 'api/feed.md': '## @candlespan/feed\n\n## @candlespan/feed/zh-CN\n', 'api/core.md': '# Core\n\n## @candlespan/core\n\n## @candlespan/core/inside\n' }
  const made = apiOf(Object.keys(reports), entryPointsOf(TABLE), (path) => reports[path]!)
  expect(made.map(({ label }) => label)).toEqual(['core', 'feed'])
  expect(made.flatMap(({ pages }) => pages.map(({ path, guide, description }) => [path, guide, description]))).toEqual([
    ['/api/core/', 'docs/options.md', 'Candles.'],
    ['/api/core/inside/', 'docs/modules.md', 'For authors of modules.'],
    ['/api/feed/', 'docs/feed.md', 'Prices.'],
    ['/api/feed/zh-cn/', 'docs/feed.md', 'Belongs to @candlespan/feed.'],
  ])
})

const REPORT = `\`\`\`ts
export interface Alone {
  /**
   * One
   * two.
   *
   * Three.
   */
  a: 1;
}
/** A list. */
export const list: 1;
export { Other } from 'other'
export interface Options {
  /** Kept. */
  b: 1;
}
/** Makes it. Not like Alone. */
export function make(options: Options): Result;
export function make(): Result;
export interface Result { c: 1 }
// Not exported:
type Inner = 1;
\`\`\`
`

test('a page of the API has functions first, then the types that they name, then the rest by alphabet', () => {
  const starts = (text: string) => text.split('\n').filter((line) => /^(export|type) /.test(line)).map((line) => /^(export )?\S+ \w+/.exec(line)![0])
  expect(starts(inOrder(REPORT))).toEqual(['export function make', 'export function make', 'export interface Options', 'export interface Result', 'export interface Alone', 'export const list', 'export { Other', 'type Inner'])
  expect(inOrder(REPORT)).toContain('/** Makes it. Not like Alone. */\nexport function make(options')
  // Nothing is lost.
  expect(inOrder(REPORT).split('\n').sort()).toEqual(REPORT.split('\n').sort())
  expect([...withAnchors(REPORT).matchAll(/<h2 id="(\w+)">/g)].map(([, id]) => id)).toEqual(['make', 'Options', 'Result', 'Alone', 'list'])
})

test('below a declaration stand its guides and the types of the page that it names, and else nothing', () => {
  const names = ['Alone', 'Options', 'Result']
  const code = "/** Not Alone. */\nexport interface Options { Result?: 'Alone'; own: Options; to: Result | Other }"
  expect(rowBelow('Options', code, names, [])).toBe('\n<p class="related"><span data-pagefind-ignore>Types: <a href="#Result">Result</a></span></p>\n')
  expect(rowBelow('Alone', 'export interface Alone { a: 1 }', names, [['Rules', '/docs/feed/#rules']])).toContain('<span>Guide: <a href="/docs/feed/#rules">Rules</a></span></p>')
  expect(rowBelow('Alone', 'export interface Alone { a: 1 }', names, [])).toBe('')
  expect(withAnchors(REPORT, (name) => (name === 'list' ? [['Lists', '/docs/lists/']] : []))).toMatch(/export const list: 1;\n```\n\n<p class="related".*Lists/)
})

test('a guide leads back to the names that it explains, beside their declaration or their heading', () => {
  const guide = 'A\n\n```ts\nexport interface Datafeed {\n}\n```\n\nB\n\n## What you see, and what to do\n\nC\n'
  expect(withApiLinks(guide, 'docs/datafeed.md', anchorsOf)).toBe(guide.replace('B', 'API: [Datafeed](/api/core/#Datafeed)\n\nB').replace('to do\n', 'to do\n\nAPI: [ChartErrorCode](/api/core/#ChartErrorCode)\n'))
  expect(withApiLinks('A', 'docs/other.md', anchorsOf)).toBe('A')
  expect(() => withApiLinks('A', 'docs/options.md', anchorsOf)).toThrow('docs/options.md#options has no place')
})

test('a comment on a page of the API is broken by the page and not by its source', () => {
  expect(withAnchors(REPORT)).toContain('  /** One two.\n   *\n   * Three. */\n  a: 1;')
})

test('the name of an entry point may break after a slash, but not in a block of code, a heading or an address', () => {
  expect(withBreaks('`@candlespan/core/a-b` and [@candlespan/core](/api/@candlespan/core)')).toBe('<code>@candlespan/<wbr>core/<wbr>a-b</code> and [@candlespan/<wbr>core](/api/@candlespan/core)')
  for (const same of ['## @candlespan/core', "```ts\nimport '@candlespan/core'\n```", "`import '@candlespan/core'`"]) expect(withBreaks(same)).toBe(same)
})

test('a file that is no Markdown becomes paragraphs', () => {
  expect(bodyOf(page('/licence/', 'LICENSE', 'Licence'), '\n   1. One\n      two.\n\n   Three\n')).toBe('1\\. One two.\n\nThree\n')
})

test('the check of a built site finds a dead link, a dead anchor and a file from elsewhere', () => {
  const folder = mkdtempSync(join(tmpdir(), 'candlespan-site-'))
  try {
    mkdirSync(join(folder, 'a'))
    writeFileSync(join(folder, 'index.html'), '<a href="/a/#here">x</a><a href="/a/#gone">x</a><a href="/b/">x</a><a href="https://else.where/">x</a><script src="https://else.where/x.js"></script>')
    writeFileSync(join(folder, 'a/index.html'), '<h2 id="here">x</h2><a href="../">x</a><img src="none.webp">')
    expect(wrongLinks(folder).sort()).toEqual(['a/index.html: none.webp', 'index.html: /a/#gone', 'index.html: /b/', 'index.html: https://else.where/x.js'])
    // A link to the address of the site has to be right too.
    writeFileSync(join(folder, 'index.html'), '<link rel="canonical" href="https://us.example/"><a href="https://us.example/b/">x</a>')
    expect(wrongLinks(folder, 'https://us.example').sort()).toEqual(['a/index.html: none.webp', 'index.html: https://us.example/b/'])
  } finally {
    rmSync(folder, { recursive: true })
  }
})

test('a heading with a new name keeps its old address, and the build finds one that does not', () => {
  expect(withOldAnchors('A\n\n## Good to know\n\nB', '/docs/performance/')).toBe('A\n\n<span id="not-measured"></span>\n\n## Good to know\n\nB')
  expect(() => withOldAnchors('A', '/docs/performance/')).toThrow('has no heading "Good to know" for #not-measured')
  expect(withOldAnchors('A', '/docs/feed/')).toBe('A')
  const folder = mkdtempSync(join(tmpdir(), 'site-'))
  try {
    for (const [path, html] of [['v1/docs/a', '<h1 id="_top">A</h1><h2 id="old">x</h2><h3 class="b" id="kept">y</h3><h2 id="gone">z</h2>'], ['docs/a', '<span id="old"></span><h2 id="new">x</h2><h3 id="kept">y</h3>'], ['v1/docs/b', '<h2 id="c">c</h2>']]) {
      mkdirSync(join(folder, path!), { recursive: true })
      writeFileSync(join(folder, path!, 'index.html'), html!)
    }
    expect(lostAnchors(folder, ['v1'])).toEqual(['/docs/a/#gone'])
  } finally {
    rmSync(folder, { recursive: true })
  }
})
