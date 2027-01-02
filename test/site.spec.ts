// The built site in a browser: its chart, what is there without it, and what every page has to keep.
import { globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import type axe from 'axe-core'
import { CONTAINER } from '../analytics.ts'
import { ADDRESS, OLDER_VERSIONS, RELEASED } from '../release.ts'

const AXE = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const PATHS = ['/', '/docs/', '/docs/first-chart/', '/docs/datafeed/', '/docs/packages/', '/docs/frameworks/', '/docs/react/', '/docs/vue/', '/docs/svelte/', '/docs/angular/', '/licence/', '/privacy/', '/api/', '/api/core/', '/examples/', '/examples/csv-candlestick-chart/', '/examples/indicators/', '/examples/several-charts/', '/examples/websocket-reconnect/', '/examples/script-editor/', '/not/there/', ...OLDER_VERSIONS.flatMap((tag) => ['docs', 'docs/first-chart', 'api/core', 'changelog'].map((path) => `/${tag}/${path}/`))]
const PHONE = { width: 390, height: 844 }

const frame = (page: Page) => page.locator('[data-demo]')
const running = (page: Page) => expect(frame(page)).toHaveAttribute('data-state', 'running')
const picture = (page: Page) => frame(page).locator('.shot:visible')
/** How far the page has moved by itself. Only Chromium tells. */
const shiftOf = (page: Page) => page.evaluate(() => new Promise<number>((resolve) => new PerformanceObserver((list) => resolve(list.getEntries().reduce((sum, each) => sum + (each as unknown as { value: number }).value, 0))).observe({ type: 'layout-shift', buffered: true }) ?? setTimeout(() => resolve(0), 500)))

// The tests do not ask Google for its file.
test.beforeEach(({ context }) => context.route(/google/, (route) => route.fulfill({ contentType: 'text/javascript', body: '' })))

test('the chart comes in place of its picture, with a price, and nothing moves', async ({ page, browserName }) => {
  const wrong: string[] = []
  page.on('pageerror', (error) => void wrong.push(String(error)))
  // On a fast machine the chart would be there before the first look.
  let goOn = () => {}
  const seen = new Promise<void>((resolve) => (goOn = resolve))
  await page.route(/\/_astro\/landing\.[^/]+\.js$/, async (route) => {
    await seen
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(picture(page)).toHaveCount(1)
  const before = await frame(page).boundingBox()
  goOn()
  await running(page)
  await expect(frame(page).getByRole('group', { name: /ACME, 15s, \d/ })).toBeVisible()
  await expect(picture(page)).toHaveCount(0)
  expect(await frame(page).boundingBox()).toEqual(before)
  expect(wrong).toEqual([])
  if (browserName !== 'chromium') return
  expect(await shiftOf(page)).toBeLessThan(0.02)
})

test('the market sleeps out of sight, and the bars that it missed are there afterwards', async ({ page }) => {
  await page.goto('/')
  await running(page)
  const price = () => frame(page).getByRole('group', { name: /ACME, 15s/ }).getAttribute('aria-label')
  const first = await price()
  await expect.poll(price).not.toBe(first)
  await page.locator('.site-end').scrollIntoViewIfNeeded()
  await expect(frame(page)).not.toBeInViewport()
  // Asleep as soon as two looks with a longer time between them than its steps have are the same.
  await expect.poll(async () => {
    const one = await price()
    await page.waitForTimeout(1500)
    return (await price()) === one
  }).toBe(true)
  const asleep = await price()
  await frame(page).scrollIntoViewIfNeeded()
  await expect.poll(price).not.toBe(asleep)
  await expect(frame(page).getByText('Not live')).toHaveCount(0)
})

test('when the chart does not load the picture stays, the page says why, and nothing moves', async ({ page, browserName }) => {
  await page.route(/\/_astro\/landing\.[^/]+\.js$/, (route) => route.abort())
  await page.goto('/')
  await expect(page.getByText('The interactive chart could not be loaded.')).toBeVisible()
  await expect(picture(page)).toHaveCount(1)
  await expect(page.getByText('Drag to pan')).toBeHidden()
  await expect(page.locator('[data-chart-type]:visible')).toHaveCount(0)
  if (browserName === 'chromium') expect(await shiftOf(page)).toBeLessThan(0.02)
})

test('the page asks early for the picture that it shows, for the look and the size', async ({ page, browserName }) => {
  // The chart would take the place of the picture, at times before the first look.
  await page.route(/\/_astro\/landing\.[^/]+\.js$/, (route) => route.abort())
  const early = page.locator('link[rel=preload][as=image]')
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const [size, name] of [[PHONE, `landing-small-${colorScheme}`], [{ width: 1280, height: 720 }, `landing-${colorScheme}`]] as const) {
      await page.emulateMedia({ colorScheme })
      await page.setViewportSize(size)
      await page.goto('/')
      const shown = picture(page).locator('img')
      await expect(shown).toHaveJSProperty('complete', true)
      const file = new URL(await shown.evaluate((image: HTMLImageElement) => image.currentSrc)).pathname
      expect(file).toContain(`/${name}.`)
      // Safari would load it twice.
      if (browserName === 'webkit') await expect(early).toHaveCount(0)
      else await expect(early).toHaveAttribute('href', file)
    }
  }
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('there is the picture, the text, and all the code of an example', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('noscript .failed')).toContainText('Enable JavaScript for the interactive chart.')
    await expect(page.locator('noscript .failed')).toBeVisible()
    await expect(picture(page)).toHaveCount(1)
    await expect(page.locator('[data-chart-type]:visible')).toHaveCount(0)
    if (RELEASED) await expect(page.locator('.install code')).toHaveText('npm install @candlespan/core')
    await expect(page.locator('.starters pre:visible')).toHaveCount(5)
    await expect(page.getByRole('button', { name: /theme|Search/ })).toHaveCount(0)
    await page.goto('/examples/first-chart/')
    for (const text of ['modules: [volume()]', '<title>A first chart</title>', 'export function createMarket']) await expect(page.locator('.files').getByText(text).first()).toBeVisible()
  })
})

