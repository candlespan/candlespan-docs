// What the search finds first: the page that explains a name, before those that only use it.
import { expect, test, type Page } from '@playwright/test'

// The tests do not ask Google for its file.
test.beforeEach(({ context }) => context.route(/google/, (route) => route.fulfill({ contentType: 'text/javascript', body: '' })))

/** The addresses of the pages that are found, the first five, and a link to a part of one of them. */
async function search(page: Page, text: string) {
  await page.goto('/docs/')
  await page.getByRole('button', { name: 'Search docs' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('Search docs').fill(text)
  await expect(dialog.getByText(new RegExp(`^\\d+ results? for ${text}$`))).toBeVisible()
  const titles = dialog.locator('.pagefind-ui__result-inner > .pagefind-ui__result-title a')
  await expect(titles.first()).toBeVisible()
  // Each result loads by itself, and has no title until then.
  await expect(dialog.locator('.pagefind-ui__result').filter({ hasNot: page.locator('.pagefind-ui__result-title a') })).toHaveCount(0)
  return { pages: await titles.evaluateAll((all) => all.map((each) => each.getAttribute('href')!)), part: (address: string) => dialog.locator(`a[href="${address}"]`) }
}

for (const [name, first, part] of [
  ['ChartOptions', ['/api/core/'], '/api/core/#ChartOptions'],
  ['createChart', ['/api/core/'], '/api/core/#createChart'],
  // The guide has this name too.
  ['Datafeed', ['/docs/datafeed/', '/api/core/'], '/api/core/#Datafeed'],
  ['webgl-unavailable', ['/docs/options/', '/docs/datafeed/'], '/docs/options/#errors'],
  ['invalid-data', ['/docs/options/', '/docs/datafeed/'], '/docs/options/#errors'],
] as const) {
  test(`search: ${name} leads to what explains it`, async ({ page }) => {
    const found = await search(page, name)
    expect(found.pages.slice(0, first.length)).toEqual(first)
    await expect(found.part(part)).toBeVisible()
    // The names that the search has besides the text are not shown.
    await expect(page.locator('.pagefind-ui__result-tags:visible')).toHaveCount(0)
  })
}

test('search: a plain word leads to its guide first', async ({ page }) => {
  for (const word of ['drawings', 'indicators', 'alerts', 'layouts', 'saving']) expect((await search(page, word)).pages[0], word).toBe(`/docs/${word}/`)
  // Two guides have it in their name.
  expect((await search(page, 'volume')).pages.slice(0, 2).sort()).toEqual(['/docs/volume-studies/', '/docs/volume/'])
})

test('search: the words CSP, SSR and migration lead to the sections about them', async ({ page }) => {
  expect((await search(page, 'CSP')).pages[0]).toBe('/docs/embedding/')
  const frameworks = ['/docs/angular/', '/docs/react/', '/docs/svelte/', '/docs/vue/']
  expect((await search(page, 'SSR')).pages.filter((path) => frameworks.includes(path)).sort()).toEqual(frameworks)
  // The changelog has the word in its heading.
  expect((await search(page, 'migration')).pages.slice(0, 2)).toContain('/docs/feed-adapter/')
})
