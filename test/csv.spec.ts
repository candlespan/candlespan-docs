// The page about CSV files: its chart runs, its article fits what the chart says, and the guides lead to it.
import { expect, test } from '@playwright/test'

const PAGE = '/examples/csv-candlestick-chart/'

// The tests do not ask Google for its file.
test.beforeEach(({ context }) => context.route(/google/, (route) => route.fulfill({ contentType: 'text/javascript', body: '' })))

test('the row that the article explains is the one of the running example', async ({ page, request }) => {
  await page.goto(PAGE)
  await expect(page).toHaveTitle('Build a candlestick chart from a CSV file · Candlespan')
  const example = page.frameLocator('iframe')
  await expect(example.getByRole('group', { name: /^My file, 1m, 101\.00, Not live/ })).toBeVisible()
  const sample = await example.getByRole('textbox', { name: 'Rows of the file' }).inputValue()
  const article = await (await request.get(`${PAGE}index.md`)).text()
  expect(article).toContain(`\`\`\`text\n${sample}\`\`\``)
  expect(article).toContain('{ time: 1767261660000, open: 102, high: 105, low: 101, close: 104, volume: 8 }')
  await example.getByRole('button', { name: 'Try duplicate time' }).click()
  await expect(example.locator('#result')).toContainText('Line 3, column "time": line 2 has the same time')
  await expect(page.getByRole('main').getByRole('link', { name: 'Turn one-minute bars into five-minute candles' })).toHaveAttribute('href', '/examples/built-intervals/')
})

test('the guides lead to it where the question comes up', async ({ page }) => {
  for (const [guide, name] of [['/docs/first-chart/', 'Start with an OHLC file'], ['/docs/datafeed/', 'Check timestamps in a CSV file']] as const) {
    await page.goto(guide)
    await expect(page.getByRole('link', { name })).toHaveAttribute('href', /(^|candlespan\.com)\/examples\/csv-candlestick-chart\/$/)
  }
})

test('on a phone the whole chart is in its frame, below the buttons', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(PAGE)
  const example = page.frameLocator('iframe')
  await expect(example.getByRole('group', { name: /^My file, 1m, \d/ })).toBeVisible()
  const [chart, frame] = [(await example.locator('#chart').boundingBox())!, (await page.locator('iframe').boundingBox())!]
  expect(chart.y + chart.height).toBeLessThanOrEqual(frame.y + frame.height)
})

test('the example opens in StackBlitz with its files, in a tab of its own', async ({ page, context }) => {
  let sent = ''
  await context.route('https://stackblitz.com/**', (route) => {
    sent = `${route.request().url()} ${route.request().postData()}`
    return route.fulfill({ body: '' })
  })
  await page.goto(PAGE)
  const [tab] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: 'Edit on StackBlitz' }).click()])
  await tab.waitForURL('https://stackblitz.com/**')
  expect(sent).toContain('/run?file=csv-candlestick-chart/main.ts&initialpath=/csv-candlestick-chart/ ')
  expect(decodeURIComponent(sent)).toContain('project[files][csv-candlestick-chart/csv.ts]=')
})
