// An app has its components compiled when it is built. Here that happens in the browser, so the compiler comes first.
import '@angular/compiler'
import { createComponent } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { CandlespanChart } from '@candlespan/angular'
import { demoOf } from './demo.ts'

const app = await createApplication()

export const start = demoOf((container, first) => {
  const hostElement = container.appendChild(document.createElement('candlespan-chart'))
  const chart = createComponent(CandlespanChart, { environmentInjector: app.injector, hostElement })
  hostElement.style.height = '100%' // after Angular has written the style of the component
  chart.setInput('options', first)
  app.attachView(chart.hostView)
  return { update: (options) => chart.setInput('options', options), end: () => chart.destroy() }
})
