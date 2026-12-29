// After a build: every link, picture and file of code of every page leads to something that is there, and nothing comes from elsewhere.
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'

const ids = (html: string) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id!))
const decoded = (text: string) => text.replaceAll('&amp;', '&').replaceAll('&#38;', '&')

/** 'docs/react/index.html: /docs/none/' for everything that is wrong. `root` is a folder with a built site, `address` where it will stand, and `allowed` the one file from elsewhere that a page may load. */
export function wrongLinks(root: string, address = '', allowed = ''): string[] {
  const pages = globSync('**/*.html', { cwd: root }).map((path) => path.replaceAll('\\', '/'))
  const texts = new Map(pages.map((path) => [path, readFileSync(join(root, path), 'utf8')]))
  return [...texts].flatMap(([path, html]) => {
    // Code that a page shows is escaped, so what is found here is really of the page.
    const found = [...html.matchAll(/<(\w+)\b[^>]*?\s(href|src|srcset)="([^"]*)"/g)]
    return found.flatMap(([, tag, , value]) => {
      const whole = decoded(value!)
      const target = address && whole.startsWith(`${address}/`) ? whole.slice(address.length) : whole
      const wrong = [`${path}: ${whole}`]
      if (/^(data:|mailto:)/.test(target)) return []
      // A link may lead away. A file that the page loads may not.
      if (/^(https?:)?\/\//.test(target)) return tag === 'a' || target === allowed ? [] : wrong
      const [file, anchor] = target.split('#') as [string, string?]
      let to = file ? posix.join('/', file.startsWith('/') ? file : posix.join(posix.dirname(path), file)).slice(1) : path
      if (to === '' || to.endsWith('/')) to += 'index.html'
      if (!existsSync(join(root, to))) return wrong
      return anchor && to.endsWith('.html') && !ids(texts.get(to)!).has(decodeURIComponent(anchor)) ? wrong : []
    })
  })
}

/** '/docs/react/#props' for each heading of a guide that an older version had, and whose address leads to nothing in the newest one. */
export function lostAnchors(root: string, older: readonly string[]): string[] {
  const read = (path: string) => readFileSync(join(root, path), 'utf8')
  return older.flatMap((tag) =>
    globSync('docs/**/index.html', { cwd: join(root, tag) })
      .filter((path) => existsSync(join(root, path)))
      .flatMap((path) => {
        const now = ids(read(path))
        return [...read(join(tag, path)).matchAll(/<h[2-6]\b[^>]*\sid="([^"]+)"/g)].flatMap(([, id]) => (now.has(id!) ? [] : `/${path.replaceAll('\\', '/').replace('index.html', '')}#${id}`))
      }),
  )
}
