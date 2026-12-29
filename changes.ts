// When the text of each page last changed on this site, for the sitemap. Search engines use such a date only as long as it proves right, so a page without a sure one has none.
import { execFileSync } from 'node:child_process'
import type { Example } from './examples.ts'
import { bodyOf } from './markdown.ts'
import type { Group } from './pages.ts'
import { LIBRARY } from './tree.ts'

type Read = (path: string) => string

/** A page that is made of files of the library. */
export interface Subject {
  readonly path: string
  readonly files: readonly string[]
  /** What of the files is on the page. Throws when they do not have it. */
  textOf(read: Read): string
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
}

// shortcut: a new heading or description in pages.ts is no change here. Read those of each commit when they change often.
export function lastChanges(subjects: readonly Subject[], { pins, changed, read }: History): Record<string, string> {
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
  return dates
}

export const subjectsOf = (groups: readonly Group[], examples: readonly Pick<Example, 'name' | 'files'>[]): Subject[] => [
  ...groups.flatMap(({ pages }) => pages).map((page) => ({ path: page.path, files: [page.from], textOf: (read: Read) => bodyOf(page, read(page.from)) })),
  ...examples.map(({ name, files }) => {
    const paths = files.map((file) => `examples/gallery/${file.name}`)
    return { path: `/examples/${name}/`, files: paths, textOf: (read: Read) => paths.map(read).join('\n') }
  }),
]

/** From git. Nothing without the whole history: the first commit of a part of it is no first day of a page. */
export function historyOf(root: string): History {
  const git = (folder: string, ...command: string[]) => execFileSync('git', ['-C', folder, ...command], { encoding: 'utf8', maxBuffer: 2 ** 28, stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  const changed = (older: string, newer: string) => git(LIBRARY, 'diff', '--name-only', '--no-renames', older, newer).split('\n')
  const read = (commit: string, path: string) => git(LIBRARY, 'show', `${commit}:${path}`)
  if ([root, LIBRARY].some((folder) => git(folder, 'rev-parse', '--is-shallow-repository') === 'true')) return { pins: [], changed, read }
  const pins = git(root, 'log', '--first-parent', '--format=%H %cI', '--', 'library').split('\n').map((line): Pin => {
    const [commit, date] = line.split(' ') as [string, string]
    return { commit: git(root, 'rev-parse', `${commit}:library`), date }
  })
  // A new version that has no commit here yet.
  const now = git(LIBRARY, 'rev-parse', 'HEAD')
  return { pins: now === pins[0]?.commit ? pins : [{ commit: now, date: new Date().toISOString() }, ...pins], changed, read }
}
