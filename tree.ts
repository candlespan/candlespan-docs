// The files that the site is made of: only those of the public library, in library/.
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

/** A submodule: the commit of it that is pinned here is the version that the site shows. */
export const TREE = resolve(import.meta.dirname, 'library')

export const read = (path: string) => readFileSync(join(TREE, path), 'utf8')
export const isThere = (path: string) => existsSync(join(TREE, path))
