// The running charts of the framework guides, and what the pages of the examples tell somebody to try.
import { expect, test, type FrameLocator, type Locator, type Page } from '@playwright/test'

/** The files of a chart, of a framework and of its compiler. */
const CHART = /\/_astro\/(core|demo|react|vue|svelte|angular)\.[^/]+\.js$/

// The tests do not ask Google for its file.
test.beforeEach(({ context }) => context.route(/google/, (route) => route.fulfill({ contentType: 'text/javascript', body: '' })))

for (const name of ['react', 'vue', 'svelte', 'angular']) {
  test(`the guide of ${name} draws its chart with ${name}, and loads nothing of it before it is near`, async ({ page }) => {
    const wrong: string[] = []
    const loaded: string[] = []
    page.on('pageerror', (error) => void wrong.push(String(error)))
    page.on('console', (message) => message.type() === 'error' && wrong.push(message.text()))
    page.on('request', (request) => CHART.test(request.url()) && loaded.push(CHART.exec(request.url())![1]!))
    // A window so low that the chart is more than 200 pixels below it.
    await page.setViewportSize({ width: 390, height: 40 })
    await page.goto(`/docs/${name}/`, { waitUntil: 'networkidle' })
    const frame = page.locator('[data-demo]')
    expect((await frame.boundingBox())!.y).toBeGreaterThan(250)
    expect(loaded).toEqual([])
    await page.setViewportSize({ width: 1280, height: 720 })
    await expect(frame).toHaveAttribute('data-state', 'running')
    expect(loaded.sort()).toEqual(['core', 'demo', name].sort())
    await expect(frame.getByText(`Runs with @candlespan/${name}`)).toBeVisible()
    const chart = frame.getByRole('group', { name: /ACME, 5s, \d/ })
    const [handle, price] = [await chart.elementHandle(), await chart.getAttribute('aria-label')]
    await expect(chart).not.toHaveAttribute('aria-label', price!)
    // The new look goes through the framework to the same chart.
    for (const [theme, color] of [['light', 'rgb(255, 255, 255)'], ['dark', 'rgb(16, 17, 20)']] as const) {
      await page.evaluate((theme) => void (document.documentElement.dataset.theme = theme), theme)
      await expect(chart).toHaveCSS('background-color', color)
    }
    expect(await chart.evaluate((now, before) => now === before, handle)).toBe(true)
    expect(wrong).toEqual([])
  })
}

const chartIn = (example: FrameLocator) => example.getByRole('group', { name: /(ACME|ZETA), \w+, \d/ })

/** The page of an example with its chart. */
async function open(page: Page, name: string): Promise<FrameLocator> {
  await page.goto(`/examples/${name}/`)
  for (const heading of ['What to try', 'How it works', 'The code', 'Run it locally']) await expect(page.getByRole('heading', { level: 2, name: heading })).toBeVisible()
  const example = page.frameLocator('iframe')
  await expect(chartIn(example).first()).toBeVisible()
  return example
}
const legend = (example: FrameLocator, text: string | RegExp) => example.locator('[data-part^=legend]').filter({ hasText: text }).first()

test('try: the first chart shows the values of the candle under the pointer', async ({ page }) => {
  const example = await open(page, 'first-chart')
  await expect(legend(example, 'Latest')).toBeVisible()
  await chartIn(example).hover({ position: { x: 300, y: 200 } })
  await expect(legend(example, /Selected.*Open.*High.*Low.*Close/s)).toBeVisible()
})

test('try: a line that was drawn is there after a reload', async ({ page }) => {
  const example = await open(page, 'drawings')
  await example.getByRole('button', { name: 'Trend line' }).click()
  const chart = chartIn(example)
  await chart.click({ position: { x: 400, y: 250 } })
  await chart.click({ position: { x: 600, y: 150 } })
  // Off while there is no drawing.
  const hide = example.getByRole('button', { name: 'Hide all' })
  await expect(hide).toBeEnabled()
  await page.reload()
  await expect(chart).toBeVisible()
  await expect(hide).toBeEnabled()
})

test('try: an indicator from the list gets a pane', async ({ page }) => {
  const example = await open(page, 'indicators')
  await example.getByRole('button', { name: 'Indicators', exact: true }).click()
  await page.keyboard.type('RSI')
  await page.keyboard.press('Enter')
  await expect(example.getByRole('button', { name: 'Remove RSI 14' })).toBeVisible()
})

test('try: four charts share the time under the pointer and the symbol', async ({ page }) => {
  const example = await open(page, 'several-charts')
  await expect(chartIn(example)).toHaveCount(4)
  await chartIn(example).first().hover({ position: { x: 200, y: 120 } })
  await expect(example.locator('[data-part^=legend]:visible').filter({ hasText: 'Selected' }).getByText('Selected')).toHaveCount(4)
  await example.getByRole('button', { name: 'ZETA' }).click()
  await expect(example.getByRole('group', { name: /ZETA, \w+, \d/ })).toHaveCount(4)
})

test('try: the volume profile counts the bars in view', async ({ page }) => {
  const example = await open(page, 'volume-studies')
  const row = legend(example, 'POC')
  const before = await row.textContent()
  const box = (await chartIn(example).boundingBox())!
  await page.mouse.move(box.x + 300, box.y + 200)
  await page.mouse.down()
  await page.mouse.move(box.x + 700, box.y + 200, { steps: 8 })
  await page.mouse.up()
  await expect(row).not.toHaveText(before!)
})

