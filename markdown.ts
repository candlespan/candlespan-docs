// Turns documents of the repository into pages. Pure functions: the files come in through parameters.
import { posix } from 'node:path'
import type { Page } from './pages.ts'

export interface Source {
  /** The text of a file, from the root of the repository. */
  read(path: string): string
  isThere(path: string): boolean
  /** The ids of the headings of a document, as GitHub makes them. */
  anchorsOf(text: string): ReadonlySet<string>
  /** 'https://github.com/…', for a file that is no page. */
  readonly repository: string
  /** The tag of an older version, whose pages are below '/v0.1.0/'. */
  readonly older?: string
  /** The tag that has this file as it is here. Missing or undefined: only the main branch has it. */
  tagOf?(path: string): string | undefined
}

const FENCE = /^```.*?^```$/gms

/** A plain text whose lines end at 80 characters, as paragraphs that fit every screen. */
const proseOf = (text: string) => text.trim().split(/\n\s*\n/).map((part) => part.trim().replace(/\s+/g, ' ').replace(/^(\d+)\./, '$1\\.')).join('\n\n') + '\n'

/** The document without its title, or only the sections that the page has. */
export function bodyOf(page: Page, text: string): string {
  if (!page.from.endsWith('.md')) return proseOf(text)
  if (!page.sections) return text.replace(/^# .+\n+/, '')
  // A `## ` inside of code is no heading.
  const starts = [...text.replace(FENCE, (code) => code.replace(/[^\n]/g, ' ')).matchAll(/^## (.+)$/gm)]
  return page.sections
    .map((name) => {
      const at = starts.findIndex(([, heading]) => heading === name)
      if (at < 0) throw new Error(`${page.from} has no section "${name}", and ${page.path} needs it`)
      return text.slice(starts[at]!.index, starts[at + 1]?.index)
    })
    .join('')
    // The title says it already.
    .replace(new RegExp(`^## ${page.title}\n+`), '')
}

/** Where a link of a document leads on the site. Throws when there is no such file or heading. */
export function addressOf(target: string, from: Page, pages: readonly Page[], source: Source): string {
  if (/^https?:\/\//.test(target)) return target
  const [file, anchor] = target.split('#') as [string, string?]
  const path = file ? posix.join(posix.dirname(from.from), file) : from.from
  const dead = () => new Error(`${from.from}: nothing is at ${target}`)
  if (!source.isThere(path)) throw dead()
  if (anchor && !source.anchorsOf(source.read(path)).has(anchor)) throw dead()

  const has = (page: Page) => !anchor || source.anchorsOf(bodyOf(page, source.read(path))).has(anchor)
  const isTitle = (page: Page) => page.sections?.some((name) => name === page.title && source.anchorsOf(`## ${name}`).has(anchor ?? '')) ?? false
  // A page with some sections of a document is no answer to a link to the whole of it.
  const base = source.older ? `/${source.older}` : ''
  const page = pages.find((each) => each.from === path && (has(each) || isTitle(each)) && (anchor || !each.sections))
  if (page) return `${page === from && anchor ? '' : base + page.path}${anchor && has(page) ? `#${anchor}` : ''}`
  const [, example] = /^examples\/gallery\/([\w-]+)\/?$/.exec(path) ?? []
  // Only the newest version has running examples.
  if (example && !source.older) return `/examples/${example}/`
  return `${source.repository}/blob/${source.older ?? source.tagOf?.(path) ?? 'main'}/${path}${anchor ? `#${anchor}` : ''}`
}

/** With other targets of its links. What is code stays as it is. */
const withTargets = (text: string, change: (target: string) => string) =>
  text.replace(/^```.*?^```$|`[^`\n]+`|\]\(([^)]*)\)/gms, (all, target?: string) => (target === undefined ? all : `](${change(target)})`))

/** With links that work on the site. */
export const withAddresses = (text: string, from: Page, pages: readonly Page[], source: Source) => withTargets(text, (target) => addressOf(target, from, pages, source))

/** For whoever reads Markdown: a link to one of `paths` leads to its Markdown, also one with the whole address of the site. */
export function withMarkdownLinks(text: string, paths: ReadonlySet<string>, site: string): string {
  return withTargets(text, (target) => {
    const start = site && target.startsWith(`${site}/`) ? site : ''
    const [path, anchor] = target.slice(start.length).split('#') as [string, string?]
    return paths.has(path) ? `${start}${path}index.md${anchor ? `#${anchor}` : ''}` : target
  })
}

const LANGUAGES: Record<string, string> = { sh: 'Terminal', ts: 'TypeScript', tsx: 'TSX', html: 'HTML', css: 'CSS', json: 'JSON', vue: 'Vue', svelte: 'Svelte', md: 'Markdown' }

/** Each block of code gets a name: that of its file when the text before it ends with ":" and names exactly one, or that of its language. */
export function withNamedCode(text: string): string {
  let before = ''
  return text
    .split(/(^```.*?^```$)/gms)
    .map((part, i) => {
      if (i % 2 === 0) return (before = part)
      const [, language] = /^```(\w+)$/m.exec(part) ?? []
      if (!language) return part
      const said = before.trimEnd().split('\n\n').at(-1)!
      const files = said.endsWith(':') ? [...said.matchAll(/`([\w./-]+\.(\w+))`/g)].filter(([, , ending]) => ending === language) : []
      const file = files.length === 1 ? files[0]![1] : undefined
      return part.replace(/^```\w+$/m, `\`\`\`${language} title="${file ?? LANGUAGES[language] ?? language}"`)
    })
    .join('')
}

/** For a narrow screen: the name of an entry point may break after a slash, and else only at a hyphen. */
export function withBreaks(text: string): string {
  const broken = (name: string) => name.replaceAll('/', '/<wbr>')
  return text.replace(/^```.*?^```$|^#.*$|`(@candlespan\/[\w/-]+)`|`[^`\n]+`|\]\([^)]*\)|@candlespan\/[\w/-]+/gms, (all, name?: string) => (name ? `<code>${broken(name)}</code>` : all.startsWith('@') ? broken(all) : all))
}

/** Its install commands name the version, because npm takes the newest one otherwise. */
export const withPinned = (text: string, version: string) => text.replace(/^npm install .*/gm, (line) => line.replace(/@candlespan\/[\w-]+/g, `$&@${version}`))
