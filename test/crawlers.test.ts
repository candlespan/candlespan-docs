// What search engines and the host get to know, without a build.
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { isLanguage } from '../api.ts'
import { historyOf, lastChanges, subjectsOf } from '../changes.ts'
import { headersText } from '../host-files.ts'
import { changedIn, KEY, messageOf } from '../indexnow.ts'
import type { Page } from '../pages.ts'

const page = (path: string, from: string, ...sections: string[]): Page => ({ path, from, title: path, heading: path, description: '', ...(sections.length && { sections }) })
const groups = [{ label: 'All', pages: [page('/docs/a/', 'README.md', 'A'), page('/docs/b/', 'README.md', 'B'), page('/docs/c/', 'docs/c.md')] }]
const examples = [{ name: 'draw', files: [{ name: 'draw/main.ts', code: '' }, { name: 'shared.ts', code: '' }] }]

test('a page has the date since when the site shows its text, and not that of another section of its document', () => {
  const files: Record<string, Record<string, string>> = {
    one: { 'README.md': '# R\n\n## A\n\n1\n\n## B\n\n1\n', 'examples/gallery/draw/main.ts': '1', 'examples/gallery/shared.ts': '1' },
    two: { 'README.md': '# R\n\n## A\n\n2\n\n## B\n\n1\n', 'examples/gallery/draw/main.ts': '1', 'examples/gallery/shared.ts': '1', 'docs/c.md': '# C\n\n1\n' },
    three: { 'README.md': '# R\n\nOther\n\n## A\n\n2\n\n## B\n\n1\n', 'examples/gallery/draw/main.ts': '1', 'examples/gallery/shared.ts': '2', 'docs/c.md': '# C\n\n1\n' },
  }
  const read = (commit: string, path: string) => files[commit]![path] ?? (() => { throw new Error(`no ${path}`) })()
  const changed = (older: string, newer: string) => Object.keys(files[newer]!).filter((path) => files[older]![path] !== files[newer]![path])
  const pins = [{ commit: 'three', date: '3' }, { commit: 'two', date: '2' }, { commit: 'one', date: '1' }]
  expect(lastChanges(subjectsOf(groups, examples), { pins, changed, read })).toEqual({ '/docs/a/': '2', '/docs/b/': '1', '/docs/c/': '2', '/examples/draw/': '3' })
  // Without the whole history nothing is said.
  expect(lastChanges(subjectsOf(groups, examples), { pins: [], changed, read })).toEqual({})
})

test('the checkout has the whole history that the dates need, also where the site is deployed', () => {
  expect(historyOf(fileURLToPath(new URL('..', import.meta.url))).pins.length).toBeGreaterThan(2)
})

test('the host keeps hashed files for a year, and names the page of each Markdown', () => {
  const text = headersText('https://us.example', ['v0.1.0'])
  for (const folder of ['/_astro/', '/v0.1.0/_astro/', '/examples/assets/']) expect(text).toContain(`${folder}*\n  Cache-Control: public, max-age=31536000, immutable\n`)
  expect(text).toContain('/*/index.md\n  Link: <https://us.example/:splat/>; rel="canonical"\n')
  expect(headersText('', [])).not.toContain('canonical')
})

test('only the pages of translations are left out of a search', () => {
  expect(['/api/core/i18n/de/', '/api/scripts/i18n/zh-cn/', '/api/core/i18n/', '/api/core/', '/docs/theme-and-language/'].map(isLanguage)).toEqual([true, true, false, false, false])
})

test('IndexNow gets the addresses that are new, gone or have another date, and a valid key', () => {
  const map = (...entries: [string, string?][]) => `<urlset>${entries.map(([path, date]) => `<url><loc>https://us.example${path}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`).join('')}</urlset>`
  const before = map(['/'], ['/a/', '1'], ['/b/', '1'], ['/gone/'])
  const found = changedIn(before, map(['/'], ['/a/', '2'], ['/b/', '1'], ['/new/', '2']))
  expect(found).toEqual(['/a/', '/new/', '/gone/'].map((path) => `https://us.example${path}`))
  expect(messageOf('https://us.example', found)).toEqual({ host: 'us.example', key: KEY, urlList: found })
  expect(KEY).toMatch(/^[a-zA-Z\d-]{8,128}$/)
})
