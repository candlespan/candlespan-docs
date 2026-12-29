A socket that is open again has told you nothing about the minutes it was away. Press “Disconnect” in the example above and follow the steps. The first new price after the break is easy to get right. The last change to the candle that was open when the connection failed is easy to lose.

In the example the chart shows a close of 102 for 10:00 when the connection drops. That candle goes on without the chart and closes at 103. Two more, 10:01 and 10:02, come and go. So when a price for 10:03 arrives and the chart moves again, three of its four candles can still be wrong.

## Which price wins

The chart asks for the newest history as soon as the connection is back. The answer takes a moment, and a live bar can overtake it. Then two sources disagree about the same candle:

| Candle opens | Chart before the break | History, asked at 10:03 | Live bar, sent after it | Right |
|---|---|---|---|---|
| 10:00 | 102 | 103 | | 103 |
| 10:01 | | 101 | | 101 |
| 10:02 | | 104 | | 104 |
| 10:03 | | 104 | 105 | 105 |

Neither source is right about everything. If the history replaces the whole chart, the price goes back from 105 to 104. If you keep only the live bars, two minutes are missing and 10:00 stays at 102.

The rule of Candlespan is short. **For a closed candle the history wins**, because it was asked for after the break. **For the last candle in the history, a live bar that came after the break wins**, because that candle is still open. The old 102 came over a socket too, but before the break, so it has no such right.

