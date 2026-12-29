// What stands below a declaration of the API: the guides that explain it, and the types of the same page that it names. The guides lead back.

/**
 * For the address of a name, what a link says and where it leads: a heading of a document, or the document that declares the name itself.
 * The build fails when one of them is gone.
 */
export const EXPLAINED: Readonly<Record<string, readonly (readonly [text: string, target: string])[]>> = {
  '/api/core/#Datafeed': [['Datafeed', 'docs/datafeed.md'], ['Rules', 'docs/datafeed.md#rules'], ['Gaps and reconnects', 'docs/datafeed.md#gaps']],
  '/api/core/#ChartOptions': [['Each option and its default', 'docs/options.md#options'], ['Look and input', 'docs/options.md#look-and-input']],
  '/api/core/#ChartErrorCode': [['What each code means', 'docs/options.md#errors'], ['What a trader sees and what to do', 'docs/datafeed.md#what-you-see-and-what-to-do']],
}

const nameOf = (address: string) => address.split('#')[1]!

/** The text of a guide with a link back to each name that it explains: below the block that declares it, or below the first of its headings in the list. */
export function withApiLinks(text: string, from: string, anchorsOf: (text: string) => ReadonlySet<string>): string {
  const lines = text.split('\n')
  for (const [address, guides] of Object.entries(EXPLAINED)) {
    const target = guides.map(([, target]) => target).find((target) => target.split('#')[0] === from)
    if (!target) continue
    const anchor = target.split('#')[1]
    const start = lines.findIndex((line) => (anchor ? /^##+ /.test(line) && anchorsOf(line).has(anchor) : line.startsWith(`export interface ${nameOf(address)} `)))
    if (start < 0) throw new Error(`${target} has no place for the link to ${address}`)
    lines.splice((anchor ? start : lines.indexOf('```', start)) + 1, 0, '', `API: [${nameOf(address)}](${address})`)
  }
  return lines.join('\n')
}

/** Types begin with a large letter, and a field that does so has a colon. */
const typesIn = (code: string) => new Set(code.replace(/\/\*\*.*?\*\/|'[^'\n]*'/gs, '').match(/\b[A-Z]\w*\b(?!\??:)/g))

/** The row below the declaration of `name`, or nothing. `names` are all of the page, and `guides` have the addresses of the site. */
export function rowBelow(name: string, code: string, names: readonly string[], guides: readonly (readonly [text: string, address: string])[]): string {
  const types = [...typesIn(code)].filter((type) => type !== name && names.includes(type)).map((type) => [type, `#${type}`] as const)
  // The search shows the parts of a page that have a name most often, so a mention in another row must not count.
  const parts = [['<span>Guide', guides], ['<span data-pagefind-ignore>Types', types]] as const
  const shown = parts.filter(([, links]) => links.length).map(([start, links]) => `${start}: ${links.map(([text, address]) => `<a href="${address}">${text}</a>`).join(', ')}</span>`)
  return shown.length ? `\n<p class="related">${shown.join(' ')}</p>\n` : ''
}
