## What to try

Start with the three rows above. Change the last `101` to `102`, press “Plot” and look at the close in
the legend. Then press “Try duplicate time”: the text names both lines, and the chart keeps the last good
rows. Your own file works the same way. The page reads it in your browser and sends it nowhere.

## The format

```text title="sample.csv"
time,open,high,low,close,volume
1767261600000,100,103,99,102,12
1767261660000,102,105,101,104,8
1767261720000,104,104,100,101,15
```

| Part | What the example reads |
|---|---|
| First line | The names `time`, `open`, `high`, `low` and `close`, in any order. `volume` can be missing, and then there is no volume below the candles |
| Between cells | A comma. No semicolons, no tabs and no quotes |
| End of a line | LF or CRLF. Empty lines at the end are fine |
| `time` | When the bar opens, in UTC, as Unix milliseconds. Tick “Times are in seconds” for seconds |
| Prices and volume | `100` or `100.25`, with a point. No blank cells |
| Order | The oldest row first, and each time once |
| File | UTF-8 text, 2 MB at most |

In some countries Excel puts semicolons between the cells. The example says so and does not guess. It also stops at a
price that cannot be: a high below the low, or an open or a close outside of them. The chart itself
checks less, see the [rules for OHLC bars](/docs/datafeed/#rules).

## How a row becomes a bar

The second row of prices opens at 10:01 UTC on 1 January 2026. In `csv.ts` it becomes this `Bar`:

```ts title="One bar"
{ time: 1767261660000, open: 102, high: 105, low: 101, close: 104, volume: 8 }
```

`datafeed.ts` gives the bars to the chart. It starts with the newest 1,000, and each page has its oldest bar first. When you drag the
chart to the right, it asks for bars from before the ones that it has. That time is `before`, and a bar that opened exactly then
must not come again:

```ts title="datafeed.ts"
async getBars({ before = Infinity, limit }) {
  return bars.filter(({ time }) => time < before).slice(-limit)
},
```

A file gets no new prices. So `subscribeBars` calls `onDisconnect`, and the chart says “Not live”. Without
that call the last close would look like the price of now.

The span of one bar comes from the smallest distance between two rows. Look at the line below the buttons: it says what
the example has found, with the first and the last time in UTC. For days, `time` has to be midnight UTC.

## Three common mistakes

1. **Seconds in place of milliseconds.** `1767261600` is a day in January 1970 when a program reads it as milliseconds.
   `Date.now()` in JavaScript gives milliseconds, `time.time()` in Python gives seconds. The example refuses
   milliseconds from before March 1973, because they are nearly always seconds. For prices that old, write seconds.
2. **Local time in place of UTC.** No code can see this mistake, because the numbers look right. Compare the first time
   below the buttons with a bar that you know. If it is some hours off, correct it where the file is made.
3. **The newest row first.** Many exports begin with today. Sort the rows by time before you save the file. The example does not turn
   them around, because a wrong order can also mean that two files were put together.

## From the file to a server

Keep the chart and change `datafeed.ts`. `getBars` asks your server with `before` and `limit` in place of the array,
and `subscribeBars` hands over live bars and says when the connection is lost. The [datafeed guide](/docs/datafeed/)
has the rules and a file to copy.

- [Add a volume pane](/docs/volume/) shows its colors and its place.
- [Turn one-minute bars into five-minute candles](/examples/built-intervals/) in the browser, without another file.