Until the answer is there, the chart keeps its old candles and says “Not live”. It does not show 105 yet: a price that moves would hide that the candles before it are missing. [What a late history page means](/docs/datafeed/#gaps) has the cases that are less tidy, such as a candle that your server corrects later, or a history that never has the open one.

To see whether your own chart gets there too, [check your feed](/docs/datafeed/#check-your-feed) in four short steps. To compare them in code, as the table in the example does, [read the loaded bars](/docs/view/#the-loaded-bars).

## What your datafeed has to do

The chart knows nothing of your socket. These four things are yours:

- **Name a candle by the time it opens.** A trade at 10:00:45 belongs to the candle of 10:00:00. With the time of the trade as its `time`, each trade would begin a candle of its own.
- **Send the whole candle with every change**: open, high, low, close, and the volume so far if you have one. The chart then replaces the candle, so a message that comes twice does no harm, and the next one makes up for a lost one.
- **Call `onReconnect()` when the server follows the symbol, not when the socket opens.** Between those two moments a price can change. If the chart asks for history too early, that price is in neither of the two.
- **Notice silence.** A connection can die without a word. Let the server send a ping, and call `onDisconnect()` when nothing has come for a while.

The history has one duty: **return the open candle too, and nothing from a cache.** If an old page ends exactly with the last candle on the chart, a quiet market looks the same. The chart has to believe it, and shows an old price as live.

[Copy the WebSocket adapter](https://github.com/candlespan/candlespan/blob/v0.1.1/examples/websocket/datafeed.ts) if you start from nothing. It is one file. It waits for a `ready` message of the server, gives up a connection after 15 seconds of silence, and opens a new one after 1 second, then 2, 4 and up to 30.

## When the history fails as well

After an outage everybody reconnects at once, and the server for the history may be the next to fall. Press “Three requests fail” in the example and go through the steps again.

The chart asks at once, then after 1 and after 2 more seconds. When the third request has failed, it changes its mind: a price that stands still is worse than a hole that it tells you about. So it shows 105 next to the old 102, stays “Not live” and goes on asking. The next good answer fills the hole.

This is why a server should answer with an error when it has a problem. An empty list means something else, that there is no older history, and the chart would stop asking for older candles.

A long break needs more than one request. The chart first asks for the newest 100 candles. If those do not reach the ones it has, it goes back in pages of 1,000, up to 20 pages in all. If that is not enough, the new candles replace the old ones, and the older history loads again when somebody scrolls there.

## Wire a real server

Here is a server that you can stop yourself. It speaks the protocol of the adapter, with made-up prices. You need Node 22.12 or newer. In an empty folder:

```sh title="Terminal"
npm install @candlespan/core ws
npm install --save-dev vite
cp node_modules/@candlespan/core/examples/websocket/datafeed.ts .
```

Then add two files:

```js title="server.mjs"
import { createServer } from 'node:http'
import { WebSocketServer } from 'ws'

const MINUTE = 60_000
const symbol = { id: 'ACME', name: 'ACME', tickSize: 0.01, timezone: 'Etc/UTC', intervals: ['1m'] }

// A made-up price for each second. It needs only the clock, so after a restart the server knows the minutes it was away.
const priceAt = (time) => Math.round(10_000 + 300 * Math.sin(time / 9e5) + 60 * Math.sin(time / 41_000)) / 100
const openTime = () => Math.floor(Date.now() / MINUTE) * MINUTE

function barAt(time) {
  const prices = []
  for (let t = time; t < time + MINUTE && t <= Date.now(); t += 1000) prices.push(priceAt(t))
  return { time, open: prices[0], high: Math.max(...prices), low: Math.min(...prices), close: prices.at(-1) }
}

const server = createServer((request, response) => {
  const { pathname, searchParams } = new URL(request.url, 'http://localhost')
  const answer = (code, body) => {
    console.log(code, request.url)
    response.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }).end(JSON.stringify(body))
  }
  if (pathname === '/symbols/ACME') return answer(200, symbol)
  if (pathname !== '/bars') return answer(404, {})
  const end = Number(searchParams.get('before') ?? openTime() + MINUTE) // the open bar too, if there is no `before`
  const limit = Math.min(Number(searchParams.get('limit')), 1000)
  answer(200, Array.from({ length: limit }, (_, i) => barAt(end - (limit - i) * MINUTE)))
})

new WebSocketServer({ server, path: '/live' }).on('connection', (socket) => {
  const send = (message) => socket.send(JSON.stringify(message))
  let open = openTime()
  const prices = setInterval(() => {
    if (openTime() > open) send({ type: 'bar', bar: barAt(open) }) // the last price of the minute that has just ended
    open = openTime()
    send({ type: 'bar', bar: barAt(open) })
  }, 1000)
  const pings = setInterval(() => send({ type: 'ping' }), 5000)
  socket.on('close', () => [prices, pings].forEach(clearInterval))
  send({ type: 'ready' }) // from now on every change is sent, so the chart can ask for history
})

server.listen(4000, '127.0.0.1', () => console.log('http://127.0.0.1:4000'))
```

```html title="index.html"
<!doctype html>
<title>My server</title>
<div id="chart" style="height: 480px"></div>
<script type="module">
  import { createChart } from '@candlespan/core'
  import { createDatafeed } from './datafeed.ts'

  createChart(document.querySelector('#chart'), {
    symbol: 'ACME',
    interval: '1m',
    datafeed: createDatafeed('http://127.0.0.1:4000'),
  })
</script>
```

Start the server, and the page in a second terminal:

```sh title="Terminal"
node server.mjs
npx vite --open
```

1. Wait until the price moves. Then stop the server with Ctrl+C. The chart keeps its last price and says “Not live”.
2. Leave it off until a minute or two have passed, and run `node server.mjs` again.
3. The adapter tries again after 30 seconds at the latest. The server prints a request with `limit=100`, “Not live” goes away, and the missed candles are there.

Ctrl+C in both terminals ends it all. The server accepts connections from your own computer only, and lets every page read its prices. A real one also needs `https`, `wss` and a check of who is asking.

## Clean up

The loop that reconnects should live only as long as the chart that needs it. `subscribeBars` returns a function, and the chart calls it when somebody picks another symbol or when the chart is destroyed. Stop the timer there, take the handlers off the socket and close it. Otherwise each symbol leaves a connection behind.

Try it before you ship: break the connection, choose another symbol while the page is still trying, and look at the network tab. Nobody should ask for the old one again.
