// Puts a running chart in place of its picture. The picture stays when anything fails.
import type { Demo, Start } from './demo.ts'

const DEMOS: Record<string, () => Promise<{ start: Start }>> = {
  landing: () => import('./landing.ts'),
  first: () => import('./first.ts'),
  react: () => import('./react.ts'),
  vue: () => import('./vue.ts'),
  svelte: () => import('./svelte.ts'),
  angular: () => import('./angular.ts'),
}

/** The page has been drawn with its picture before any code of the chart is loaded. */
const painted = new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)))

function whenNear(element: Element): Promise<void> {
  return new Promise((resolve) => {
    const watching = new IntersectionObserver(([entry]) => {
      if (!entry!.isIntersecting) return
      watching.disconnect()
      resolve()
    }, { rootMargin: '200px' })
    watching.observe(element)
  })
}

async function open(frame: HTMLElement): Promise<void> {
  await Promise.all([painted, whenNear(frame)])
  const [{ start }, { dark, light, theme }] = await Promise.all([DEMOS[frame.dataset.demo!]!(), import('@candlespan/core/theme')])
  const look = () => theme(document.documentElement.dataset.theme === 'light' ? light : dark)

  const box = frame.querySelector<HTMLElement>('.chart')!
  let demo!: Demo
  const seen = new Promise<void>((resolve, reject) => {
    demo = start(box, look(), {
      onReadout: (readout) => readout && resolve(),
      onError: (error) => (error.code === 'webgl-unavailable' ? reject(error) : console.error(error)),
    })
  })
  const { ready, setLook, go, stop, end } = demo
  const themes = new MutationObserver(() => setLook(look()))
  const sight = new IntersectionObserver(([entry]) => (entry!.isIntersecting ? go() : stop()))
  const close = () => {
    themes.disconnect()
    sight.disconnect()
    stop()
    end()
  }
  try {
    // With all its buttons, or they would push the candles down.
    await Promise.all([seen, ready()])
  } catch (error) {
    close()
    throw error
  }
  themes.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  sight.observe(frame)
  // A page that can come back with the button "Back" keeps its chart.
  addEventListener('pagehide', ({ persisted }) => persisted || close())
  frame.dataset.state = 'running'
  performance.mark('chart')
}

for (const frame of document.querySelectorAll<HTMLElement>('[data-demo]')) {
  open(frame).catch((error: unknown) => {
    const isWebGl = (error as { code?: string }).code === 'webgl-unavailable'
    frame.querySelector('.failed')!.textContent = `Chart preview. ${isWebGl ? 'The interactive chart needs WebGL2.' : 'The interactive chart could not be loaded.'}`
    frame.dataset.state = 'picture'
    console.warn(error)
  })
}
