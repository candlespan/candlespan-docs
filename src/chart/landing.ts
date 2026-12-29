// The chart of the front page. The market is made up in the browser, so it needs no server and no key.
import { createChart, type ChartOptions, type Datafeed, type Interval, type ModuleEntry } from '@candlespan/core'
import { builtIntervals } from '@candlespan/core/built-intervals'
import { volume } from '@candlespan/indicators/volume'
import { intervalMenu } from '@candlespan/toolbar/interval-menu'
import { quote } from '@candlespan/toolbar/quote'
import { symbolSearch } from '@candlespan/toolbar/symbol-search'
import { createMarket } from '#gallery/made-up-market.ts'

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
const chartTypes = () => import('@candlespan/chart-types').then(({ area, bars, candles, chartType, line }) => chartType({ available: [candles, line, area, bars] }))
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

export function start(container: HTMLElement, look: ModuleEntry, events: Pick<ChartOptions, 'onReadout' | 'onError'>) {
  const modules = [
    symbolSearch({
      search: async (text) => COMPANIES.filter(({ symbol, description }) => `${symbol} ${description}`.toUpperCase().includes(text.toUpperCase())),
    }),
    ...[quote({ since }), chartTypes, intervalMenu({ favorites: FAVORITES }), studies, tools, volume(), settings, more],
  ]
  const chart = createChart<ModuleEntry>(container, {
    symbol: 'ACME',
    interval: '15s',
    datafeed: builtIntervals(datafeed, { '15s': '5s', '30s': '5s', '1m': '5s' }),
    legend: { symbol: false }, // the row above the chart has it
    view: { barWidth: 10 },
    input: { wheel: false }, // the wheel scrolls the page
    modules: [look, ...modules],
    ...events,
  })
  return {
    chart,
    setLook: (next: ModuleEntry) => chart.update({ modules: [next, ...modules] }),
    go: () => COMPANIES.forEach(({ market }) => market.go()),
    stop: () => COMPANIES.forEach(({ market }) => market.stop()),
  }
}
