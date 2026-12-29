## Match bars by time

A bar covers a span of time: 5 seconds in the first chart, a minute in the last. When you point at a bar, each other chart shows its first bar that
shares time with it. The first line of each chart says “Selected” and the time of its bar.

Press “Exercise”. The charts now have fixed prices around 10:00. Point at 10:00:35 in the 5s chart, or go there with Shift and
the left arrow key:

| You point at | 5s | 15s | 30s | 1m |
|---|---|---|---|---|
| 5s, 10:00:35 | 10:00:35 | 10:00:30 | 10:00:30 | 10:00:00 |
| 5s, 10:01:00 | 10:01:00 | 10:01:00 | 10:01:00 | 10:01:00 |
| 1m, 10:00:00 | 10:00:00 | 10:00:00 | 10:00:00 | 10:00:00 |

In the second row a new minute begins. In the third you go the other way: twelve bars of 5 seconds lie in that minute, and the first
one is shown.

The place on the screen says nothing here. The same distance from the edge is another time in each chart, and so is the same number of a bar.

## Another symbol, and a missing bar

Tick the box in the line of the exercise. The 1m chart now has a symbol of its own, `QUIET`.

- **Point at 10:01:00.** The 1m chart shows the time and no price line. The price of one symbol says nothing about another.
- **Point at 10:00:35.** Nobody has traded `QUIET` in that minute, so there is no bar. The chart shows no crosshair, and not the nearest bar. Its first line says “Latest” as before.

| You point at | 5s | 15s | 30s | 1m, QUIET |
|---|---|---|---|---|
| 5s, 10:00:35 | 10:00:35 | 10:00:30 | 10:00:30 | no bar |

## What the charts share

`linked()` shares the symbol and the crosshair, and not the interval. [Choose what charts share](/docs/linked-charts/#what-they-share) for all charts, or
let a trader do it for each one under “Settings”. The buttons work on the chart in use, which has a frame: [one row of controls](/docs/linked-charts/#the-active-chart).

Zoom and scrolling are not shared. Your page can [set a visible time range](/docs/view/#times) for each chart. All of `linked()` is in [the API](/api/layouts/linked/).

On a narrow screen this page shows one chart at a time, so the exercise is not there. Each button destroys the chart and creates another, which takes the symbol of the one before.
