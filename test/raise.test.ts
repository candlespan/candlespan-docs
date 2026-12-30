import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { withOlder } from '../raise.ts'

test('the version before comes first in OLDER_VERSIONS, and only once', () => {
  const list = (tags: string) => `// Before\nexport const OLDER_VERSIONS: readonly string[] = [${tags}]\n\nexport const NPM = ['x']\n`
  expect(withOlder(list("'v0.1.0'"), 'v0.1.1')).toBe(list("'v0.1.1', 'v0.1.0'"))
  expect(withOlder(list(''), 'v0.1.0')).toBe(list("'v0.1.0'"))
  expect(withOlder(list("'v0.1.1', 'v0.1.0'"), 'v0.1.1')).toBe(list("'v0.1.1', 'v0.1.0'"))
  expect(() => withOlder('', 'v0.1.0')).toThrow('OLDER_VERSIONS')
  expect(withOlder(readFileSync(new URL('../release.ts', import.meta.url), 'utf8'), 'v9.8.7')).toContain("= ['v9.8.7', 'v")
})
