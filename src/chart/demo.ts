// The chart of a guide: volume and made-up prices, in the look of this page. Who puts it there, a framework or nobody, comes in as `mount`.
import type { ChartOptions, ModuleEntry } from '@candlespan/core'
import { volume } from '@candlespan/indicators/volume'
import { createMarket } from '#gallery/made-up-market.ts'

export type Options = ChartOptions<ModuleEntry>

/** What frame.ts does with a running chart. */
export interface Demo {
  /** Resolves when the parts that load later are there. */
  ready(): Promise<unknown>
  setLook(look: ModuleEntry): void
  go(): void
  stop(): void
  end(): void
}
export type Start = (container: HTMLElement, look: ModuleEntry, events: Pick<ChartOptions, 'onReadout' | 'onError'>) => Demo

export const demoOf =
  (mount: (container: HTMLElement, options: Options) => { update(options: Options): void; end(): void }): Start =>
  (container, look, events) => {
    const { datafeed, go, stop } = createMarket({ seed: 7, start: 100 })
    const columns = volume()
    const optionsWith = (look: ModuleEntry): Options => ({ symbol: 'ACME', interval: '5s', datafeed, input: { wheel: false }, modules: [look, columns], ...events })
    const { update, end } = mount(container, optionsWith(look))
    // Nothing of this chart loads later.
    return { ready: async () => {}, setLook: (next) => update(optionsWith(next)), go, stop, end }
  }
