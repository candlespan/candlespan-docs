// What search engines and the host get to know, without a build.
import { expect, test } from 'vitest'
import { isLanguage } from '../api.ts'
import { headersText } from '../host-files.ts'

test('the host keeps hashed files for a year, and names the page of each Markdown', () => {
  const text = headersText('https://us.example', ['v0.1.0'])
  for (const folder of ['/_astro/', '/v0.1.0/_astro/', '/examples/assets/']) expect(text).toContain(`${folder}*\n  Cache-Control: public, max-age=31536000, immutable\n`)
  expect(text).toContain('/*/index.md\n  Link: <https://us.example/:splat/>; rel="canonical"\n')
  expect(headersText('', [])).not.toContain('canonical')
})

test('only the pages of translations are left out of a search', () => {
  expect(['/api/core/i18n/de/', '/api/scripts/i18n/zh-cn/', '/api/core/i18n/', '/api/core/', '/docs/theme-and-language/'].map(isLanguage)).toEqual([true, true, false, false, false])
})
