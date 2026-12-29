import { CandlespanChart } from '@candlespan/react'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { demoOf, type Options } from './demo.ts'

export const start = demoOf((container, first) => {
  const root = createRoot(container)
  const update = (options: Options) => root.render(createElement(CandlespanChart, { ...options, style: { height: '100%' } }))
  update(first)
  return { update, end: () => root.unmount() }
})
