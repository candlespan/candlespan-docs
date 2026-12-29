// Usage: node test/serve.ts PORT. Serves dist/ as a static host does.
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.md': 'text/markdown', '.txt': 'text/plain' }
const root = join(import.meta.dirname, '../dist')

createServer((request, response) => {
  // A URL has no `..` left in its path.
  const { pathname } = new URL(request.url!, 'http://host')
  const path = pathname.endsWith('/') ? `${pathname}index.html` : pathname
  readFile(join(root, path)).then(
    (content) => response.setHeader('Content-Type', TYPES[extname(path)] ?? 'application/octet-stream').end(content),
    async () => response.writeHead(404, { 'Content-Type': 'text/html' }).end(await readFile(join(root, '404.html'))),
  )
}).listen(Number(process.argv[2]))
