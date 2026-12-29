// The files of dist/ as a crawler reads them, and what a phone shows first. The host itself is not here, so its headers are only compared with the files.
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { ADDRESS, OLDER_VERSIONS } from '../release.ts'
import { hashedFolders } from '../host-files.ts'

const DIST = join(import.meta.dirname, '../dist')
const read = (path: string) => readFileSync(join(DIST, path), 'utf8')
const entries = () => [...read('sitemap-0.xml').matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map(([, address, date]) => [address!.replace(ADDRESS, ''), date] as const)

test('the sitemap has each page that a search may show and no other one', () => {
  test.skip(!ADDRESS, 'has no address')
  const pages = globSync('**/index.html', { cwd: DIST }).map((path) => path.replaceAll('\\', '/')).filter((path) => !/^v\d|candlespan-monaco/.test(path))
  const open = pages.filter((path) => !/<meta name="robots" content="noindex"/.test(read(path))).map((path) => `/${path.replace('index.html', '')}`)
  expect(entries().map(([path]) => path).sort()).toEqual(open.sort())
  expect(open.filter((path) => /\/i18n\/.|^\/examples\/.*\/run\//.test(path))).toEqual([])
})

test('what the host keeps for a year has a hash in its name', () => {
  const rules = read('_headers')
  for (const folder of hashedFolders(OLDER_VERSIONS)) {
    expect(rules).toContain(`${folder}*\n`)
    const files = globSync('**/*.*', { cwd: join(DIST, folder) })
    expect(files.length, folder).toBeGreaterThan(0)
    expect(files.filter((file) => !/[.-][\w-]{5,8}\.\w+$/.test(file)), folder).toEqual([])
  }
})
