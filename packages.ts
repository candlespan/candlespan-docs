// The table of packages in the README: what each entry point has, which document explains it, and how large it is.

export interface EntryPoint {
  /** What a page imports: '@candlespan/core/theme'. */
  readonly name: string
  /** 'docs/theme-and-language.md'. The core has none. */
  readonly guide?: string
  /** For a page, minified and gzipped, on top of the core. */
  readonly kilobytes: number
  readonly about: string
}

export function entryPointsOf(readme: string): EntryPoint[] {
  const rows = [...readme.matchAll(/^\| .*? ?\| (.*`@candlespan\/.*) \| ([\d, ]+) \| (.+) \|$/gm)]
  if (!rows.length) throw new Error('The README has no table of packages')
  return rows.flatMap(([, names, sizes, about]) => {
    const [, guide] = /\]\((docs\/[^)]+)\)/.exec(names!) ?? []
    const kilobytes = sizes!.split(',').map(Number)
    // One number for several names counts for each of them.
    return [...names!.matchAll(/`(@candlespan\/[^`]+)`/g)].map(([, name], i) => ({ name: name!, ...(guide && { guide }), kilobytes: kilobytes[i] ?? kilobytes[0]!, about: about!.trim() }))
  })
}

/** What the README says and test/size.ts does not measure, one kB apart at most: 'README.md: @candlespan/core has 60 kB, not 58'. */
export function wrongSizes(entries: readonly EntryPoint[], report: string): string[] {
  const measured = new Map([...report.matchAll(/^(@candlespan\/[\w/-]+)(?::| adds) .* minified, ([\d.]+) kB gzip/gm)].map(([, name, size]) => [name!, Number(size)]))
  return entries.flatMap(({ name, kilobytes }) => {
    const size = measured.get(name)
    if (size === undefined) return [`README.md: test/size.ts does not measure ${name}`]
    return Math.abs(size - kilobytes) > 1 ? [`README.md: ${name} has ${size} kB, not ${kilobytes}`] : []
  })
}
