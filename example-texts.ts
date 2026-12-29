// The heading of the page of each example, and what a search engine shows of it. The title and the line below it are those of the library.

export interface ExampleText {
  readonly heading: string
  /** For the tab and the search engine, where the heading is too long: at most 47 characters. */
  readonly pageTitle?: string
  readonly description: string
}

const TEXTS: Record<string, ExampleText> = {
  everything: { heading: 'Trading chart with drawing tools and indicators', description: 'One live chart with indicators, drawings, alerts, saved layouts and a symbol search. Each control is one module in the TypeScript source.' },
  'first-chart': { heading: 'WebGL candlestick chart with volume', description: 'Run a TypeScript candlestick chart with simulated live prices and volume. Inspect the complete source and replace the example feed.' },
  'csv-candlestick-chart': { heading: 'Build a candlestick chart from a CSV file', description: 'Load an OHLC or OHLCV file in your browser. Check timestamps, find duplicate rows and plot candles with optional volume in TypeScript.' },
  indicators: { heading: 'Candlestick chart with technical indicators', description: 'Try Bollinger Bands, VWAP and stochastic indicators on a live chart. See how to add built-in studies and two custom indicators.' },
  'indicator-sets': { heading: 'Save and switch sets of indicators', description: 'Put several indicators on a chart with one press, save sets of your own, and undo the change. Includes the TypeScript for sets that you offer.' },
  'volume-studies': { heading: 'Volume profile on a candlestick chart', description: 'Explore volume by price on a candlestick chart and read the price range with the highest volume from TypeScript.' },
  'chart-types': { heading: 'Line, area, bar and Heikin-Ashi charts', description: 'Switch one live chart between candles, hollow candles, bars, a line, an area, a baseline and Heikin-Ashi.' },
  'price-scale': { heading: 'Logarithmic price scale over ten years', description: 'See ten years of prices on a logarithmic scale, switch to percent, and see what the axis does when a price falls below zero.' },
  compare: { heading: 'Compare several symbols on one chart', description: 'Add other symbols as lines in percent, give each a color or a pane of its own, and see how their correlation changes.' },
  drawings: { heading: 'Save trend lines and Fibonacci drawings', description: 'Save chart drawings in localStorage with TypeScript. Draw a line, reload, compare its times and prices, and see what a failed save reports.' },
  dates: { heading: 'Go to a date on a candlestick chart', description: 'Pick a date years ago in a calendar and return to the latest bar with one press. Also shows how your page goes to a date by code.' },
  'built-intervals': { heading: 'Build larger candles from one-minute OHLC bars', description: 'Resample 1-minute OHLC bars to 5-minute and hourly candles in TypeScript. See the source rows, a live update and a session that opens at 09:30.' },
  'by-code': { heading: 'Control a candlestick chart from your page', description: 'Set the range, fit the prices, open the list of indicators and save a picture of the chart with buttons of your own page.' },
  events: { heading: 'Trades, dividends and earnings on a chart', description: 'See buys, sells, dividends, earnings and a split at the bars where they belong, and add a kind of event of your own.' },
  'websocket-reconnect': {
    heading: 'How to recover missing candles after a WebSocket reconnect',
    pageTitle: 'WebSocket candlesticks after a reconnect',
    description: 'Disconnect a live chart, miss two candles and reconnect. See how TypeScript merges HTTP history with a newer WebSocket price.',
  },
  alerts: { heading: 'Set price alerts on a candlestick chart', description: 'Set an alert at a price and see what happens when a simulated live price gets there. The alerts are kept in the browser.' },
  'market-info': { heading: 'Market status, trading hours and halts', description: 'See whether a market is open, its hours and other facts beside a live chart. Halt the trading and see what a trader is told.' },
  settings: { heading: 'Chart settings that are kept after a reload', description: 'Change the colors, the grid and the time zone in a form, reload the page and find them again. Includes a module with settings of its own.' },
  'several-charts': { heading: 'Sync crosshairs across candlestick charts', description: 'Link four candlestick charts with different intervals. See which candle matches the pointer, when the price follows, and what a missing bar does.' },
  layouts: { heading: 'Save and switch chart layouts in the browser', description: 'Try named chart layouts with different indicators and chart types. See how local storage restores the last setup.' },
  'layouts-on-a-server': { heading: 'Synchronize chart layouts between devices', description: 'Change a layout on one device and see it on the other. Disconnect, change both and connect again. The server is simulated in the page.' },
  'your-controls': { heading: 'Custom buttons, panels and dialogs on a chart', description: 'Add a button, a panel beside the chart and a dialog of your own platform, in the look of the chart.' },
  'context-menu': { heading: 'Right-click menu on a candlestick chart', description: 'Right-click the chart, an indicator, the axis or a drawing, or press and hold with a finger. Includes a menu item of your own.' },
  'look-and-language': { heading: 'Chart themes and twelve languages', description: 'Switch between dark, light and custom colors and between twelve languages while the chart runs. A language loads when it is picked.' },
  'script-editor': { heading: 'Write an indicator beside the chart', description: 'Experimental. Write an indicator in TypeScript beside a live chart, add it to the chart, and find it again after a reload.' },
  'front-page': { heading: 'Live chart with tools that load later', description: 'The chart of our front page: search, intervals, indicators and drawing tools, each loaded in a file of its own after the first candles.' },
}

export function withText<Of extends { readonly name: string }>(example: Of): Of & ExampleText {
  const text = TEXTS[example.name]
  if (!text) throw new Error(`example-texts.ts has nothing about ${example.name}`)
  return { ...example, ...text }
}
