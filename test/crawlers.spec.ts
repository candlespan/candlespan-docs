// The files of dist/ as a crawler reads them, and what a phone shows first. The host itself is not here, so its headers are only compared with the files.
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { OLDER_VERSIONS } from '../release.ts'
import { hashedFolders } from '../host-files.ts'

const DIST = join(import.meta.dirname, '../dist')
const read = (path: string) => readFileSync(join(DIST, path), 'utf8')

test('what the host keeps for a year has a hash in its name', () => {
  const rules = read('_headers')
  for (const folder of hashedFolders(OLDER_VERSIONS)) {
    expect(rules).toContain(`${folder}*\n`)
    const files = globSync('**/*.*', { cwd: join(DIST, folder) })
    expect(files.length, folder).toBeGreaterThan(0)
    expect(files.filter((file) => !/[.-][\w-]{5,8}\.\w+$/.test(file)), folder).toEqual([])
  }
})
