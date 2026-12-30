// What the pages of the examples show: the files of examples/gallery/, as the gallery itself lists them.
import { readdirSync } from 'node:fs'
import { join, posix } from 'node:path'
import { EXTRA_STEPS, STORIES, SUBJECTS, type Story } from './example-stories.ts'

export interface ExampleFile {
  /** With the folder that it needs, because the files import each other: 'drawings/main.ts', 'made-up-market.ts'. */
  readonly name: string
  readonly code: string
}

export interface Example {
  readonly name: string
  readonly title: string
  readonly about: string
  /** main.ts first, then its other code, then the page that it needs, then what several examples share. */
  readonly files: readonly ExampleFile[]
  /** The packages that a reader installs. */
  readonly packages: readonly string[]
  /** The commands that install them. */
  readonly install: string
  /** What to try, and how it works, with the lines that matter as main.ts has them. */
  readonly story?: { readonly try: string; readonly how: string; readonly code: string }
}

const FOLDER = 'examples/gallery'

function headOf(name: string, read: (path: string) => string): { title: string; about: string } {
  const page = read(`${FOLDER}/${name}/index.html`)
  // A long one goes over several lines.
  const [title, about] = [/<title>([^<]*)<\/title>/, /<meta\s+name="description"\s+content="([^"]*)"/].map((pattern) => pattern.exec(page)?.[1]!.trim().replace(/\s+/g, ' '))
  if (!title || !about) throw new Error(`${name}/index.html has no title or no description`)
  return { title, about }
}

/** The text of a guide or of a page of the API, with links to the examples that show it. `path` is its address. */
export function withExamples(text: string, path: string, read: (path: string) => string): string {
  const names = Object.keys(SUBJECTS).filter((name) => SUBJECTS[name]!.includes(path))
  if (!names.length) return text
  const links = names.map((name) => `[${headOf(name, read).title}](/examples/${name}/)`)
  // A page of the API begins with a link to its guide.
  if (path.startsWith('/api/')) return text.replace(/^Guide: .*$/m, `$& · Examples: ${links.join(', ')}`)
  return `${text.trimEnd()}\n\n## Running examples\n\n${links.map((link) => `- ${link}\n`).join('')}`
}

/** The lines that begin so, one after the other, and `// …` for what is left out between them. */
export function excerptOf(code: string, wanted: Story['lines']): string {
  const lines = code.trimEnd().split('\n')
  let end = 0
  const find = (start: string) => {
    const at = lines.findIndex((line, i) => i >= end && line.trimStart().startsWith(start))
    if (at < 0) throw new Error(`An example has changed. It has no line that begins with "${start}" there`)
    end = at + 1
    return at
  }
  return wanted
    .flatMap((each, i) => {
      const before = end
      const from = find(typeof each === 'string' ? each : each[0])
      if (typeof each !== 'string') find(each[1])
      const left = lines.slice(before, from)
      const indent = /^ */.exec(lines[from]!)![0]
      const gap = i === 0 || !left.length ? [] : [left.some((line) => line.trim()) ? `${indent}// …` : '']
      return [...gap, ...lines.slice(from, end)]
    })
    .join('\n')
}

/** Each package once, the core first: '@candlespan/indicators' for '@candlespan/indicators/volume'. */
export const packagesOf = (files: readonly ExampleFile[]) => [...new Set(['@candlespan/core', ...files.flatMap(({ code }) => [...code.matchAll(/(?:from |import |import\()'(@candlespan\/[\w-]+)/g)].map(([, name]) => name!)).sort()])]

/** The fields of a form that opens the example in the editor of StackBlitz, with the same folders as on the page. */
export function stackblitzOf({ name, title, files, install }: Pick<Example, 'name' | 'title' | 'files' | 'install'>, version: string): Record<string, string> {
  const [, , ...copies] = install.split('\n')
  const project = {
    name: `candlespan-${name}`,
    private: true,
    type: 'module',
    // It starts more than once there, and then the folder exists.
    scripts: { ...(copies.length > 0 && { prestart: copies.join(' && ').replace('mkdir ', 'mkdir -p ') }), start: 'vite' },
    dependencies: Object.fromEntries(packagesOf(files).map((each) => [each, `^${version}`])),
    devDependencies: { vite: '^8.4.0' },
  }
  return {
    'project[title]': `Candlespan: ${title}`,
    'project[template]': 'node',
    ...Object.fromEntries(files.map(({ name: file, code }) => [`project[files][${file}]`, code])),
    'project[files][package.json]': JSON.stringify(project, null, 2),
  }
}

export function examplesOf(tree: string, order: readonly string[], read: (path: string) => string): Example[] {
  const filesIn = (path: string) => readdirSync(join(tree, path), { withFileTypes: true }).flatMap((each) => (each.isFile() ? each.name : []))
  const shared = filesIn(FOLDER).filter((name) => /^(made-up-|deposit)/.test(name)).map((name): ExampleFile => ({ name, code: read(posix.join(FOLDER, name)) }))
  const placeOf = (file: string) => (file === 'main.ts' ? 0 : file.endsWith('.html') ? 2 : 1)
  return order.map((name) => {
    const { title, about } = headOf(name, read)
    const own = filesIn(`${FOLDER}/${name}`)
      .sort((a, b) => placeOf(a) - placeOf(b))
      .map((file): ExampleFile => ({ name: `${name}/${file}`, code: read(posix.join(FOLDER, name, file)) }))
    const files = [...own]
    // A shared file can import another one, which the loop then comes to.
    for (const { code } of files) for (const file of shared) if (code.includes(`/${file.name}`) && !files.includes(file)) files.push(file)
    const packages = packagesOf(files)
    const install = [`npm install ${packages.join(' ')}`, 'npm install --save-dev vite', EXTRA_STEPS[name]].filter(Boolean).join('\n')
    const story = STORIES[name]
    return { name, title, about, files, packages, install, ...(story && { story: { try: story.try, how: story.how, code: excerptOf(read(`${FOLDER}/${name}/main.ts`), story.lines) } }) }
  })
}
