// The files that the site is made of: only those of the public library, in library/, and in .older/ for an older version.
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export interface Tree {
  readonly root: string
  read(path: string): string
  isThere(path: string): boolean
  listed(pattern: string): string[]
}

/** Of a tag, or of the submodule: the commit of it that is pinned here is the version that the site shows. */
export function treeOf(tag = ''): Tree {
  const root = resolve(import.meta.dirname, tag ? `.older/${tag}` : 'library')
  return {
    root,
    read: (path) => readFileSync(join(root, path), 'utf8'),
    isThere: (path) => existsSync(join(root, path)),
    listed: (pattern) => globSync(pattern, { cwd: root }).map((path) => path.replaceAll('\\', '/')).sort(),
  }
}

/** The tag of the older version that this process builds, set by run.ts: 'v0.1.0'. Empty: the newest one. */
export const OLDER = process.env.CANDLESPAN_OLDER ?? ''
/** What all pages of this version begin with: '/v0.1.0'. */
export const BASE = OLDER && `/${OLDER}`
/** Also the tools and the running charts, which the code of this site is written for. */
export const LIBRARY = treeOf().root
