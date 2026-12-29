// What the pages of the examples show: the files of examples/gallery/, as the gallery itself lists them.
import { readdirSync } from 'node:fs'
import { join, posix } from 'node:path'

export interface ExampleFile {
  readonly name: string
  /** Where the imports expect it: 'drawings/main.ts', or 'made-up-market.ts' beside that folder. */
  readonly path: string
  readonly code: string
}

export interface Example {
  readonly name: string
  readonly title: string
  readonly about: string
  /** The code first, then the page that it needs, then what several examples share. */
  readonly files: readonly ExampleFile[]
}

const FOLDER = 'examples/gallery'

export function examplesOf(tree: string, order: readonly string[], read: (path: string) => string): Example[] {
  const filesIn = (path: string) => readdirSync(join(tree, path), { withFileTypes: true }).flatMap((each) => (each.isFile() ? each.name : []))
  const shared = filesIn(FOLDER).filter((name) => /^(made-up-|deposit)/.test(name))
  return order.map((name) => {
    const page = read(`${FOLDER}/${name}/index.html`)
    const [title, about] = [/<title>(.*)<\/title>/, /<meta name="description" content="(.*)">/].map((pattern) => pattern.exec(page)?.[1])
    if (!title || !about) throw new Error(`${name}/index.html has no title or no description`)
    const files = filesIn(`${FOLDER}/${name}`)
      .sort((a, b) => Number(a.endsWith('.html')) - Number(b.endsWith('.html')))
      .map((file) => ({ name: file, path: `${name}/${file}`, code: read(posix.join(FOLDER, name, file)) }))
    // A shared file can import another one, which the loop then comes to.
    for (const { code } of files) {
      for (const file of shared) if (code.includes(`/${file}`) && !files.some(({ path }) => path === file)) files.push({ name: file, path: file, code: read(posix.join(FOLDER, file)) })
    }
    return { name, title, about, files }
  })
}
