## One candle by hand

The panel shows five minutes and the candle that they make. All prices here are made up.

| Of the candle | Taken from its minutes |
|---|---|
| Open | the first open |
| High | the highest high |
| Low | the lowest low |
| Close | the last close |
| Volume | the sum of all volumes |

At first the volumes are 2, 3, 5, 7 and 11. The candle has 28. The minute that begins at the end of a candle
belongs to the next one: a candle from 09:30 to 09:35 has the minutes 09:30 to 09:34.

The rows are what the made-up exchange has sent. The last row is read from the chart with
[`view()`](/docs/view/#the-loaded-bars). The page adds nothing up itself, so you can check the chart by hand.

## Which intervals you can build

```ts title="main.ts"
datafeed: builtIntervals(exchange, { '5m': '1m', '1h': '1m', '1W': '1D' })
```

Each entry names an interval that your server does not have, and the one that it is made from. An interval that the server
has comes from the server, also if the table names it. Nothing can be made from a built interval: write `1m` for both
`5m` and `1h`, or `builtIntervals` throws. See [which intervals you can build](/docs/datafeed/#intervals-that-you-do-not-have),
[how to set up the menu](/docs/interval-menu/) and [the API](/api/core/built-intervals/).

It takes bars and makes longer bars. It does not make bars out of single trades.

## Why an hour can begin at 09:30

This exchange is open from 09:30 to 16:00. Choose `1h` and go back with the arrow in the panel: the first candle of a day has the
60 minutes from 09:30 to 10:30. The last one has only the 30 minutes from 15:30 to 16:00.

So the chart has to know the hours. Tick “Hide session hours”: the same exchange does not tell them any more, and the
built intervals cannot be chosen any more, because nobody knows where their candles begin. `1m` and `1D` stay, because the exchange has those itself.
[Set session hours](/docs/datafeed/#trading-hours) in what `resolveSymbol` returns.

## A minute that changes

Press “Update last minute”. A trade was reported late, so the last minute has a volume of 13 in place of 11. It has the same `time`, so it
takes the place of the one before. The candle goes from 28 to 30, and not to 41. Press again to take it back.

This candle had closed before the chart was there. For such a correction your page calls `chart.reload()`, as this one does.

The open candle needs no reload. Go to it with the right arrow in the panel: each trade sends the newest minute again, and the candle follows it.
