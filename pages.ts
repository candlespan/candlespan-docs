// Which documents become pages, where, and in which order. The text stays in the documents. The pages of api/ are in api.ts.

export interface Page {
  /** Its address: '/docs/react/'. It does not follow from the group, so that a page can move in the menu. */
  readonly path: string
  /** From the root of the repository. */
  readonly from: string
  /** Only these headings of level 2, with what is below them. Missing: the whole document. */
  readonly sections?: readonly string[]
  readonly title: string
  /** In the menu, when the title is too long for it. */
  readonly label?: string
  /** For a search engine, and the first lines of a page that has only some sections. */
  readonly description: string
  /** The chart above the text. */
  readonly demo?: 'first'
  /** Of a page of the API: the document that explains it, from the root of the repository. */
  readonly guide?: string
}

export interface Group {
  readonly label: string
  readonly pages: readonly Page[]
}

/** A version of the library whose pages the site has. */
export interface Version {
  readonly version: string
  /** What its addresses begin with: '/v0.1.0'. Empty for the newest one. */
  readonly base: string
  /** Of its pages, without the base. */
  readonly paths: readonly string[]
}

/** The same page in another version, or the list of its guides when it has no such page. */
export const addressIn = ({ base, paths }: Version, path: string) => `${base}${paths.includes(path) ? path : '/docs/'}`

/** Without a title the page has that of its document. */
type Entry = Omit<Page, 'title' | 'guide'> & { readonly title?: string }

/** docs/NAME.md at /docs/NAME/. */
const guide = (name: string, description: string, label?: string): Entry => ({ path: `/docs/${name}/`, from: `docs/${name}.md`, description, ...(label && { label }) })
const readme = (name: string, title: string, description: string, sections = [title]): Entry => ({ path: `/docs/${name}/`, from: 'README.md', title, description, sections })

