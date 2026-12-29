// Texts for coding agents: /llms.txt, and the page of an example as Markdown. Pure functions: what they say comes in through parameters.
import type { ExampleText } from './example-texts.ts'
import type { Example, ExampleFile } from './examples.ts'
import type { Group } from './pages.ts'

/** What somebody has to install for some code, the core first. */
export function packagesOf(files: readonly ExampleFile[]): string[] {
  const names = files.flatMap(({ code }) => [...code.matchAll(/['"](@candlespan\/[\w-]+)/g)].map(([, name]) => name!))
  return [...new Set(['@candlespan/core', ...names.sort()])]
}

/** Below its title: what it needs, where each file belongs, and all the code. */
export function exampleMarkdown({ name, description, files }: Pick<Example, 'name' | 'files'> & ExampleText): string {
  const paths = files.map(({ path }) => path)
  const besides = paths.filter((path) => !path.includes('/'))
  const steps = paths.includes(`${name}/index.html`)
    ? `${besides.length ? `Keep this layout, because the code imports ${besides.map((path) => `\`${path}\``).join(' and ')} from the folder above \`${name}/\`. ` : ''}Then run \`npx vite\` in the folder that has \`${name}/\`, and open \`http://localhost:5173/${name}/\`.`
    : 'These files are a part of our site and do not run alone: `start` of `landing.ts` makes the chart in an element with a height. In an import, `#gallery/` stands for the folder that has `made-up-market.ts`.'
  return `${description}

The prices are made up. For your own, write a [datafeed](/docs/datafeed/index.md). The example runs at [/examples/${name}/](/examples/${name}/).

## Install

\`\`\`sh
npm install ${packagesOf(files).join(' ')}
npm install --save-dev vite
\`\`\`

## Files

${paths.map((path) => `- \`${path}\``).join('\n')}

${steps}

${files.map(({ path, code }) => `### ${path}\n\n\`\`\`${path.split('.').at(-1)}\n${code.trimEnd()}\n\`\`\`\n`).join('\n')}`
}

export interface Site {
  /** 'https://charts.example', without a slash at its end. */
  readonly address: string
  readonly version: string
  readonly repository: string
  readonly guides: readonly Group[]
  readonly api: readonly Group[]
  readonly examples: readonly (Pick<Example, 'name'> & ExampleText)[]
  /** The tags of older versions. */
  readonly older: readonly string[]
}

/** The list of all Markdown, in the format of llmstxt.org: what stands below "Optional" can be left out. */
export function llmsText({ address, version, repository, guides, api, examples, older }: Site): string {
  const section = (title: string, links: readonly { path: string; heading: string; description: string }[]) =>
    `## ${title}\n\n${links.map(({ path, heading, description }) => `- [${heading}](${address}${path}index.md): ${description}`).join('\n')}\n`
  const entries = api.flatMap(({ pages }) => pages)
  const isLanguage = ({ path }: { path: string }) => path.includes('/i18n/')
  return `# Candlespan

> An open-source TypeScript library for live candlestick charts in web apps. It draws with WebGL2, works with any framework or with none, and shows the prices that your datafeed gives it.

- Version: ${version}. All packages have the same version, so install and update them together.
- Install: \`npm install @candlespan/core\`, and the packages of the modules that you use.
- Licence: Apache-2.0
- Source: ${repository}
${older.length ? `- Older versions: ${older.map((tag) => `[${tag.slice(1)}](${address}/${tag}/docs/)`).join(', ')}\n` : ''}
Limits:

- This is an early version. 0.1.x only fixes and adds, and 0.2 may change names and options.
- The browser needs WebGL2. There is no Canvas 2D fallback.
- The library has no prices. You write a datafeed of three functions.
- The element of the chart needs a height, and the times of bars are in milliseconds UTC.
- Scripts of traders are experimental, and nobody outside of the project has audited their sandbox. The API for modules of your own is experimental too.

${[
  ...guides.map(({ label, pages }) => section(label, pages)),
  section('Examples', examples.map((each) => ({ ...each, path: `/examples/${each.name}/` }))),
  section('API', entries.filter((page) => !isLanguage(page))),
  section('Optional', entries.filter(isLanguage)),
].join('\n')}`
}