test('the theme follows the system, then the button, also on the next page, and the chart keeps its place', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await running(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await frame(page).getByRole('button', { name: '1m', exact: true }).click()
  const chart = frame(page).getByRole('group', { name: /ACME, 1m, \d/ })
  await expect(chart).toBeVisible()
  await page.getByRole('button', { name: 'Use the dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(chart).toBeVisible()
  await page.goto('/docs/datafeed/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('a running example takes the look of the site, and keeps its place in time', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/examples/by-code/')
  const example = page.frameLocator('iframe')
  const root = example.locator('html')
  await expect(root).toHaveAttribute('data-theme', 'light')
  await expect(example.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  const sight = example.locator('#sight')
  await expect(sight).not.toBeEmpty()
  const first = await sight.textContent()
  await example.getByRole('button', { name: 'Year' }).click()
  await expect(sight).not.toHaveText(first!)
  const chart = example.locator('#chart [role=group]').first()
  await expect(chart).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  const [handle, text] = [await chart.elementHandle(), await sight.textContent()]
  await page.getByRole('button', { name: 'Use the dark theme' }).click()
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await expect(chart).toHaveCSS('background-color', 'rgb(16, 17, 20)')
  await expect(sight).toHaveText(text!)
  expect(await chart.evaluate((now, before) => now === before, handle)).toBe(true)
})

test('search finds a guide by a name in its code', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Search docs' }).click()
  await page.getByRole('searchbox').or(page.getByPlaceholder('Search docs')).first().fill('onReconnect')
  await expect(page.getByRole('dialog').getByRole('link', { name: /Datafeed|Live|Rules/ }).first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('copy keeps the install command and the plain TypeScript excerpt separate', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium lets a test read the clipboard')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
  if (RELEASED) {
    await page.locator('.install').getByRole('button', { name: /copy/i }).click()
    await expect.poll(clipboard).toBe('npm install @candlespan/core')
  }
  await page.locator('.starters').getByRole('button', { name: /copy/i }).click()
  await expect.poll(clipboard).toBe(`import { createChart } from '@candlespan/core'

const box = document.getElementById('chart')!
createChart(box, {
  symbol: 'DEMO',
  interval: '1m',
  datafeed,
})`)
})

test('chart types change in place and the phone shows the command and price label immediately', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  if (CONTAINER) await page.getByRole('button', { name: 'No', exact: true }).click()
  await running(page)
  if (RELEASED) {
    await expect(page.locator('.install')).toBeInViewport({ ratio: 1 })
    expect(await page.locator('.install pre').evaluate((box) => box.scrollWidth - box.clientWidth)).toBe(0)
  }
  await expect(frame(page).getByText('Simulated prices')).toBeInViewport({ ratio: 1 })
  const types = frame(page).getByRole('group', { name: 'Chart type', exact: true })
  const chart = frame(page).getByRole('group', { name: /ACME, 15s, \d/ })
  const element = await chart.elementHandle()
  await expect(types).toBeInViewport({ ratio: 1 })
  // Reduced motion still allows every chart interaction, with the feed paused until requested.
  const resume = frame(page).getByRole('button', { name: 'Resume simulated prices' })
  await expect(resume).toBeVisible()
  const first = await chart.getAttribute('aria-label')
  await page.waitForTimeout(1000)
  await expect(chart).toHaveAttribute('aria-label', first!)
  await resume.press('Enter')
  await expect(chart).not.toHaveAttribute('aria-label', first!)
  await frame(page).getByRole('button', { name: 'Pause simulated prices' }).press('Enter')
  await expect(resume).toBeVisible()
  for (const name of ['Line', 'Area', 'Bars', 'Candles']) {
    await types.getByRole('button', { name, exact: true }).press('Enter')
    await expect(types.getByRole('button', { pressed: true })).toHaveText(name)
    expect(await chart.evaluate((current, original) => current === original, element)).toBe(true)
  }
})

test('each starter shows the matching package and guide by keyboard', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/')
  const starters = page.locator('.starters')
  const active = starters.getByRole('tabpanel')
  await starters.getByRole('tab', { name: 'TypeScript' }).focus()
  for (const name of ['core', 'react', 'vue', 'svelte', 'angular']) {
    if (name !== 'core') await page.keyboard.press('ArrowRight')
    await expect(active).toContainText(`@candlespan/${name}`)
    await expect(active.getByRole('link')).toHaveAttribute('href', `/docs/${name === 'core' ? 'first-chart' : name}/`)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.width)
  }
})

test('on a phone the menus open and close by key, and each leads on', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/docs/first-chart/')
  await page.getByRole('button', { name: 'Guides' }).press('Enter')
  const guides = page.getByRole('navigation', { name: 'Guides' })
  await expect(guides).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guides).toBeHidden()
  await page.getByRole('button', { name: 'Menu' }).press('Enter')
  await page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Examples' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Interactive candlestick chart examples' })).toBeVisible()
})

