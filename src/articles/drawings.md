## The ends are times and prices

The panel lists each drawing with the day and the price of its ends. That is what is stored, and never a place in the
picture. So another window size or zoom changes neither, and after a reload the numbers are the same. Drag an end, and its
row changes. Fibonacci levels have two ends too: the levels between them are counted from those. [What is saved of a drawing](/docs/drawings/#what-is-saved)
has the details.

The prices are made up, and the same at each visit.

## What the reload brings back

`localSaved` takes two names: your id of the user, and a name for the chart. What is stored is found by them, so neither may ever
change. They are not a protection: whoever uses this browser can read it.

- `saved` and `save` have what is set in the chart, such as the drawings.
- `last` and `moved` have the symbol, the interval and the zoom. They come back only because the chart begins with `last`.

## Another symbol

Press “ZETA”. The two symbols have the same made-up prices here, and your line is still not there: a drawing
belongs to its symbol. Press “ACME”, and it is back. It belongs to the user and not to one chart, so opening another
[layout](/docs/layouts/#what-a-layout-has) does not remove it.

## When the browser does not store it

Storage can be full or blocked. Tick “Simulate a failed save” and draw another line. `onSave` throws now, and the panel shows what the
chart gives to `onError`: the code `save-failed`, with the reason. The line stays on the chart, but a reload would lose it.

Untick it. The chart gets an `onSave` that works, and stores everything that was waiting. Without a new `onSave` it tries again with
the next change. See [when it is not saved](/docs/saving/#when-it-is-not-saved).

`onSave` has to answer at once. To [save changes on your server](/docs/saving/#on-your-server), put them in a queue. All tools
are in the [drawing tools API](/api/drawings/).
