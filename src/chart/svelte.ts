import { mount, unmount } from 'svelte'
import Chart from './Chart.svelte'
import { demoOf } from './demo.ts'

export const start = demoOf((target, first) => {
  const app = mount(Chart, { target, props: { first } })
  return { update: app.update, end: () => void unmount(app) }
})
