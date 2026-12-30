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
    lines: ['import { localSaved }', 'const { saved,', '...(last ??', 'saved,', 'onSave: save,', 'onChange: moved,', ['modules: [', '}),'], '],'],
  },
  indicators: {
    try: 'Press “Indicators” above the chart, type RSI and press Enter. The RSI is on the chart, in a pane of its own.',
    how: '`available` is what a trader finds in the list: here all built-in indicators and two that the example defines itself. `initial` is what is on the chart at first, and `add` does from your code what the list does.',
    lines: ['import { builtIn, indicators }', 'available: [', ['initial: [', '],'], 'chart.modules.indicators?.add('],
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
    lines: ['import { layouts, layoutStore }', 'import { localLayouts }', 'const storage = createServer(', ['const store = layoutStore({', '})'], 'await store.ready()', '...(store.last(', ['modules: [', '],']],
  },
  everything: {
    try: 'Press the button with the two candles and pick “Line”. The button “Layouts” now says “My layout”, because the change is kept. Reload the page: the line is still there.',
    how: 'Each control is one module in the list `modules`, and the buttons stand in the order of that list. Import only the modules that you need, and a bundler leaves out the others. `layoutStore` keeps the symbol, the interval and what the modules have on the chart, and `store.last` gives it to the next chart.',
    lines: ['import { createChart }', 'const store = layoutStore(', '...(store.last(', 'chartType({', 'indicators({', 'layouts({ store', 'more(),'],
  },
  'indicator-sets': {
    try: 'Press “Indicators”, then “Indicator sets”, then “Trend”. Two moving averages and the RSI take the place of the MACD. “Undo” brings the MACD back.',
    how: '`available` of `indicatorSets` has the sets that you offer to every trader. Each names the ids of indicators and the inputs that differ from the defaults. A set of a trader is saved under the id of that `user`, in the browser or on your server.',
    lines: ['import { indicatorSets }', ['sets: indicatorSets({', '}),']],
  },
  'chart-types': {
    try: 'Press the button above the chart and pick “Baseline”. It asks for a price. Type 101 and press “Set”: the line has one color above that price and another one below it.',
    how: '`chartType` adds the button. `available` has the types of the list, and the first one is on the chart until a trader picks another. All types draw the same bars, so your datafeed does not change.',
    lines: ['import { area,', 'chartType({'],
  },
  'price-scale': {
    try: 'Press “Log” and pick “Linear”. The first years become a flat line at the bottom, because the price has grown more than a hundredfold since. Pick “Logarithmic” again, then press the symbol and pick OIL. Its price was below zero for a week, so the axis becomes linear, and the chart says why.',
    how: '`priceScale` adds the button. On a logarithmic scale the same percentage has the same height, at 500 and at 50,000. `onChange` of the module tells what a trader has chosen, and `onChange` of the chart what the axis really is, which differs below zero.',
    lines: ['import { priceScale }', ['priceScale({', '}),'], 'onChange: ({ scale'],
  },
  compare: {
    try: 'Press the plus above the chart, type ZETA and press Enter. A third line is on the chart, and the axis shows percent, so that a symbol at 50 and one at 80,000 can be read together. Drag the chart, and each percentage is counted again from the first bar in view.',
    how: '`compare` loads the history of each symbol with the datafeed of the chart. `search` fills the list, `initial` is what is there at first, and `max` limits how many subscriptions a trader can open. The pane below is an indicator, `correlation`.',
    lines: ['import { compare }', 'import { correlation,', ['compare({', '}),'], 'indicators({ available: [correlation('],
  },
  dates: {
    try: 'Press “Show the split”. The chart loads the older days, goes to 31 August 2020 and marks that day. The button in the corner of the plot goes back to the latest bar. The calendar above the chart goes to any other day.',
    how: '`navigation()` adds the calendar and the way back. `goTo` does the same from your page, for example from a list of events. It resolves to `false` when the prices do not reach back so far, or when the trader has moved the chart in the meantime.',
    lines: ['import { navigation }', 'navigation(),', ['async function showSplit()', '}']],
  },
  'by-code': {
    try: 'Press “Month”, then “Year”. The text beside the buttons shows the first and the last day in view. Drag the chart, and it follows. “Indicators” opens the list of the chart below a button of the page.',
    how: 'The buttons belong to the page, and `controls: false` leaves out those of the chart. `view()` gives the range in view: `watch` tells of each change, and `set` moves the chart and loads the older bars that it needs.',
    lines: ['import { view }', 'indicators({ available', 'picture({ controls', 'view(),', ['modules.view.times.watch(', '})'], 'const isShown ='],
  },
  events: {
    try: 'Press “Buy 5”. An arrow is at the newest bar, as when an order of yours is filled. Then press “Events”: the list has all trades, dividends, earnings and ratings in view, those to come, and a switch for each kind.',
    how: 'Your `source` answers `getEvents` for a range of time and tells of new ones with `watch`. The chart places each at its bar, and puts those that would cover each other into one mark with a number. `rating` is a kind that this page adds with a label and a letter of its own.',
    lines: ['import { events }', 'const source =', ['events({', '}),']],
  },
  alerts: {
    try: 'Point at a price near the newest one and press the plus at the axis (on a phone, press and hold at that price), then “Add alert at” that price, then “Save”. A line with a bell is at the price. When the simulated price gets there, the chart tells you and the line leaves.',
    how: '`alerts` draws the lines and has the form and the list. `source` says where the alerts are and who watches the prices. `localAlerts` keeps them in this browser and works only while the page is open. With a `source` of your own, your server watches.',
    lines: ['import { alerts }', 'import { localAlerts }', 'alerts({ source'],
  },
  'market-info': {
    try: 'Press “Halt trading”. The panel and the line below the name of the symbol say that trading is halted and why. Close the panel and press the button again: the line above the candles changes too.',
    how: '`marketInfo` shows what your `source` says about the symbol: its hours, its status and rows of your own. The chart counts the time until the next change itself. `pinned` is a text that stays in sight at the end of the panel.',
    lines: ['import { marketInfo }', ['marketInfo({', '}),'], 'chart.modules.marketInfo?.open()'],
  },
  settings: {
    try: 'Switch “Grid” off and reload the page. The grid is still off. “Default” beside a setting brings back the first value.',
    how: '`chartSettings()` makes the form from what the chart and its modules say can be set, so a module of your own, here `roundLevels`, has its part in it. `localSaved` keeps the values, and what is in `fixed` cannot be changed by a trader.',
    lines: ['import { chartSettings }', 'import { localSaved }', 'const mine = localSaved(', 'roundLevels(),', 'chartSettings(),', 'saved: mine.saved,', 'onSave: mine.save,', 'fixed: ['],
  },
  'your-controls': {
    try: 'Press “Deposit”. A form of the page opens in a dialog of the chart, and Escape closes it. “News of today” shuts and opens the panel beside the candles.',
    how: '`customButton`, `customPanel` and `customDialog` are one module each. The chart gives your function an empty element, and you fill it with plain DOM or with a component of your framework. The function that you return ends it when the panel closes.',
    lines: ['import { customButton }', 'import { customDialog }', 'import { customPanel', ['const news: Content =', '})'], '}', ['customButton({', '}),'], 'customPanel({', ['customDialog({', '}),']],
  },
  'context-menu': {
    try: 'Right-click the chart, or press and hold with a finger, and pick “Add alert at this price”. The text of the page has the symbol and the price. Then right-click the name of an indicator or the price axis: each has actions of its own.',
    how: '`contextMenu()` asks the other modules what they offer at that place, so a module that you leave out has no items. `customMenuItem` adds one of yours, and its `onPress` gets the price at the pointer.',
    lines: ['import { contextMenu,', 'contextMenu(),', ['customMenuItem({', '}),']],
  },
  'look-and-language': {
    try: 'Press “Another look” several times: it goes through a light look, green and red candles, colors of the page, and back to the dark one. Then press “日本語”. The words and the dates of the chart are Japanese, and the chart keeps its place.',
    how: 'A look and a language are modules too. `chart.update` with a new list changes only those that differ, so the indicators stay. Each language is a file of its own, and the `import()` loads it when somebody picks it.',
    lines: ['import { language,', 'import { dark,', 'theme({ ...dark,', 'const modules = ()', ['function show(', '}']],
  },
  'script-editor': {
    try: 'Press “Add to chart”. The script beside the chart draws two moving averages. Change the number after `default` in the line of `fast` and press “Save”, or reload the page: the script is still there.',
    how: '`scripts` runs the code of a trader in the file `sandbox.html`, apart from your page. `scriptEditor` is the editor, and `traderScripts` in the list of the indicators puts the scripts below yours. `localScripts` keeps them in this browser.',
    lines: ['import { scripts }', 'import { scriptEditor }', ['const traderScripts = scripts({', '})'], 'const editor = scriptEditor(', 'indicators({ available: [sma, traderScripts] })', 'editor,'],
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