const GROUPS: readonly { readonly label: string; readonly pages: readonly Entry[] }[] = [
  {
    label: 'Start',
    pages: [
      {
        ...readme('first-chart', 'A first chart', 'Draw candles with prices that the page makes up itself, so you can try it without a server or an API key. Then connect real ones.', ['Quick start', 'Real prices', 'Work with the chart']),
        demo: 'first',
      },
      guide('using-modules', 'How to put volume, indicators and other parts on a chart, load them later, call them from your page, and what happens when one fails.'),
      guide('embedding', 'The height of the chart, hidden tabs, pages without a bundler, shadow roots, frames, a strict Content Security Policy and native apps.', 'Embedding'),
    ],
  },
  {
    label: 'Frameworks',
    pages: [
      readme('frameworks', 'With or without a framework', 'The chart needs no framework and works with any. For React, Vue, Svelte and Angular there is a small package each.', ['React', 'Vue', 'Svelte', 'Angular', 'Other frameworks']),
      guide('react', 'A whole App.tsx with a candlestick chart, its props, a theme that switches, the ref, and Next.js.'),
      guide('vue', 'A whole App.vue with a candlestick chart, the composable useChart, volume, saving, and Nuxt.'),
      guide('svelte', 'A whole App.svelte with a candlestick chart, the attachment, volume, saving, and SvelteKit.'),
      guide('angular', 'A whole app.ts with a candlestick chart, the component and its options, zone.js, and rendering on a server.'),
    ],
  },
  {
    label: 'Connect prices',
    pages: [
      guide('datafeed', 'The three functions that give a chart its history and live bars, their rules, and how to say that the connection is lost.'),
      guide('market-info', 'Show whether the market is open, when that changes, its hours, a halt, and rows of your own.'),
      guide('events', 'Trades, dividends, earnings, splits, news and kinds of your own, at the bars where they belong.'),
      { ...guide('tradingview', 'Wrap a datafeed that you have written for the TradingView charting library, and move a page over.', 'Feed adapter'), path: '/docs/feed-adapter/' },
    ],
  },
  {
    label: 'Configure',
    pages: [
      guide('options', 'Every option with its default, how to change it while the chart runs, the state, the errors, the keys, and accessibility.'),
      guide('view', 'Read and set the times and prices that are in sight, and hear of each change and of a press.', 'The view'),
      guide('theme-and-language', 'Dark, light, colors of your own, several themes, twelve languages, and one of your own.'),
      guide('chart-types', 'Bars, a line, an area, a baseline and Heikin-Ashi in place of candles, and a type of your own.'),
      guide('scales', 'Prices on a logarithm, in percent, or as an index that begins at 100.'),
      guide('compare', 'Other symbols over that of the chart, as lines in percent, also from several datafeeds.', 'Compare'),
    ],
  },
  {
    label: 'Studies and tools',
    pages: [
      guide('volume', 'Columns with the volume of each bar, in a pane below the candles or behind them.'),
      guide('indicators', 'SMA, RSI, MACD, Bollinger Bands and more on the chart, sets of them, and how to write one or calculate it on your server.'),
      guide('volume-studies', 'Volume profiles of the bars in view, of a session or of a range, and the average price since a bar.'),
      guide('drawings', 'Trend lines, levels, channels, Fibonacci levels and other tools, what is saved, and a tool of your own.'),
      guide('alerts', 'A line with a bell at each price that a trader waits for. Your server watches the prices, or the open page does.'),
    ],
  },
  {
    label: 'Scripts of traders',
    pages: [
      guide('script-editor', 'Traders write an indicator in TypeScript beside the chart. How to add the editor, and where the scripts are stored. Experimental.', 'The editor'),
      guide('sandbox', 'The file in which scripts run: how to serve it, what it keeps a script away from, and what it does not. Experimental.', 'The sandbox'),
      guide('scripts-on-your-server', 'Run a script on a server of yours in place of the browser, and what you have to isolate there. Experimental.', 'On your server'),
    ],
  },
  {
    label: 'Add controls',
    pages: [
      guide('symbol-search', 'A field above the chart with matches from your own search function.'),
      guide('quote', 'The last price above the chart, and its change since a price that you give.'),
      guide('interval-menu', 'A list of all intervals of the symbol, favorites as buttons, and intervals that a customer does not have.'),
      guide('chart-settings', 'A form for colors, grid, legend, time zone and the settings of the modules.', 'Chart settings'),
      guide('navigation', 'A button that goes to a date, and one that goes back to the latest bar.'),
      guide('picture', 'Copy or save a PNG of the chart, make one from your page, and put your logo on it.', 'Picture'),
      guide('context-menu', 'What a right click, a long press or the menu key offers at each place of the chart, and items of your own.', 'Context menu'),
      { ...guide('more', 'On a phone, a list for the buttons that do not fit into the row below the chart.'), title: 'Buttons on a phone' },
    ],
  },
  {
    label: 'Keep a workspace',
    pages: [
      guide('saving', 'The same indicators, symbol, interval and zoom after a reload, in the browser or in an account.', 'Saving'),
      guide('layouts', 'Several setups of the charts of a page with names, stored in the browser or on your server.'),
      guide('linked-charts', 'Several charts that share the symbol, the interval and the crosshair, with one row of buttons.'),
    ],
  },
  {
    label: 'Extend',
    pages: [
      guide('custom-button', 'A button of your page in the row above the chart, in its look and its language.', 'Your button'),
      guide('custom-panel-and-dialog', 'A panel beside the chart or a dialog over the page with content of yours, made with any framework or with none.', 'Your panel or dialog'),
      guide('modules', 'Lines, panes, buttons and popups of your own, from an empty file to a package of its own.'),
    ],
  },
  {
    label: 'Check the fit',
    pages: [
      readme('packages', 'Packages', 'What each package has, what a page imports from it, and how many kB that adds.'),
      readme('browsers', 'Browsers', 'The oldest versions of Chrome, Edge, Firefox and Safari that have what the chart needs. WebGL2 is required.'),
      guide('performance', 'Measured times with 100,000 bars and with several charts, on which machine, and where Firefox is slow.'),
      { path: '/security/', from: 'SECURITY.md', title: 'Security', description: 'How to report a vulnerability in private.' },
      { path: '/licence/', from: 'LICENSE', title: 'Licence', description: 'The whole text of the Apache License 2.0, under which Candlespan is.' },
      { path: '/changelog/', from: 'CHANGELOG.md', description: 'What each version of Candlespan has, and what to write in place of a name that has changed.' },
    ],
  },
]

/** `read` gives the text of a file, from the root of the repository. With `isThere`, documents that are not there are left out. */
export function guidesOf(read: (path: string) => string, isThere: (path: string) => boolean = () => true): Group[] {
  const titleOf = ({ from }: Entry) => {
    const [, title] = /^# (.+)$/m.exec(read(from)) ?? []
    if (!title) throw new Error(`${from} has no title`)
    return title
  }
  return GROUPS.map(({ label, pages }) => ({ label, pages: pages.filter(({ from }) => isThere(from)).map((each) => ({ ...each, title: each.title ?? titleOf(each) })) })).filter(({ pages }) => pages.length)
}
