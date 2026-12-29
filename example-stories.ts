// What the pages of the examples say besides the code, and what they belong to.

export interface Story {
  /** One thing to do, and what happens then. */
  readonly try: string
  readonly how: string
  /** How the lines of main.ts begin that matter, in their order. A list of two is from one line to another. */
  readonly lines: readonly (string | readonly [from: string, to: string])[]
}

export const STORIES: Readonly<Record<string, Story>> = {
  'first-chart': {
    try: 'Point at a candle, or tap it. The line above the chart shows the open, high, low and close of that candle, and the row of the volume shows its volume.',
    how: '`createChart` takes an element of your page and the options. The `datafeed` gives it the history and the live prices, and everything besides the candles is a module, such as `volume()`.',
    lines: ['import { createChart }', 'import { volume }', ['createChart(', '})']],
  },
  drawings: {
    try: 'Pick the trend line in the bar on the left (on a phone, press the pencil), then press two places on the chart. The panel shows the day and the price of both ends. Press “Reload the page”: your line is there again, with the same numbers.',
    how: '`localSaved` keeps the drawings in the localStorage of this browser. The chart starts with `saved` and gives each change to `onSave`. These lines are all that saving needs.',
    lines: ['import { localSaved }', 'const { saved,', '...(last ??', 'saved,', 'onSave: save,', 'onChange: moved,', 'modules: [drawings('],
  },
  indicators: {
    try: 'Press “Indicators” above the chart, type RSI and press Enter. The RSI is on the chart, in a pane of its own.',
    how: '`available` is what a trader finds in the list: here all built-in indicators and two that the example defines itself. `initial` is what is on the chart at first, and `add` does from your code what the list does.',
    lines: ['import { builtIn, indicators }', 'available: [', 'initial: [', 'chart.modules.indicators?.add('],
  },
  'several-charts': {
    try: 'Point at a candle in one chart. The others show the same time, each with its own bar. Then press “ZETA” at the top, and all charts have the new symbol. A phone shows one chart at a time.',
    how: 'All charts get the same `linked()` object as a module. It shares the symbol and the crosshair, and each chart keeps an interval of its own. `placeRow` puts one row of buttons above all of them.',
    lines: ['import { linked }', 'const link = linked()', "link.placeRow(element('row'))", 'modules: [...createModules(), link],'],
  },
  'built-intervals': {
    try: 'The panel shows the five minutes that make one candle. Press another candle, or use the arrows, to see its minutes. Then press “Update last minute”: the volume of the candle goes from 28 to 30.',
    how: 'The exchange of this page has only bars of a minute and of a day. `builtIntervals` returns the same datafeed with more intervals, and the browser builds those, also live.',
    lines: ['import { builtIntervals', 'const built: BuiltFrom', 'datafeed: builtIntervals('],
  },
  'volume-studies': {
    try: 'Drag the chart to the right. The profile counts the bars in view again, and “POC” above the chart shows where most was traded now.',
    how: '`volumeStudies()` needs only the volume of your bars. The numbers are estimates, because a bar does not say at which of its prices most was traded. `watchValues` gives them to your page.',
    lines: ['import { volumeStudies }', 'volumeStudies({', ['studies.watchValues(', '})']],
  },
  layouts: {
    try: 'Choose “Line” as the type of the chart. That makes the first layout, “My layout”. Press its button, then “New empty layout”, give it a name and press “Create”: the new layout has candles. Go back to “My layout”, and the line is there again.',
    how: '`layoutStore` has the layouts of one trader, and `localLayouts` keeps them in this browser. The `layouts` module adds the button and stores each change, so nobody has to press “Save”.',
    lines: ['import { layouts, layoutStore }', 'import { localLayouts }', 'const store = layoutStore(', '...(store.last(', 'layouts({ store'],
  },
  'layouts-on-a-server': {
    try: 'Each chart is a device of the same trader. Put the SMA on the first chart: that makes “My layout”, and the second chart gets it. Untick “Connected to the server”. On the first chart press “Layouts”, then “Rename”, call the layout “Morning”, and add the RSI. The second chart stays as it is. Tick the box again: after some seconds it has the new name and the RSI.',
    how: '`layoutStore` keeps the layouts in the browser with `localLayouts` and sends each change to `storage`. Without a connection it keeps the changes and tries again. The server answers with one call, `applyLayouts`. Below, the tab `layouts-on-a-server/main.ts` has the two devices, and `layouts-on-a-server/made-up-server.ts` has what your own server does.',
    lines: ['import { layouts, layoutStore }', 'import { localLayouts }', 'const storage = createServer(', ['const store = layoutStore({', '})'], 'await store.ready()', '...(store.last(', 'modules: [indicators('],
  },
}

/** What an example needs from the packages besides its imports, as a command. */
export const EXTRA_STEPS: Readonly<Record<string, string>> = {
  'script-editor': 'mkdir public\ncp node_modules/@candlespan/scripts/dist/sandbox.html public/\ncp -r node_modules/@candlespan/scripts/dist/monaco public/candlespan-monaco',
}

/** The guides and the pages of the API that an example shows. They link back to it. */
export const SUBJECTS: Readonly<Record<string, readonly string[]>> = {
  everything: ['/docs/using-modules/', '/api/core/'],
  'first-chart': ['/docs/first-chart/', '/docs/volume/', '/api/core/', '/api/indicators/volume/'],
  'csv-candlestick-chart': ['/docs/datafeed/', '/docs/volume/', '/api/core/'],
  indicators: ['/docs/indicators/', '/api/indicators/'],
  'indicator-sets': ['/docs/indicators/', '/api/indicators/sets/'],
  'volume-studies': ['/docs/volume-studies/', '/api/indicators/volume-studies/'],
  'chart-types': ['/docs/chart-types/', '/api/chart-types/'],
  'price-scale': ['/docs/scales/', '/api/chart-types/scales/'],
  compare: ['/docs/compare/', '/api/compare/'],
  drawings: ['/docs/drawings/', '/docs/saving/', '/api/drawings/', '/api/core/storage/'],
  dates: ['/docs/navigation/', '/api/toolbar/navigation/'],
  'built-intervals': ['/docs/interval-menu/', '/api/core/built-intervals/', '/api/toolbar/interval-menu/'],
  'by-code': ['/docs/view/', '/docs/picture/', '/api/core/view/', '/api/toolbar/picture/'],
  events: ['/docs/events/', '/api/events/'],
  'websocket-reconnect': ['/docs/datafeed/', '/api/core/', '/api/core/view/'],
  alerts: ['/docs/alerts/', '/api/alerts/'],
  'market-info': ['/docs/market-info/', '/api/market-info/'],
  settings: ['/docs/chart-settings/', '/api/toolbar/chart-settings/'],
  'several-charts': ['/docs/linked-charts/', '/api/layouts/linked/'],
  layouts: ['/docs/layouts/', '/api/layouts/'],
  'layouts-on-a-server': ['/docs/layouts/', '/api/layouts/'],
  'your-controls': ['/docs/custom-button/', '/docs/custom-panel-and-dialog/', '/api/core/custom-button/', '/api/core/custom-panel/', '/api/core/custom-dialog/'],
  'context-menu': ['/docs/context-menu/', '/api/context-menu/'],
  'look-and-language': ['/docs/theme-and-language/', '/api/core/theme/', '/api/core/i18n/'],
  'script-editor': ['/docs/script-editor/', '/docs/sandbox/', '/api/scripts/', '/api/scripts/editor/'],
}
