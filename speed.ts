// The measured times of docs/performance.md that the front page repeats.

export interface Speed {
  readonly chromium: string
  readonly firefox: string
}

const ROW = 'Moving a chart with volume, SMA, EMA, RSI and MACD'

/** Frames per second of that row: '59' and '59 to 60'. */
export function speedOf(performance: string): Speed {
  const [, chromium, firefox] = new RegExp(`^\\| ${ROW} \\| ([\\d to]+)[^|]*\\| ([\\d to]+)[^|]*\\|$`, 'm').exec(performance) ?? []
  if (!chromium || !firefox || !performance.includes('100,000 bars loaded')) throw new Error(`docs/performance.md has no such row or other conditions now: ${ROW}`)
  return { chromium: chromium.trim(), firefox: firefox.trim() }
}
