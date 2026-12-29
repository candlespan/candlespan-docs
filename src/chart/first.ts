// The chart of examples/gallery/first-chart/ in the look of this page.
import { createChart, type ChartOptions, type ModuleEntry } from '@candlespan/core'
import { volume } from '@candlespan/indicators/volume'
import { createMarket } from '#gallery/made-up-market.ts'

export function start(container: HTMLElement, look: ModuleEntry, events: Pick<ChartOptions, 'onReadout' | 'onError'>) {
  const market = createMarket({ seed: 7, start: 100 })
  const modules = [volume()]
  const chart = createChart<ModuleEntry>(container, { symbol: 'ACME', interval: '5s', datafeed: market.datafeed, input: { wheel: false }, modules: [look, ...modules], ...events })
  return { chart, setLook: (next: ModuleEntry) => chart.update({ modules: [next, ...modules] }), go: market.go, stop: market.stop }
}
