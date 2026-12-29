import { useChart } from '@candlespan/vue'
import { createApp, h, shallowRef } from 'vue'
import { demoOf } from './demo.ts'

export const start = demoOf((container, first) => {
  const options = shallowRef(first)
  const app = createApp({
    setup() {
      const box = shallowRef<HTMLElement | null>(null)
      useChart(box, () => options.value)
      return () => h('div', { ref: box, style: 'height: 100%' })
    },
  })
  app.mount(container)
  return { update: (next) => (options.value = next), end: () => app.unmount() }
})