test('the menu has the guides in groups that open, and beside the API its packages', async ({ page }) => {
  await page.goto('/docs/volume/')
  const guides = page.getByRole('navigation', { name: 'Guides' })
  await expect(guides.getByRole('link', { name: 'Volume', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(guides.getByRole('link', { name: 'Layouts' })).toBeHidden()
  await guides.getByText('Keep a workspace').click()
  await expect(guides.getByRole('link', { name: 'Layouts' })).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'Next · Indicators' })).toBeVisible()
  await page.goto('/changelog/')
  await expect(page.getByRole('main').getByRole('link', { name: /^Next/ })).toHaveCount(0)
  await page.goto('/api/indicators/volume/')
  const packages = page.getByRole('navigation', { name: 'Packages' })
  await expect(packages.getByRole('link', { name: 'indicators/volume', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(packages.getByRole('link', { name: 'Layouts' })).toHaveCount(0)
  await page.locator('.outline').getByRole('link', { name: 'VolumeSettings' }).click()
  await expect(page.getByRole('heading', { name: 'VolumeSettings' })).toBeInViewport()
  await expect(page.getByRole('main').getByRole('link', { name: 'Volume' }).first()).toHaveAttribute('href', /^\/docs\/volume\//)
})

test('a page of the API says what each field is for, and begins with its functions', async ({ page }) => {
  await page.goto('/api/core/')
  await expect(page.locator('main h2').first()).toHaveText('createChart')
  await expect(page.locator('.outline a').nth(1)).toHaveText('createChart')
  await expect(page.locator('main').getByText('CSS pixels per bar. Told when the zoom has rested for 300 ms.')).toBeVisible()
  // A field stands to the right of its type, also where lines are broken.
  const leftOf = (text: string) => page.locator('#ChartOptions + .expressive-code, :has(> #ChartOptions) + .expressive-code').getByText(text).first().evaluate((each) => each.getBoundingClientRect().left)
  expect(await leftOf('symbol: string')).toBeGreaterThan((await leftOf('export')) + 5)
  // The breaks are no part of a name.
  await page.setViewportSize(PHONE)
  await page.goto('/docs/packages/')
  await expect(page.getByRole('cell', { name: '@candlespan/indicators/volume-studies' })).toBeVisible()
})

test('an address without a page leads on', async ({ page }) => {
  expect((await page.goto('/docs/not-there/'))!.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No page is here')
  await page.getByRole('main').getByRole('link', { name: 'Documentation' }).click()
  await expect(page).toHaveURL(/\/docs\/$/)
})

test('the links of the menu, the footer and the demo are large enough to tap', async ({ page }) => {
  await page.goto('/')
  for (const size of [page.viewportSize()!, PHONE]) {
    await page.setViewportSize(size)
    const small = await page.locator('.global a:visible, .foot :is(a, button):visible, figcaption .forward:visible').evaluateAll((all) => all.map((each) => ({ name: each.textContent, box: each.getBoundingClientRect() })).filter(({ box }) => box.width < 24 || box.height < 24).map(({ name }) => name))
    expect(small, `${size.width} px`).toEqual([])
  }
})

test('security.txt says where to report a vulnerability, and is not out of date', async ({ request }) => {
  const answer = await request.get('/.well-known/security.txt')
  expect(answer.status()).toBe(200)
  const text = await answer.text()
  expect(text).toContain('Contact: https://github.com/candlespan/candlespan/security/advisories/new\n')
  const days = (Date.parse(/^Expires: (.+)$/m.exec(text)![1]!) - Date.now()) / 86_400_000
  expect(days).toBeGreaterThan(0)
  expect(days).toBeLessThan(365)
})

test('the address in the changelog of 0.1.7 leads to the guide of TradingView-style datafeeds', async ({ page }) => {
  await page.goto('/docs/tradingview/')
  await expect(page).toHaveURL(/\/docs\/feed-adapter\/$/)
})

test('search engines find the site only at its own address', async ({ page, request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  const sitemap = (await request.get('/sitemap-index.xml')).status()
  await page.goto('/docs/react/')
  const [hidden, canonical] = [page.locator('meta[name=robots][content=noindex]'), page.locator('link[rel=canonical]')]
  if (ADDRESS) {
    await expect(hidden).toHaveCount(0)
    await expect(canonical).toHaveAttribute('href', `${ADDRESS}/docs/react/`)
    expect([robots, sitemap]).toEqual([`User-agent: *\n${OLDER_VERSIONS.map((tag) => `Disallow: /${tag}/\n`).join('')}Allow: /\nSitemap: ${ADDRESS}/sitemap-index.xml\n`, 200])
  } else {
    await expect(hidden).toHaveCount(1)
    await expect(canonical).toHaveCount(0)
    expect([robots, sitemap]).toEqual(['User-agent: *\nAllow: /\n', 404])
  }
  await page.goto('/not/there/')
  await expect(hidden).toHaveCount(1)
})

const DESCRIBED = [
  ['/', 'Candlespan · Open source WebGL candlestick & stock charts', 'Trading charts for your data.', undefined],
  ['/docs/', 'Candlestick chart documentation · Candlespan', 'Candlestick chart documentation', undefined],
  ['/docs/drawings/', 'Candlestick chart drawing tools · Candlespan', 'Candlestick chart drawing tools', ['Docs', 'Drawings']],
  ['/docs/packages/', 'Chart packages and their bundle sizes · Candlespan', 'Chart packages and their bundle sizes', ['Docs', 'Packages']],
  ['/api/core/', '@candlespan/core API reference · Candlespan', '@candlespan/core API reference', ['API reference', 'core']],
  ['/examples/', 'Interactive candlestick chart examples · Candlespan', 'Interactive candlestick chart examples', undefined],
  ['/examples/drawings/', 'Save trend lines and Fibonacci drawings · Candlespan', 'Save trend lines and Fibonacci drawings', ['Examples', 'Save trend lines and Fibonacci drawings']],
] as const
/** What the page has at an address of its own site. */
const local = (address: string) => address.replace(ADDRESS, '')
const jsonOf = (page: Page) => page.locator('script[type="application/ld+json"]').evaluateAll((all) => all.map((each) => JSON.parse(each.textContent!)))

test('each kind of page says what it is to a search engine and to a site that links to it', async ({ page, request }) => {
  test.skip(!ADDRESS, 'has no address')
  for (const [path, title, heading, way] of DESCRIBED) {
    await page.goto(path)
    const tag = (name: string) => page.locator(`meta[property="${name}"], meta[name="${name}"]`).getAttribute('content')
    await expect(page).toHaveTitle(title)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    const description = await tag('description')
    expect(description!.length, path).toBeGreaterThan(50)
    expect(description!.length, path).toBeLessThanOrEqual(160)
    expect(await tag('og:description')).toBe(description)
    expect(title).toContain(await tag('og:title'))
    expect(await tag('og:url')).toBe(`${ADDRESS}${path}`)
    expect(await tag('twitter:card')).toBe('summary_large_image')
    expect((await tag('og:image:alt'))!.length).toBeGreaterThan(20)
    const size = await page.evaluate(async (src) => {
      const image = Object.assign(new Image(), { src })
      await image.decode()
      return [image.naturalWidth, image.naturalHeight]
    }, local((await tag('og:image'))!))
    expect(size).toEqual([1200, 630])
    const [data, ...others] = await jsonOf(page)
    expect(others).toEqual([])
    expect(data?.itemListElement?.map(({ name }: { name: string }) => name)).toEqual(way)
    if (path === '/') expect(data['@graph'].map((each: { '@type': string }) => each['@type'])).toEqual(['WebSite', 'SoftwareSourceCode'])
    for (const [address] of JSON.stringify(data ?? '').matchAll(new RegExp(`${ADDRESS}[^"]*`, 'g'))) expect((await request.get(local(address))).status(), address).toBe(200)
  }
})

test('every page has a title and a description of its own', () => {
  const folder = join(import.meta.dirname, '../dist')
  const files = globSync('**/index.html', { cwd: folder }).filter((file) => !/^v\d|\/run\/|candlespan-monaco|^docs\/tradingview\//.test(file))
  expect(files.length).toBeGreaterThan(100)
  const texts = files.map((file) => {
    const html = readFileSync(join(folder, file), 'utf8')
    const [title, description] = [/<title>(.*?)<\/title>/, /<meta name="description" content="(.*?)"/].map((pattern) => pattern.exec(html)?.[1] ?? '')
    expect(description!.length, file).toBeGreaterThan(50)
    return [title, description]
  })
  for (const i of [0, 1]) expect(new Set(texts.map((each) => each[i])).size).toBe(files.length)
})

test('llms.txt leads to Markdown that is there, and each example has its files in it', async ({ page, request }) => {
  test.skip(!ADDRESS, 'has no address')
  const text = await (await request.get('/llms.txt')).text()
  const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(([, to]) => to!)
  expect(links.length).toBeGreaterThan(100)
  for (const each of links) {
    expect(each.startsWith(`${ADDRESS}/`), each).toBe(true)
    expect((await request.get(local(each))).status(), each).toBe(200)
  }
  await page.goto('/examples/several-charts/')
  const markdown = page.getByRole('link', { name: 'Markdown of this page' })
  await expect(markdown).toHaveAttribute('href', '/examples/several-charts/index.md')
  const example = await (await request.get('/examples/several-charts/index.md')).text()
  for (const part of ['# Sync crosshairs across candlestick charts', 'npm install @candlespan/core ', '- `several-charts/main.ts`', '- `made-up-market.ts`', 'export function createMarket']) expect(example).toContain(part)
})

test('nothing comes from Google before a yes, and a no is kept', async ({ page }) => {
  test.skip(!CONTAINER, 'has no ID yet')
  let loaded = 0
  page.on('request', (request) => request.url() === CONTAINER && loaded++)
  // What Google's script would find: 'js' starts it.
  const calls = () => page.evaluate(() => (window as unknown as { dataLayer: IArguments[] }).dataLayer.map((each) => [each[0], each[1], each[2]?.analytics_storage].filter((part) => typeof part === 'string').join(' ')))
  const [idle, started] = [['consent default denied'], ['consent default denied', 'consent update granted', 'js']]
  await page.goto('/docs/')
  expect(await calls()).toEqual(idle)
  const question = page.getByRole('region', { name: 'May we count your visit?' })
  await question.getByRole('button', { name: 'No' }).click()
  await page.reload()
  await expect(question).toBeHidden()
  expect(await calls()).toEqual(idle)
  expect(loaded).toBe(0)
  await page.getByRole('button', { name: 'Cookies' }).click()
  await question.getByRole('button', { name: 'Yes' }).click()
  expect(await calls()).toEqual(started)
  await expect.poll(() => loaded).toBe(1)
  await page.goto('/')
  await expect(question).toBeHidden()
  expect(await calls()).toEqual(started)
  await expect.poll(() => loaded).toBe(2)
  // Taken back: its cookies go, also the one that Google's script writes as its page ends, and it does not start any more.
  await page.evaluate(() => addEventListener('pagehide', () => void (document.cookie = `_ga_TEST=1; path=/; domain=${location.hostname}`)))
  await page.getByRole('button', { name: 'Cookies' }).click()
  await expect(question.getByRole('button', { name: 'No' })).toBeFocused()
  await Promise.all([page.waitForEvent('load'), question.getByRole('button', { name: 'No' }).click()])
  await expect(question).toBeHidden()
  expect(await page.evaluate(() => document.cookie)).not.toContain('_ga')
  expect(await calls()).toEqual(idle)
  // An old answer does not count.
  await page.evaluate(() => localStorage.setItem('candlespan-analytics', `yes ${Date.now() - 181 * 86_400_000}`))
  await page.reload()
  await expect(question).toBeVisible()
  expect(await calls()).toEqual(idle)
  expect(loaded).toBe(2)
})

for (const tag of OLDER_VERSIONS) {
  const number = tag.slice(1)

  test(`${tag} says that it is older, and its notice and its list lead to the same page of another version`, async ({ page }) => {
    await page.goto(`/${tag}/`)
    await expect(page).toHaveURL(`/${tag}/docs/`)
    await page.getByRole('main').getByRole('link', { name: 'React', exact: true }).click()
    await expect(page).toHaveURL(`/${tag}/docs/react/`)
    const notice = page.getByRole('note').filter({ hasText: 'older version' })
    await expect(notice).toContainText(`the documentation of ${number}, an older version`)
    await notice.getByRole('link', { name: /^This page in / }).click()
    await expect(page).toHaveURL('/docs/react/')
    await expect(notice).toHaveCount(0)

    // By key alone, there and back.
    const button = page.getByRole('button', { name: /^Version / })
    const list = page.getByRole('navigation', { name: 'Versions' })
    await button.press('Enter')
    await expect(list).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(list).toBeHidden()
    await expect(button).toBeFocused()
    await button.press('Enter')
    await list.getByRole('link', { name: number, exact: true }).press('Enter')
    await expect(page).toHaveURL(`/${tag}/docs/react/`)
    await expect(button).toHaveText(`Version ${number}`)
    await button.press('Enter')
    await expect(list.locator('[aria-current]')).toHaveText(number)
  })

  test(`the list of versions of ${tag} fits a phone, below its button`, async ({ page }) => {
    await page.setViewportSize(PHONE)
    await page.goto(`/${tag}/api/core/`)
    const button = page.getByRole('button', { name: /^Version / })
    await button.click()
    const list = page.getByRole('navigation', { name: 'Versions' })
    await expect(list).toBeInViewport({ ratio: 1 })
    // Firefox gives 43.99997 for 44 at some places of the page.
    for (const each of [button, ...(await list.getByRole('link').all())]) expect(Number((await each.boundingBox())!.height.toFixed(2))).toBeGreaterThanOrEqual(44)
    await list.getByRole('link', { name: /newest/ }).click()
    await expect(page).toHaveURL('/api/core/')
  })

  test(`every page of ${tag} is noindex, has no canonical address, and leads only to its version or outside`, () => {
    const folder = join(import.meta.dirname, '../dist', tag)
    const files = globSync('**/*.html', { cwd: folder })
    expect(files.length).toBeGreaterThan(50)
    for (const file of files) {
      const html = readFileSync(join(folder, file), 'utf8')
      expect(html, file).toMatch(/<meta name="robots" content="noindex"/)
      if (file === 'index.html') continue // only leads on to its guides
      for (const none of ['rel="canonical"', 'application/ld+json', 'og:image']) expect(html, file).not.toContain(none)
      const own = html.replace(/<p class="older".*?<\/p>|<nav [^>]*id="versions".*?<\/nav>/gs, '')
      const others = [...own.matchAll(/\s(?:href|src|srcset)="(\/[^"]*)"/g)].map(([, to]) => to!).filter((to) => !to.startsWith(`/${tag}/`) && to !== '/privacy/') // about the whole site
      expect(others, file).toEqual([])
    }
  })

  test(`neither the sitemap nor the search of the newest version has ${tag}, and that has a search of its own`, async ({ page, request }) => {
    if (ADDRESS) expect(await (await request.get('/sitemap-0.xml')).text()).not.toContain(tag)
    for (const none of ['sitemap-index.xml', 'llms.txt', 'docs/index.md']) expect((await request.get(`/${tag}/${none}`)).status(), none).toBe(404)
    for (const [start, own] of [['/docs/', /^\/(?!v\d)/], [`/${tag}/docs/`, new RegExp(`^/${tag}/`)]] as const) {
      await page.goto(start)
      await page.getByRole('button', { name: 'Search docs' }).click()
      await page.getByPlaceholder('Search docs').first().fill('onReconnect')
      const found = page.getByRole('dialog').getByRole('link')
      await expect(found.first()).toBeVisible()
      for (const each of await found.all()) expect(await each.getAttribute('href')).toMatch(own)
    }
  })
}

for (const path of PATHS) {
  test(`${path} fits a phone, asks nobody else, and has no serious error of accessibility`, async ({ page, baseURL }) => {
    const others: string[] = []
    page.on('request', (request) => !request.url().startsWith(baseURL!) && !/^(data|blob):/.test(request.url()) && others.push(request.url()))
    // Check the compact chart controls with axe at their actual phone size.
    if (path === '/') await page.setViewportSize(PHONE)
    await page.goto(path)
    if (await frame(page).count()) await running(page)
    // A block of code that scrolls can be reached by key as soon as the page has a free moment.
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('pre')].filter((pre) => pre.scrollWidth > pre.clientWidth && !pre.hasAttribute('tabindex')).length)).toBe(0)
    await page.addScriptTag({ path: AXE })
    for (const theme of ['dark', 'light']) {
      await page.evaluate((theme) => void (document.documentElement.dataset.theme = theme), theme)
      const found = await page.evaluate(async () => {
        // The chart has tests of its own, and an example is a page of its own.
        const { violations } = await (window as unknown as { axe: typeof axe }).axe.run({ exclude: ['.chart', 'iframe'] })
        return violations.filter(({ impact }) => impact === 'serious' || impact === 'critical').flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target}`))
      })
      expect(found, theme).toEqual([])
    }
    await page.setViewportSize(PHONE)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(PHONE.width)
    expect(others).toEqual([])
  })
}

test('the example with the scripts finds its sandbox and its editor', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/examples/script-editor/run/')
  await expect(page.frameLocator('[data-part=monaco]').locator('.monaco-editor').first()).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Add to chart' }).click()
  await expect(page.locator('[data-part=legend-row]').filter({ hasText: 'Trend' })).toHaveText(/\d\.\d\d(, late)?$/, { timeout: 40_000 })
})
