// The chart of examples/gallery/first-chart/, without a framework.
import { createChart } from '@candlespan/core'
import { demoOf } from './demo.ts'

export const start = demoOf((container, options) => {
  const chart = createChart(container, options)
  return { update: (next) => chart.update(next), end: () => chart.destroy() }
})
