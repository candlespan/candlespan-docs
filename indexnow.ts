// Tells the search engines of indexnow.org, such as Bing and Yandex, which pages have changed. Google does not take part. Nothing runs this by itself.
//   node indexnow.ts changed > changed.txt   before a deploy: what the sitemap in dist/ has and that of the live site does not
//   node indexnow.ts send changed.txt        after it
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ADDRESS } from './release.ts'

/** Everybody can read it at /KEY.txt. It only shows that whoever sends it can put files on the site. */
export const KEY = '7a62be384c80b603adf77770f3b14adc'

/** The addresses that are new, gone, or have another date. The front page and the lists have no date, so they only count when they are new. */
export function changedIn(before: string, after: string): string[] {
  const [old, now] = [before, after].map((text) => new Map([...text.matchAll(/<url><loc>([^<]+)<\/loc>.*?<\/url>/gs)].map(([entry, address]) => [address!, entry])))
  return [...new Set([...now!.keys(), ...old!.keys()])].filter((address) => now!.get(address) !== old!.get(address))
}

export const messageOf = (address: string, urlList: readonly string[]) => ({ host: new URL(address).host, key: KEY, urlList })

async function run(command?: string, file?: string): Promise<void> {
  if (command === 'changed') {
    const live = await fetch(`${ADDRESS}/sitemap-0.xml`)
    if (!live.ok) throw new Error(`The live sitemap answers ${live.status}`)
    process.stdout.write(changedIn(await live.text(), readFileSync(join(import.meta.dirname, 'dist/sitemap-0.xml'), 'utf8')).join('\n'))
  } else if (command === 'send' && file) {
    const addresses = readFileSync(file, 'utf8').split('\n').filter(Boolean)
    if (!addresses.length) return console.log('Nothing has changed')
    const { ok, status } = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(messageOf(ADDRESS, addresses)) })
    if (!ok) throw new Error(`IndexNow answers ${status}`)
    console.log(`Sent ${addresses.length} addresses`)
  } else throw new Error('Usage: node indexnow.ts changed | send FILE')
}

if (import.meta.main) await run(...process.argv.slice(2))
