// Headings that got another name keep their old address, because there are links to it elsewhere. The build says which ones are missing here.

/** For each page: the id that it had, and the heading that has this text now. */
const OLD: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  '/docs/react/': {
    'real-prices': 'Connect real prices',
    props: 'Change the chart with props',
    nextjs: 'Use the chart in Next.js',
    'a-price-next-to-the-chart': 'Show the last price next to the chart',
    'what-is-in-sight': 'Show which dates are in sight',
    'a-component-in-a-panel-or-a-dialog': 'Put a React component into a panel or a dialog',
    'modules-that-load-later': 'Load modules later',
  },
  '/docs/vue/': {
    'real-prices': 'Connect real prices',
    usechart: 'Change the chart with useChart',
    'nuxt-and-other-servers': 'Use the chart in Nuxt and on other servers',
    'a-price-next-to-the-chart': 'Show the last price next to the chart',
    'a-component-in-a-panel-or-a-dialog': 'Put a Vue component into a panel or a dialog',
  },
  '/docs/svelte/': {
    'real-prices': 'Connect real prices',
    chartattachment: 'Change the chart with chartAttachment',
    'sveltekit-and-other-servers': 'Use the chart in SvelteKit and on other servers',
    'a-price-next-to-the-chart': 'Show the last price next to the chart',
    'a-component-in-a-panel-or-a-dialog': 'Put a Svelte component into a panel or a dialog',
  },
  '/docs/angular/': {
    'real-prices': 'Connect real prices',
    'the-component': 'Change the chart with its options',
    'with-zonejs': 'Use the chart with zone.js',
    'rendering-on-a-server': 'Render the page on a server',
    'a-price-next-to-the-chart': 'Show the last price next to the chart',
    'a-component-in-a-panel-or-a-dialog': 'Put an Angular component into a panel or a dialog',
  },
  '/docs/performance/': { 'not-measured': 'Good to know' },
}

/** The text of a page with an empty element before each heading that had another id. */
export function withOldAnchors(text: string, path: string): string {
  return Object.entries(OLD[path] ?? {}).reduce((all, [id, heading]) => {
    const line = `\n## ${heading}\n`
    if (!all.includes(line)) throw new Error(`${path} has no heading "${heading}" for #${id}`)
    return all.replace(line, () => `\n<span id="${id}"></span>\n${line}`)
  }, text)
}
