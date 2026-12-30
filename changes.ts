// When the text of each page last changed on this site, for the sitemap. Search engines use such a date only as long as it proves right, so a page without a sure one has none.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, posix } from 'node:path'
import type { Example } from './examples.ts'
import { bodyOf } from './markdown.ts'
import type { Group, Page } from './pages.ts'
import { LIBRARY } from './tree.ts'

type Read = (path: string) => string

/** A page that is made of files of the library. */
export interface Subject {
  readonly path: string
  readonly files: readonly string[]
  readonly own?: readonly Own[]
  /** What of the files is on the page. Throws when they do not have it. */
  textOf(read: Read): string
}

/** What this repository itself says on a page: a file of it, and how the lines begin that belong to the page. Without them it is the whole file. */
export interface Own {
  readonly file: string
  readonly begins?: RegExp
}

/** A commit of the library, and when this site began to show it. */
export interface Pin {
  readonly commit: string
  readonly date: string
}

export interface History {
  /** The newest one first. */
  readonly pins: readonly Pin[]
  /** The files that differ between two commits of the library. */
  changed(older: string, newer: string): readonly string[]
  read(commit: string, path: string): string
  /** The lines of a file of this repository, each with the date since when the site has it. */
  dated(file: string): readonly (readonly [date: string, line: string])[]
}

/** The newest date of the lines that belong to a page. An entry of a list ends with its line, or where its bracket closes. */
// shortcut: a line that is taken away is no change. Compare the entry in each commit when that matters.
function ownDate({ file, begins }: Own, dated: History['dated']): string {
  const lines = dated(file)
  const from = begins ? lines.findIndex(([, line]) => begins.test(line)) : 0
  if (from < 0) return ''
  const isOpen = begins && lines[from]![1].endsWith('{')
  const end = !begins ? lines.length : isOpen ? lines.findIndex(([, line], i) => i > from && /^ {2}\},?$/.test(line)) + 1 : from + 1
  return lines.slice(from, end).map(([date]) => date).sort().at(-1) ?? ''
}

export function lastChanges(subjects: readonly Subject[], { pins, changed, read, dated }: History): Record<string, string> {
  const textAt = ({ textOf }: Subject, { commit }: Pin) => {
    try {
      return textOf((path) => read(commit, path))
    } catch {
      return // the page was not there yet
    }
  }
  const dates: Record<string, string> = {}
  let left = [...subjects]
  pins.forEach((pin, i) => {
    const before = pins[i + 1]
    const files = before && new Set(changed(before.commit, pin.commit))
    left = left.filter((subject) => {
      if (before && (!subject.files.some((file) => files!.has(file)) || textAt(subject, before) === textAt(subject, pin))) return true
      dates[subject.path] = pin.date
      return false
    })
  })
  if (pins.length) for (const { path, own = [] } of subjects) dates[path] = [dates[path] ?? '', ...own.map((each) => ownDate(each, dated))].sort().at(-1)!
  return dates
}

/** Its line in pages.ts. The pages of the API have none. */
const inPages = ({ path, from }: Page): Own[] => {
  const [, name] = /^docs\/(.+)\.md$/.exec(from) ?? []
  const begins = name ? `guide\\('${name}'` : from === 'README.md' ? `readme\\('${path.split('/').at(-2)}'` : `path: '${path}'`
  return from.startsWith('api/') ? [] : [{ file: 'pages.ts', begins: new RegExp(begins) }]
}

export const subjectsOf = (groups: readonly Group[], examples: readonly Pick<Example, 'name' | 'files'>[]): Subject[] => [
  // It names the version.
  { path: '/', files: ['package.json'], own: ['index.astro', '../components/ChartStarters.astro'].map((file) => ({ file: posix.join('src/views', file) })), textOf: (read) => (JSON.parse(read('package.json')) as { version: string }).version },
  ...groups.flatMap(({ pages }) => pages).map((page) => ({ path: page.path, files: [page.from], own: inPages(page), textOf: (read: Read) => bodyOf(page, read(page.from)) })),
  ...examples.map(({ name, files }) => {
    const paths = files.map((file) => `examples/gallery/${file.name}`)
    const begins = new RegExp(`^ {2}'?${name}'?: \\{`)
    return { path: `/examples/${name}/`, files: paths, own: [{ file: 'example-texts.ts', begins }, { file: 'example-stories.ts', begins }, { file: `src/articles/${name}.md` }], textOf: (read: Read) => paths.map(read).join('\n') }
  }),
]

/** From git. Nothing without the whole history: the first commit of a part of it is no first day of a page. */
export function historyOf(root: string): History {
  const git = (folder: string, ...command: string[]) => execFileSync('git', ['-C', folder, ...command], { encoding: 'utf8', maxBuffer: 2 ** 28, stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  const changed = (older: string, newer: string) => git(LIBRARY, 'diff', '--name-only', '--no-renames', older, newer).split('\n')
  const read = (commit: string, path: string) => git(LIBRARY, 'show', `${commit}:${path}`)
  const files = new Map<string, [string, string][]>()
  // By the merge that brought a line to the site, and not by its commit on a branch. What has no commit yet is of now.
  const blame = (file: string) => [...git(root, 'blame', '--first-parent', '--line-porcelain', '--', file).matchAll(/^committer-time (\d+)$.*?^\t([^\n]*)$/gms)].map(([, seconds, line]): [string, string] => [new Date(Number(seconds) * 1000).toISOString(), line!])
  const dated = (file: string) => files.get(file) ?? files.set(file, existsSync(join(root, file)) ? blame(file) : []).get(file)!
  if ([root, LIBRARY].some((folder) => git(folder, 'rev-parse', '--is-shallow-repository') === 'true')) return { pins: [], changed, read, dated }
  const pins = git(root, 'log', '--first-parent', '--format=%H %cI', '--', 'library').split('\n').map((line): Pin => {
    const [commit, date] = line.split(' ') as [string, string]
    return { commit: git(root, 'rev-parse', `${commit}:library`), date: new Date(date).toISOString() }
  })
  // A new version that has no commit here yet.
  const now = git(LIBRARY, 'rev-parse', 'HEAD')
  return { pins: now === pins[0]?.commit ? pins : [{ commit: now, date: new Date().toISOString() }, ...pins], changed, read, dated }
}
