// The measured times of docs/performance.md that the front page repeats.

export interface Speed {
  readonly bars: string
  readonly chromium: string
  readonly firefox: string
}

const ROW = 'Moving a chart with volume, SMA, EMA, RSI and MACD'

/** Frames per second of that row: '59' and '59 to 60'. */
export function speedOf(performance: string): Speed {
  const [, chromium, firefox] = new RegExp(`^\\| ${ROW} +\\| ([\\d to]+)[^|]*\\| ([\\d to]+)[^|]*\\|$`, 'm').exec(performance) ?? []
  const bars = /([\d,]+) bars loaded/.exec(performance)?.[1]
  if (!chromium || !firefox || !bars) throw new Error(`docs/performance.md has no such row or other conditions now: ${ROW}`)
  return { bars, chromium: chromium.trim(), firefox: firefox.trim() }
}
