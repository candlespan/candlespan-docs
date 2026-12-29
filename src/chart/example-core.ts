// Takes the place of @candlespan/core in an example that runs on the site: its charts follow the light or dark look of the page.
import { createChart as create, type ChartOptions, type ModuleEntry } from '@candlespan/core'
import { dark, light, theme } from '@candlespan/core/theme'

export * from '@candlespan/core'

const page = document.documentElement
const look = () => theme(page.dataset.theme === 'light' ? light : dark)

export function createChart(container: HTMLElement, options: ChartOptions<ModuleEntry>) {
  const { modules = [] } = options
  const chart = create<ModuleEntry>(container, { ...options, modules: [look(), ...modules] })
  const themes = new MutationObserver(() => {
    // An example that destroys a chart takes its element away.
    if (container.isConnected) chart.update({ modules: [look(), ...modules] })
    else themes.disconnect()
  })
  themes.observe(page, { attributeFilter: ['data-theme'] })
  return chart
}
