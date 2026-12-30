// Usage: npm run pictures [-- NAME]. Makes src/pictures/: our charts, dark and light, from the chart of the front page and from the gallery.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
import { createServer } from 'vite'
import { LIBRARY } from './tree.ts'

/** The made-up prices end here, so another run has the same bars. */
const NOW = new Date('2026-03-12T15:04:00Z')
const PORT = 5191

interface Picture {
  readonly name: string
  readonly size: readonly [width: number, height: number]
  /** Of the gallery. Its main.ts runs with the look, and with what `change` makes of it. */
  readonly example: string
  change(code: string): string
  /** The name of the button that is pressed first. */
  readonly press?: RegExp
}

/** The same chart as on the site, from src/chart/. */
const ofSite = (name: string, file: string, ...size: [number, number]): Picture => ({
  ...{ name, size, example: 'first-chart' },
  change: () => `import { start } from '/@fs${join(import.meta.dirname, 'src/chart', file)}.ts'\nstart(document.querySelector('#chart'), theme(look), {})`,
})
const replaced = (code: string, from: string, to: string) => {
  if (!code.includes(from)) throw new Error(`An example has changed. It has no ${from}`)
  return code.replace(from, to)
}
const withLook = (code: string) => replaced(code, 'modules: [', 'modules: [theme(look), ')
const MARK = readFileSync(join(import.meta.dirname, 'favicon.svg'), 'utf8').replace('<svg', '<svg height="28"')
const HEADER = `<header style="display: flex; align-items: center; gap: 10px; height: 56px; padding: 0 18px; color: #f2f3f6; font: 600 21px system-ui, sans-serif">${MARK}Candlespan<span style="margin-left: auto; color: #b1b4bf; font-weight: 400; font-size: 17px">Open-source WebGL candlestick charts</span></header>`
const LANDING = ofSite('social', 'landing', 800, 420)
/** What a chat or a social network shows beside a link to the site. Only dark, and a PNG, because not each of them reads WebP. */
const SOCIAL: Picture = {
  ...LANDING,
  change: (code) => `document.body.insertAdjacentHTML('afterbegin', ${JSON.stringify(HEADER)})\ndocument.querySelector('#chart').style.height = 'calc(100dvh - 56px)'\n${LANDING.change(code)}`,
}
/** Two thirds as large on the page. A smaller chart has its buttons below, as on a phone. */
const PART = [882, 510] as const

const PICTURES: readonly Picture[] = [
  ofSite('landing', 'landing', 1198, 468),
  ofSite('landing-small', 'landing', 352, 370),
  ofSite('first', 'first', 686, 302),
  ofSite('first-small', 'first', 350, 290),
  { name: 'indicators', size: PART, example: 'indicators', change: withLook },
  {
    ...{ name: 'drawings', size: PART, example: 'drawings' },
    // A line under two lows, and a level at the highest price in sight.
    change: (code) => `${withLook(code)}
const symbol = await datafeed.resolveSymbol('ACME', new AbortController().signal)
const bars = (await datafeed.getBars({ symbol, interval: '5s', limit: 1000 }, new AbortController().signal)).slice(-60)
const lowest = (some) => some.reduce((a, b) => (b.low < a.low ? b : a))
const [first, second, top] = [lowest(bars.slice(0, 25)), lowest(bars.slice(35, 55)), bars.reduce((a, b) => (b.high > a.high ? b : a))]
await chart.ready()
while (chart.state.status !== 'ready') await new Promise((resolve) => setTimeout(resolve, 20))
own.add({ tool: 'trend-line', points: [first, second].map(({ time, low }) => ({ time, price: low })) })
own.add({ tool: 'horizontal-line', points: [{ time: top.time, price: top.high }] })`,
  },
  {
    ...{ name: 'layouts', size: PART, example: 'layouts', press: /layout/i },
    change: (code) => `${withLook(replaced(code, 'available: [sma, ema, rsi, macd]', "available: [sma, ema, rsi, macd], initial: [{ id: 'ema' }]"))}
for (const name of ['Volume', 'Swing', 'Morning']) store.create(name)`,
  },
  { name: 'several-charts', size: [1000, 578], example: 'several-charts', change: withLook },
  // At the top of a guide.
  ...['volume-studies', 'compare', 'chart-types', 'price-scale', 'events', 'market-info', 'settings'].map((name): Picture => ({ name, size: PART, example: name, change: withLook })),
  {
    ...{ name: 'alerts', size: PART, example: 'alerts' },
    change: (code) => `${replaced(withLook(code), 'createChart(document', 'const chart = createChart(document')}
while (chart.modules.alerts?.now.status !== 'ready') await new Promise((resolve) => setTimeout(resolve, 20))
await chart.modules.alerts.add({ symbolId: 'ACME', price: 102.5 })`,
  },
  SOCIAL,
]
const [only] = process.argv.slice(2)

let shown = PICTURES[0]!
let look = 'dark'
const server = await createServer({
  root: LIBRARY,
  server: { port: PORT, strictPort: true, hmr: false, fs: { allow: [import.meta.dirname] } },
  resolve: { alias: [{ find: /^#gallery\//, replacement: '/examples/gallery/' }] },
  plugins: [
    {
      name: 'picture',
      enforce: 'pre',
      transform(code, id) {
        if (!id.split('?')[0]!.endsWith(`/examples/gallery/${shown.example}/main.ts`)) return
        return `import { dark, light, theme } from '@candlespan/core/theme'\nconst look = ${look}\n${shown.change(code)}`
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch()
try {
  for (shown of PICTURES.filter(({ name }) => !only || name === only)) {
    for (look of shown === SOCIAL ? ['dark'] : ['dark', 'light']) {
      server.moduleGraph.invalidateAll()
      const [width, height] = shown.size
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' })
      page.on('pageerror', (error) => console.error(`${shown.name}: ${error}`))
      await page.clock.setFixedTime(NOW) // no bar closes while the picture is taken
      await page.goto(`http://localhost:${PORT}/examples/gallery/${shown.example}/`)
      // The page around the charts is only dark.
      if (look === 'light') await page.addStyleTag({ content: ':root { color-scheme: light !important } body { background: #fff !important; color: #181b22 !important } header button { background: #eceff3 !important }' })
      await page.getByRole('group', { name: /ACME, \w+, \d/ }).last().waitFor()
      await page.waitForTimeout(1000) // what loads later is there by then
      if (shown.press) await page.getByRole('button', { name: shown.press }).first().click()
      await page.waitForTimeout(300)
      const taken = sharp(await page.screenshot())
      const { size } = await (shown === SOCIAL
        ? taken.resize({ width: 1200 }).png({ palette: true, effort: 10 }).toFile(join(import.meta.dirname, 'src/pictures/social.png'))
        : taken.resize({ width: shown.example === 'first-chart' ? width * 2 : 1176 }).webp({ quality: 80, effort: 6 }).toFile(join(import.meta.dirname, `src/pictures/${shown.name}-${look}.webp`)))
      console.log(`${shown.name}-${look}: ${(size / 1000).toFixed(1)} kB`)
      await page.close()
    }
  }
} finally {
  await browser.close()
  await server.close()
}
