// Usage: node run.ts dev|build. Writes the files that Astro needs, and starts it. The result of a build is dist/.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { ADDRESS, OLDER_VERSIONS } from './release.ts'
import { LIBRARY, OLDER, treeOf } from './tree.ts'

// Before Astro is loaded. Nothing of a build is told to anybody.
process.env.ASTRO_TELEMETRY_DISABLED = '1'
const [command] = process.argv.slice(2)
if (command !== 'dev' && command !== 'build') throw new Error('Usage: node run.ts dev|build')

const root = import.meta.dirname

/** The files of a tag in .older/, without a change of library/. */
function unpack(tag: string): void {
  const { root: folder } = treeOf(tag)
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  const files = execFileSync('git', ['-C', LIBRARY, 'archive', '--format=tar', tag], { maxBuffer: 2 ** 30 })
  execFileSync('tar', ['-xf', '-', '-C', folder], { input: files })
  // shortcut: the tools of the newest version build the types of an older one. "npm ci" in its folder when they cannot any more.
  symlinkSync(join(LIBRARY, 'node_modules'), join(folder, 'node_modules'))
}

if (!OLDER) OLDER_VERSIONS.forEach(unpack)
const { prepare } = await import('./prepare.ts')
await prepare()
const astro = await import('astro')
// Its config finds the files by the folder that it runs in.
if (command === 'dev') await astro.dev({ root })
else {
  await astro.build({ root })
  if (!OLDER) {
    // After the newest version, whose build empties dist/ and must not find their pages for its search. One by one: each writes the same files for Astro.
    for (const tag of OLDER_VERSIONS) execFileSync(process.execPath, [import.meta.filename, 'build'], { stdio: 'inherit', env: { ...process.env, CANDLESPAN_OLDER: tag } })
    const [{ lostAnchors, wrongLinks }, { CONTAINER }] = await Promise.all([import('./check.ts'), import('./analytics.ts')])
    const wrong = wrongLinks(join(root, 'dist'), ADDRESS, CONTAINER)
    if (wrong.length) throw new Error(`Links that lead nowhere:\n${wrong.join('\n')}`)
    const lost = lostAnchors(join(root, 'dist'), OLDER_VERSIONS)
    if (lost.length) throw new Error(`Older addresses that lead to nothing now. Add them to old-anchors.ts:\n${lost.join('\n')}`)
  }
}
