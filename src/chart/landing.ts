// The chart of the front page. The market is made up in the browser, so it needs no server and no key.
import { createChart, type Datafeed, type Interval } from '@candlespan/core'
import { builtIntervals } from '@candlespan/core/built-intervals'
import { volume } from '@candlespan/indicators/volume'
import { intervalMenu } from '@candlespan/toolbar/interval-menu'
import { quote } from '@candlespan/toolbar/quote'
import { symbolSearch } from '@candlespan/toolbar/symbol-search'
import { createMarket } from '#gallery/made-up-market.ts'
import type { Start } from './demo.ts'

const COMPANIES = [
  { symbol: 'ACME', description: 'Acme Corporation', market: createMarket({ seed: 7, start: 100 }) },
  { symbol: 'ZETA', description: 'Zeta Industries', market: createMarket({ seed: 11, start: 40 }) },
]
const marketOf = (symbol: string) => {
  const company = COMPANIES.find((each) => each.symbol === symbol)
  if (!company) throw new Error(`There are no made-up prices of ${symbol}`)
  return company.market.datafeed
}

/** Each company has a market of its own, with bars of 5 seconds. */
const datafeed: Datafeed = {
  resolveSymbol: async (symbol, signal) => ({ ...(await marketOf(symbol).resolveSymbol(symbol, signal)), hours: '24/7' }),
  getBars: (request, signal) => marketOf(request.symbol.id).getBars(request, signal),
  subscribeBars: (request, handlers) => marketOf(request.symbol.id).subscribeBars(request, handlers),
}

/** The price that a change is counted from: here that of the first bar. */
const since = async (symbol: { id: string }, signal: AbortSignal) => {
  const market = marketOf(symbol.id)
  const [first] = await market.getBars({ symbol: await market.resolveSymbol(symbol.id, signal), interval: '5s', limit: 1000 }, signal)
  return { price: first!.open, day: new Date(first!.time - 86_400_000).toISOString().slice(0, 10) }
}

const FAVORITES: Interval[] = ['5s', '15s', '30s', '1m']

// What comes in a file of its own, while the first candles are there already.
const studies = () =>
  import('@candlespan/indicators').then(({ ema, indicators, macd, rsi, sma }) =>
    indicators({ available: [sma, ema, rsi, macd], initial: [{ id: 'ema', inputs: { length: 20 } }, { id: 'sma', inputs: { length: 50 } }] }),
  )
const tools = () =>
  import('@candlespan/drawings').then(({ channel, drawings, horizontalLine, measure, ray, rectangle, text, trendLine }) =>
    drawings({ available: [trendLine, horizontalLine, ray, channel, rectangle, measure, text] }),
  )
const settings = () => import('@candlespan/toolbar/chart-settings').then(({ chartSettings }) => chartSettings())
const more = () => import('@candlespan/toolbar/more').then((module) => module.more())

export const start: Start = (container, look, events) => {
  // Give the four types a place of their own above the chart, including on a phone.
  const figure = container.closest('figure')
  const buttons = figure?.querySelectorAll<HTMLButtonElement>('[data-chart-type]') ?? []
  const chartTypes = async () => {
    const { area, bars, candles, chartType, line } = await import('@candlespan/chart-types')
    const available = [candles, line, area, bars]
    for (const button of buttons) {
      const type = available.find(({ id }) => id === button.dataset.chartType)!
      button.onclick = () => chart.modules.chartType?.use(type.id)
    }
    return chartType({
      available,
      controls: false,
      onChange: ({ id }) => {
        for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.chartType === id))
      },
    })
  }
  const modules = [
    symbolSearch({
      search: async (text) => COMPANIES.filter(({ symbol, description }) => `${symbol} ${description}`.toUpperCase().includes(text.toUpperCase())),
    }),
    ...[quote({ since }), chartTypes, intervalMenu({ favorites: FAVORITES }), studies, tools, volume(), settings, more],
  ]
  const chart = createChart(container, {
    symbol: 'ACME',
    interval: '15s',
    datafeed: builtIntervals(datafeed, { '15s': '5s', '30s': '5s', '1m': '5s' }),
    legend: { symbol: false }, // the row above the chart has it
    view: { barWidth: 10 },
    input: { wheel: false }, // the wheel scrolls the page
    modules: [look, ...modules],
    ...events,
  })
  // Pause is independent of the frame going out of sight and coming back.
  const playback = figure?.querySelector<HTMLButtonElement>('.playback')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = motion.matches
  let visible = false
  const sync = () => {
    for (const { market } of COMPANIES) visible && !paused ? market.go() : market.stop()
    if (playback) {
      playback.toggleAttribute('data-paused', paused)
      playback.ariaLabel = playback.title = paused ? 'Resume simulated prices' : 'Pause simulated prices'
    }
  }
  const followMotion = () => {
    paused = motion.matches
    sync()
  }
  if (playback) {
    playback.onclick = () => {
      paused = !paused
      sync()
    }
    motion.addEventListener('change', followMotion)
    sync()
  }
  return {
    ready: () => chart.ready(),
    setLook: (next) => chart.update({ modules: [next, ...modules] }),
    go: () => {
      visible = true
      sync()
    },
    stop: () => {
      visible = false
      sync()
    },
    end: () => {
      motion.removeEventListener('change', followMotion)
      chart.destroy()
    },
  }
}
