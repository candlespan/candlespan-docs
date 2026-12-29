// Usage: node run.ts dev|build. Writes the files that Astro needs, and starts it. The result of a build is dist/.
import { join } from 'node:path'

// Before Astro is loaded. Nothing of a build is told to anybody.
process.env.ASTRO_TELEMETRY_DISABLED = '1'
const [command] = process.argv.slice(2)
if (command !== 'dev' && command !== 'build') throw new Error('Usage: node run.ts dev|build')

const root = import.meta.dirname
const { prepare } = await import('./prepare.ts')
await prepare()
const astro = await import('astro')
// Its config finds the files by the folder that it runs in.
if (command === 'dev') await astro.dev({ root })
else {
  await astro.build({ root })
  const [{ wrongLinks }, { ADDRESS }] = await Promise.all([import('./check.ts'), import('./release.ts')])
  const wrong = wrongLinks(join(root, 'dist'), ADDRESS)
  if (wrong.length) throw new Error(`Links that lead nowhere:\n${wrong.join('\n')}`)
}
