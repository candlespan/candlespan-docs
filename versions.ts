// What each version of the library has, read from its files.
import { apiOf } from './api.ts'
import { entryPointsOf } from './packages.ts'
import { guidesOf, type Version } from './pages.ts'
import { treeOf, type Tree } from './tree.ts'

export function contentOf({ read, isThere, listed }: Tree, isOlder: boolean) {
  const entryPoints = entryPointsOf(read('README.md'))
  // An older version does not have the guides that came later.
  const guides = guidesOf(read, isOlder ? isThere : undefined)
  return { entryPoints, guides, api: apiOf(listed('api/*.md'), entryPoints, read) }
}

/** The newest one first, then those of the tags. */
export const versionsOf = (tags: readonly string[]): Version[] =>
  ['', ...tags].map((tag) => {
    const tree = treeOf(tag)
    const { guides, api } = contentOf(tree, tag !== '')
    const { version } = JSON.parse(tree.read('package.json')) as { version: string }
    return { version, base: tag && `/${tag}`, paths: ['/docs/', '/api/', ...[...guides, ...api].flatMap(({ pages }) => pages.map(({ path }) => path))] }
  })
