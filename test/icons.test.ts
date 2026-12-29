import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { expect, test } from 'vitest'
import { iconsOf, iconTags } from '../icons.ts'

test('the icon is square, and each file that the pages name is there in its size', async () => {
  const svg = readFileSync(new URL('../favicon.svg', import.meta.url), 'utf8')
  const [, , width, height] = /viewBox="([^"]+)"/.exec(svg)![1]!.split(' ')
  expect(width).toBe(height)
  const icons = await iconsOf(svg)
  expect(iconTags.map(({ attrs }) => attrs.href.slice(1)).sort()).toEqual(Object.keys(icons).sort())
  const ico = icons['favicon.ico']!
  expect([...ico.subarray(0, 8)]).toEqual([0, 0, 1, 0, 1, 0, 48, 48])
  const sizes = await Promise.all([ico.subarray(ico.readUInt32LE(18)), icons['favicon-192.png'], icons['apple-touch-icon.png']].map((png) => sharp(png).metadata()))
  expect(sizes.map((each) => [each.format, each.width, each.height])).toEqual([['png', 48, 48], ['png', 192, 192], ['png', 180, 180]])
  expect(ico.length - ico.readUInt32LE(18)).toBe(ico.readUInt32LE(14))
})
