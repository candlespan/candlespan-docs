// The text of a page of the API, made of the block of code that a report has for one entry point.
import { rowBelow } from './api-links.ts'

interface Part {
  readonly name: string
  /** With the comments before it. A function can have several signatures. */
  readonly code: string
}

const BLOCK = /^```ts\n(.*?)^```$/gms
const COMMENT = /\/\*\*.*?\*\//gs
// A constant can be a function too.
const isFunction = ({ code }: Part) => /^export (function |const \w+:\s*[<(])/m.test(code.replace(COMMENT, ''))

/** What a page of the site shows of an entry point, from the top. */
function partsOf(code: string): { named: Part[]; others: string; inner: string } {
  const [codes, others, inner] = [new Map<string, string>(), [] as string[], [] as string[]]
  // A comment stays with what it is about.
  for (const each of code.split(/(?<!\*\/\n)^(?=export |\/\/ |\/\*\*)/m).filter(Boolean)) {
    const [, name] = /^export (?:const|function|interface|type|class) (\w+)/m.exec(each) ?? []
    if (name) codes.set(name, (codes.get(name) ?? '') + each)
    else (each.startsWith('//') ? inner : others).push(each)
  }
  const all = [...codes].map(([name, code]) => ({ name, code })).sort((a, b) => a.name.localeCompare(b.name, 'en'))
  const functions = all.filter(isFunction)
  const signatures = functions.map(({ code }) => code.replace(COMMENT, '')).join('\n')
  const used = [...new Set(signatures.match(/\w+/g))].flatMap((word) => all.filter(({ name }) => name === word))
  return { named: [...new Set([...functions, ...used, ...all])], others: others.join(''), inner: inner.join('') }
}

/** Functions first, then the types that they name, then the rest by alphabet. What is of another entry point comes last. */
export function inOrder(report: string): string {
  return report.replace(BLOCK, (_, code: string) => {
    const { named, others, inner } = partsOf(code)
    return `\`\`\`ts\n${named.map(({ code }) => code).join('')}${others}${inner}\`\`\``
  })
}

/** Each paragraph of a comment as one line, so that the page breaks it where its block ends. */
const flowing = (code: string) =>
  code.replace(/^( *)\/\*\*(.*?)\*\//gms, (_, indent: string, text: string) => {
    const paragraphs = text.split(/\n *\* *\n/).map((each) => each.replace(/(^|\s*\n) *\* /g, ' ').trim())
    return `${indent}/** ${paragraphs.join(`\n${indent} *\n${indent} * `)} */`
  })

/** The same with a heading and a block for each name, and below it what explains it. `guidesOf` gives the text and the address of each such link. */
export function withAnchors(report: string, guidesOf: (name: string) => readonly (readonly [text: string, address: string])[] = () => []): string {
  const block = (code: string) => `\`\`\`ts wrap title="TypeScript"\n${flowing(code).trimEnd()}\n\`\`\`\n`
  return report.replace(BLOCK, (_, code: string) => {
    const { named, others, inner } = partsOf(code)
    const names = named.map(({ name }) => name)
    return [...named.map(({ name, code }) => `<h2 id="${name}">${name}</h2>\n\n${block(code)}${rowBelow(name, code, names, guidesOf(name))}`), ...[others, inner].filter(Boolean).map(block)].join('\n')
  })
}
