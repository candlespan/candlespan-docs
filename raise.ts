// Usage: node raise.ts v0.1.4. The site shows this version of the library, and the version before it keeps its pages. "Release" of the library runs it.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

/** release.ts with one more version at the beginning of OLDER_VERSIONS, if it is not there yet. */
export function withOlder(text: string, tag: string): string {
  const [all, start, tags] = /(OLDER_VERSIONS: readonly string\[\] = \[)(.*)\]/.exec(text) ?? []
  if (all === undefined) throw new Error('release.ts has no OLDER_VERSIONS')
  return tags!.includes(`'${tag}'`) ? text : text.replace(all, `${start}'${tag}'${tags && ', '}${tags}]`)
}

if (import.meta.main) {
  const [tag = ''] = process.argv.slice(2)
  if (!/^v\d+\.\d+\.\d+(-[a-z]+\.\d+)?$/.test(tag)) throw new Error('Usage: node raise.ts v0.1.4')
  const git = (...args: string[]) => execFileSync('git', ['-C', 'library', ...args], { cwd: import.meta.dirname, encoding: 'utf8' }).trim()
  git('fetch', '--tags', 'origin')
  git('checkout', '--quiet', tag)
  const file = new URL('release.ts', import.meta.url)
  writeFileSync(file, withOlder(readFileSync(file, 'utf8'), git('describe', '--tags', '--abbrev=0', '--match=v*', `${tag}^`)))
}
