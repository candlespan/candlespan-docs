// What the pages of the examples are made of.
import { existsSync, globSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { apiOf } from '../api.ts'
import { STORIES, SUBJECTS } from '../example-stories.ts'
import { examplesOf, excerptOf, stackblitzOf, withExamples } from '../examples.ts'
import { ORDER } from '../library/examples/gallery/order.ts'
import { entryPointsOf } from '../packages.ts'
import { guidesOf } from '../pages.ts'

const root = fileURLToPath(new URL('../library/', import.meta.url))
const read = (path: string) => readFileSync(root + path, 'utf8')
const examples = examplesOf(root, ORDER, read)

test('every import of an example leads to a file or a package that its page names', () => {
  for (const { name, files, packages } of examples) {
    const names = files.map((file) => file.name)
    for (const file of files) {
      for (const [, target] of file.code.matchAll(/(?:from |import\(|import |href=|src=)["']([^"'\n]+)["']/g)) {
        if (target!.startsWith('.')) expect(names, `${name}: ${target}`).toContain(new URL(target!, `http://x/${file.name}`).pathname.slice(1))
        else expect(packages, `${name}: ${target}`).toContain(target!.split('/').slice(0, 2).join('/'))
      }
    }
  }
})

test('every example has a guide and a page of the API, and those are there', () => {
  expect(Object.keys(SUBJECTS).sort()).toEqual([...ORDER].sort())
  const pages = [...guidesOf(read), ...apiOf(globSync('api/*.md', { cwd: root }), entryPointsOf(read('README.md')), read)].flatMap(({ pages }) => pages.map(({ path }) => path))
  for (const [name, paths] of Object.entries(SUBJECTS)) {
    expect(paths.filter((path) => !pages.includes(path)), name).toEqual([])
    for (const start of ['/docs/', '/api/']) expect(paths.some((path) => path.startsWith(start)), name).toBe(true)
  }
  for (const name of Object.keys(STORIES)) expect(existsSync(`${root}examples/gallery/${name}`), name).toBe(true)
})

const CODE = 'import a\nimport b\n\nmake({\n  one,\n  two,\n\n  three: [\n    1,\n  ],\n})\n'

test('an excerpt has the lines as they are, and says where some are left out', () => {
  expect(excerptOf(CODE, ['import b', ['make(', '})']])).toBe('import b\n\nmake({\n  one,\n  two,\n\n  three: [\n    1,\n  ],\n})')
  expect(excerptOf(CODE, ['import a', 'two', ['three', ']']])).toBe('import a\n  // …\n  two,\n\n  three: [\n    1,\n  ],')
  expect(() => excerptOf(CODE, ['four'])).toThrow('no line that begins with "four"')
  expect(() => excerptOf(CODE, ['two', 'one'])).toThrow('no line that begins with "one"')
})

test('no excerpt of an example ends in the middle of a call or a list', () => {
  for (const { name, story } of examples) expect(story?.code.match(/.*[([{]$(?=\n *\/\/ …|(?![^]))/gm) ?? [], name).toEqual([])
})

test('a guide and a page of the API lead to the examples that show them', () => {
  // As a formatter breaks a long one.
  const page = () => '<title>Lines</title>\n<meta\n  name="description"\n  content="Some"\n/>'
  expect(withExamples('Text\n', '/docs/drawings/', page)).toBe('Text\n\n## Running examples\n\n- [Lines](/examples/drawings/)\n')
  expect(withExamples('Guide: [D](/docs/d/)\n\nText\n', '/api/drawings/', page)).toBe('Guide: [D](/docs/d/) · Examples: [Lines](/examples/drawings/)\n\nText\n')
  expect(withExamples('Text\n', '/docs/more/', page)).toBe('Text\n')
})

test('StackBlitz gets each file of an example, its packages, and what has to be copied before it starts', () => {
  const [first, scripts] = ['first-chart', 'script-editor'].map((name) => stackblitzOf(examples.find((each) => each.name === name)!, '1.2.3'))
  expect(Object.keys(first!)).toEqual(['project[title]', 'project[template]', 'project[files][first-chart/main.ts]', 'project[files][first-chart/index.html]', 'project[files][made-up-market.ts]', 'project[files][package.json]'])
  const [plain, copying] = [first, scripts].map((fields) => JSON.parse(fields!['project[files][package.json]']!))
  expect(plain.dependencies).toEqual({ '@candlespan/core': '^1.2.3', '@candlespan/indicators': '^1.2.3' })
  expect(plain.scripts).toEqual({ start: 'vite' })
  expect(copying.scripts.prestart).toMatch(/^mkdir -p public && cp .*sandbox\.html public\/ && cp -r /)
})