test('try: a layout keeps its type of chart beside another one, also after a reload', async ({ page }) => {
  const example = await open(page, 'layouts')
  const type = (name: string) => example.getByRole('button', { name: `Chart type: ${name}` })
  const layouts = example.getByRole('button', { name: /^Layouts/ })
  await type('Candles').click()
  await example.getByText('Line', { exact: true }).click()
  await expect(layouts).toHaveAccessibleName('Layouts: My layout')
  await layouts.click()
  await example.getByText('New empty layout').click()
  await page.keyboard.type('Second')
  await example.getByRole('button', { name: 'Create' }).click()
  await expect(type('Candles')).toBeVisible()
  await layouts.click()
  await example.getByRole('dialog').or(example.getByRole('menu')).getByText('My layout', { exact: true }).click()
  await expect(type('Line')).toBeVisible()
  await page.reload()
  await expect(type('Line')).toBeVisible()
})

test('try: what one device changes without a connection arrives on the other one afterwards', async ({ page }) => {
  const example = await open(page, 'layouts-on-a-server')
  await expect(chartIn(example)).toHaveCount(2)
  const [first, second] = [0, 1].map((i) => example.locator('#devices > div').nth(i)) as [Locator, Locator]
  const add = async (name: string) => {
    await first.getByRole('button', { name: 'Indicators', exact: true }).click()
    await example.getByRole('menuitem', { name: new RegExp(`^${name}`) }).click()
    await page.keyboard.press('Escape')
  }
  const has = (device: Locator, name: string) => device.getByRole('button', { name: new RegExp(`^Remove ${name}`) })
  await add('SMA')
  await expect(second.getByRole('button', { name: 'Layouts: My layout' })).toBeVisible()
  await expect(has(second, 'SMA')).toBeVisible()
  await example.getByLabel('Connected to the server').uncheck()
  await first.getByRole('button', { name: /^Layouts/ }).click()
  await example.getByRole('menuitem', { name: 'Rename' }).click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('Morning')
  await page.keyboard.press('Enter')
  await add('RSI')
  await expect(first.getByRole('button', { name: /^Layouts: Morning. Not saved/ })).toBeVisible()
  await expect(second.getByRole('button', { name: 'Layouts: My layout' })).toBeVisible()
  await expect(has(second, 'RSI')).toHaveCount(0)
  await example.getByLabel('Connected to the server').check()
  await expect(second.getByRole('button', { name: 'Layouts: Morning' })).toBeVisible()
  await expect(has(second, 'RSI')).toBeVisible()
})

for (const [path, anchor] of [['/docs/first-chart/', '#quick-start'], ['/docs/react/', '#run-the-complete-example']] as const) {
  test(`above the chart of ${path} stands what it shows, and a link to the code that is pasted first`, async ({ page }) => {
    await page.goto(path)
    const link = page.getByRole('main').getByRole('link', { name: 'Jump to the minimal example' })
    await expect(page.getByText('Preview with volume')).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(`${path}${anchor}`)
    await expect(page.locator(anchor)).toBeInViewport()
  })
}

test('beside an example stand the ways to its code and to its commands', async ({ page }) => {
  await page.goto('/examples/drawings/')
  const ways = page.locator('figcaption')
  for (const [name, heading] of [['Full source', 'The code'], ['Run it locally', 'Run it locally']] as const) {
    await ways.getByRole('link', { name }).click()
    await expect(page.getByRole('heading', { level: 2, name: heading })).toBeInViewport()
  }
  await expect(ways.getByRole('link', { name: 'Open alone' })).toHaveAttribute('href', '/examples/drawings/run/')
  await expect(page.getByText('Excerpt from drawings/main.ts')).toBeVisible()
})

test('an example, its guide and its page of the API lead to each other', async ({ page }) => {
  await page.goto('/examples/drawings/')
  const main = page.getByRole('main')
  await main.getByRole('link', { name: '@candlespan/drawings', exact: true }).click()
  await expect(page).toHaveURL('/api/drawings/')
  await main.locator('a[href="/examples/drawings/"]').click()
  await main.locator('a[href="/docs/drawings/"]').click()
  await expect(page).toHaveURL('/docs/drawings/')
  // The picture at the top, and the link at the end.
  for (const name of [/Opens the running example/, 'Drawings']) {
    await page.goto('/docs/drawings/')
    await main.getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL('/examples/drawings/')
  }
})

test('a declaration leads to its guide and to a type that it names, and the guide leads back', async ({ page }) => {
  await page.goto('/api/core/#Datafeed')
  const row = page.locator('.related').filter({ has: page.locator('a[href="/docs/datafeed/#rules"]') })
  await row.getByRole('link', { name: 'BarsRequest' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'BarsRequest' })).toBeInViewport()
  await row.getByRole('link', { name: 'Gaps and reconnects' }).click()
  await expect(page).toHaveURL('/docs/datafeed/#gaps')
  await page.getByRole('main').locator('a[href="/api/core/#Datafeed"]').click()
  await expect(page.getByRole('heading', { level: 2, name: 'Datafeed', exact: true })).toBeInViewport()
})
