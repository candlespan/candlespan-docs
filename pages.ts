// Which documents become pages, where, and in which order. The text stays in the documents. The pages of api/ are in api.ts.

export interface Page {
  /** Its address: '/docs/react/'. It does not follow from the group, so that a page can move in the menu. */
  readonly path: string
  /** From the root of the repository. */
  readonly from: string
  /** Only these headings of level 2, with what is below them. Missing: the whole document. */
  readonly sections?: readonly string[]
  /** Its short name: in lists, and in the menu without a label. */
  readonly title: string
  /** In the menu, when the title is too long for it. */
  readonly label?: string
  /** Of the page itself and of its window. It says what the page is about to somebody who comes from a search. */
  readonly heading: string
  /** For a search engine, and the first lines of a page that has only some sections. */
  readonly description: string
  /** The chart above the text. */
  readonly demo?: 'first' | 'react' | 'vue' | 'svelte' | 'angular'
  /** The picture above the text, from src/pictures/, and the example that it was taken of. */
  readonly picture?: { readonly name: string; readonly alt: string; readonly example: string }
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

/** docs/NAME.md at /docs/NAME/. A heading has at most 47 characters, so that a search shows it with the name of the site, and a description 160. */
const guide = (name: string, heading: string, description: string, label?: string): Entry => ({ path: `/docs/${name}/`, from: `docs/${name}.md`, heading, description, ...(label && { label }) })
const readme = (name: string, title: string, heading: string, description: string, sections = [title]): Entry => ({ path: `/docs/${name}/`, from: 'README.md', title, heading, description, sections })

const GROUPS: readonly { readonly label: string; readonly pages: readonly Entry[] }[] = [
  {
    label: 'Start',
    pages: [
      {
        ...readme('first-chart', 'A first chart', 'Build a candlestick chart in TypeScript', 'Create a working candlestick chart with simulated prices, then connect a live datafeed. Includes the HTML and TypeScript you need.', ['Quick start', 'Real prices', 'Work with the chart']),
        demo: 'first',
      },
      guide('using-modules', 'Add volume, indicators and tools to a chart', 'Put volume, indicators and other modules on a candlestick chart, load them later, call them from your page, and see what happens when one fails.'),
      guide('embedding', 'Embed a candlestick chart in any web page', 'The height of the chart, hidden tabs, iframes, shadow roots and native apps, a page without a bundler, and a strict Content Security Policy.', 'Embedding'),
      guide('coding-agents', 'Use Candlespan with a coding agent', 'A text for the AGENTS.md of your project, so that Claude Code, Codex or Cursor reads the guides of the version that you have installed.', 'Coding agents'),
    ],
  },
  {
    label: 'Frameworks',
    pages: [
      readme('frameworks', 'With or without a framework', 'Candlestick charts for JavaScript frameworks', 'The chart works with any framework or with none. Find the install command and a short example for React, Vue, Svelte and Angular.', ['React', 'Vue', 'Svelte', 'Angular', 'Other frameworks']),
      guide('javascript', 'JavaScript candlestick chart in one HTML file', 'Build a live candlestick chart in plain JavaScript, without a framework or a build step. Copy a complete HTML page, then show your own OHLC bars.'),
      { ...guide('react', 'React stock chart library with candlesticks', 'Build a live candlestick chart in React 18 or 19. Copy a complete App.tsx and learn how to use props, refs, themes and Next.js.'), demo: 'react' },
      { ...guide('vue', 'Vue 3 candlestick chart with TypeScript', 'Create a live candlestick chart in Vue 3.5 or newer with useChart. Includes a complete App.vue, volume, saved settings and Nuxt.'), demo: 'vue' },
      { ...guide('svelte', 'Svelte 5 candlestick chart', 'Create a live candlestick chart with an attachment for Svelte 5.32 or newer. Copy App.svelte, add volume, save settings and use SvelteKit.'), demo: 'svelte' },
      { ...guide('angular', 'Angular candlestick chart component', 'Embed a live candlestick chart in Angular 20, 21 or 22. Includes a complete component, chart options, zone.js and server rendering.'), demo: 'angular' },
    ],
  },
  {
    label: 'Connect prices',
    pages: [
      guide('datafeed', 'Connect live market data to a candlestick chart', 'Give a chart its history and live OHLC bars with three TypeScript functions. Covers their rules, lost connections, gaps and common errors.'),
      { ...guide('market-info', 'Show market status and hours on a chart', 'Show traders whether the market is open, when that changes, its trading hours, a halt, and rows of your own.'), picture: { name: 'market-info', example: 'market-info', alt: 'A panel beside a candlestick chart says that the market is open and when it closes, and lists the trading hours of each day.' } },
      { ...guide('events', 'Show trades, dividends and earnings on a chart', 'Mark trades, dividends, earnings, splits, news and events of your own on a candlestick chart, at the bars where they belong.'), picture: { name: 'events', example: 'events', alt: 'A daily candlestick chart with arrows at buys and sells, and marks for dividends, earnings and a rating above the time axis.' } },
      { ...guide('tradingview', 'Reuse a TradingView Charting Library datafeed', 'Wrap the datafeed you wrote for the TradingView Charting Library. See which settings map, what cannot be moved, and the steps to move a page.', 'Feed adapter'), path: '/docs/feed-adapter/' },
    ],
  },
  {
    label: 'Configure',
    pages: [
      guide('options', 'Chart options, state, errors and accessibility', 'Every option with its default, and how to change it while the chart runs. Also the state, the error codes, the keys and accessibility.'),
      guide('view', 'Control the visible range of a chart by code', 'Read and set the times and prices that are in sight, and get a callback for each change and for a press on the chart.', 'The view'),
      guide('theme-and-language', 'Chart themes, colors and languages', 'Use a dark, a light or your own theme, change it while the chart runs, and show the chart in one of twelve languages or in one of your own.'),
      { ...guide('chart-types', 'Line, bar, area and Heikin-Ashi charts', 'Show the same prices as bars, a line, an area, a baseline or Heikin-Ashi in place of candles, and write a chart type of your own.'), picture: { name: 'chart-types', example: 'chart-types', alt: 'The prices of a chart as an area: a line with a shade that fades below it.' } },
      { ...guide('scales', 'Logarithmic, percent and indexed price scales', 'Put prices on a logarithmic scale, or show them in percent or as an index that begins at 100, from the menu or from your code.'), picture: { name: 'price-scale', example: 'price-scale', alt: 'Ten years of weekly candles on a logarithmic price scale, from below 500 to above 78,000.' } },
      { ...guide('compare', 'Compare symbols on a candlestick chart', 'Add other symbols over a candlestick chart as lines in percent. They can come from several datafeeds, and traders add and remove them.', 'Compare'), picture: { name: 'compare', example: 'compare', alt: 'Two other symbols as lines in percent over a candlestick chart, with their change at the price axis and a correlation pane below.' } },
    ],
  },
  {
    label: 'Studies and tools',
    pages: [
      { ...guide('volume', 'Add volume to a candlestick chart', 'Show the volume of each bar as a column, in a pane below the candles or behind them, in gray or in the colors of the candles.'), picture: { name: 'first', example: 'first-chart', alt: 'A candlestick chart with a pane of volume below it: one column for each candle.' } },
      { ...guide('indicators', 'Technical indicators for candlestick charts', 'Add SMA, RSI, MACD, Bollinger Bands and more to a chart. Save what a trader sets, write your own indicators or calculate them on your server.'), picture: { name: 'indicators', example: 'indicators', alt: 'A candlestick chart with indicators drawn over the candles and in panes below them, and a button that opens the list of indicators.' } },
      { ...guide('volume-studies', 'Volume profiles and anchored VWAP', 'Show visible-range, session and fixed-range volume profiles, estimated from your bars, or the VWAP from a bar that a trader picks.'), picture: { name: 'volume-studies', example: 'volume-studies', alt: 'A volume profile at the right side of a candlestick chart, with lines at the point of control and at both ends of the value area.' } },
      { ...guide('drawings', 'Candlestick chart drawing tools', 'Add trend lines, Fibonacci levels, channels and other drawing tools. Save drawings between visits and create tools of your own.'), picture: { name: 'drawings', example: 'drawings', alt: 'A candlestick chart with a trend line under two lows, a horizontal line at the highest price, and the bar with drawing tools.' } },
      { ...guide('alerts', 'Price alerts on a candlestick chart', 'Let traders set price alerts as lines with a bell. Your server watches the prices, or the open page does without one.'), picture: { name: 'alerts', example: 'alerts', alt: 'A price alert on a candlestick chart: a line with a bell at the price that a trader waits for.' } },
    ],
  },
  {
    label: 'Scripts of traders',
    pages: [
      guide('script-editor', 'Let traders write indicators in TypeScript', 'Experimental. Add an editor beside the chart in which traders write indicators, and store their scripts in the browser or on your server.', 'The editor'),
      guide('sandbox', 'The sandbox for scripts of traders', 'Experimental. How to serve the file in which scripts run, what it keeps a script away from, and what it does not. Not audited by others yet.', 'The sandbox'),
      guide('scripts-on-your-server', 'Run scripts of traders on your own server', 'Experimental. Run a script on a server of yours in place of the browser, get its values onto the chart, and see what you have to isolate.', 'On your server'),
    ],
  },
  {
    label: 'Add controls',
    pages: [
      guide('symbol-search', 'Add a symbol search to a chart', 'Put a field above the chart that shows matches from your own search function and changes the symbol when a trader picks one.'),
      guide('quote', 'Show the last price and its change', 'Show the last price above the chart, and its change since a price that you give, such as the close of the day before.'),
      guide('interval-menu', 'Add an interval menu with favorites', 'Let traders choose the interval of the chart from a list, keep favorites as buttons, and see which intervals their account does not have.'),
      { ...guide('chart-settings', 'A settings form for colors, grid and time zone', 'Add a form in which traders set the colors, the grid, the legend and the time zone of the chart, and the settings of its modules.', 'Chart settings'), picture: { name: 'settings', example: 'settings', alt: 'A settings form beside a candlestick chart, with the colors of the candles, the grid, the time zone and the settings of the volume.' } },
      guide('navigation', 'Go to a date and back to the latest bar', 'Add a button with a calendar that goes to a date, and one that goes back to the latest bar. Older bars are loaded on the way.'),
      guide('picture', 'Save a candlestick chart as a PNG', 'Let traders copy or save a picture of the chart, make one from your page, and put your name and logo on it.', 'Picture'),
      guide('context-menu', 'Right-click menu for a candlestick chart', 'What a right click, a long press or the menu key offers at each place of the chart, how to add items, and how to show a menu of your own.', 'Context menu'),
      { ...guide('more', 'Fit the buttons of a chart on a phone', 'Put the buttons that do not fit into the row below the chart into a list, in an order that you choose.'), title: 'Buttons on a phone' },
    ],
  },
  {
    label: 'Keep a workspace',
    pages: [
      guide('saving', 'Save chart settings, indicators and zoom', 'Bring back the indicators, the symbol, the interval and the zoom of a trader after a reload, from the browser or from an account.', 'Saving'),
      { ...guide('layouts', 'Save and restore chart layouts', 'Let traders name and switch between chart layouts. Store their setups in the browser or on your own server.'), picture: { name: 'layouts', example: 'layouts', alt: 'The list of saved layouts, open above a candlestick chart.' } },
      { ...guide('linked-charts', 'Synchronize multiple financial charts', 'Link symbols, intervals and crosshairs across candlestick charts and share one row of controls between them.'), picture: { name: 'several-charts', example: 'several-charts', alt: 'Four linked candlestick charts of one symbol in different intervals, below one shared row of buttons.' } },
    ],
  },
  {
    label: 'Extend',
    pages: [
      guide('custom-button', 'Add your own button to a chart', 'Put a button of your page into the row above the chart, in its look and its language, and run your own code when it is pressed.', 'Your button'),
      guide('custom-panel-and-dialog', 'Add your own panel or dialog to a chart', 'Show your own content in a panel beside the chart or in a dialog over the page, made with any framework or with none.', 'Your panel or dialog'),
      guide('modules', 'Write a chart module in TypeScript', 'Add lines, panes, buttons and popups of your own to a chart, from an empty file to a package on npm. The module API is experimental.'),
    ],
  },
  {
    label: 'Check the fit',
    pages: [
      guide('alternatives', 'TradingView charting library alternatives', 'An open source alternative to Advanced Charts and Lightweight Charts: licenses, sizes, indicators and drawing tools side by side, and which one fits.', 'Alternatives'),
      readme('packages', 'Packages', 'Chart packages and their bundle sizes', 'What each package of Candlespan has, what a page imports from it, and how many kB that adds, minified and gzipped.'),
      readme('browsers', 'Browsers', 'Browser support and WebGL2', 'The oldest versions of Chrome, Edge, Firefox and Safari that have what the chart needs, and how it is drawn in a browser without WebGL2.'),
      guide('performance', 'WebGL chart performance with 100,000 bars', 'See measured frame times for candlestick charts, indicators, live updates and multiple charts in Chromium and Firefox, including test conditions.'),
      { path: '/security/', from: 'SECURITY.md', title: 'Security', heading: 'Report a security problem in private', description: 'How to report a vulnerability in the Candlespan chart library in private, what to say, and which versions get a fix.' },
      { path: '/licence/', from: 'LICENSE', title: 'Licence', heading: 'Apache License 2.0', description: 'The whole text of the Apache License 2.0, under which the Candlespan chart library is.' },
      { path: '/changelog/', from: 'CHANGELOG.md', heading: 'Changelog and migration notes', description: 'Follow releases across Candlespan packages, including API changes and what to use when a name or option changes.' },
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
