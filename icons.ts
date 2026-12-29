// The icon of the site as pictures. Google wants a square one, best 48 pixels or a multiple of it, and not every program reads an SVG.
import sharp from 'sharp'

const pictureOf = (svg: string, size: number) => sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toBuffer()

/** The file with one picture in it: a head of 6 bytes, an entry of 16, then the PNG. */
function icoOf(png: Buffer, size: number): Buffer {
  const head = Buffer.alloc(22)
  for (const [value, at] of [[1, 2], [1, 4], [1, 10], [32, 12]] as const) head.writeUInt16LE(value, at)
  head.writeUInt8(size, 6)
  head.writeUInt8(size, 7)
  head.writeUInt32LE(png.length, 14)
  head.writeUInt32LE(head.length, 18)
  return Buffer.concat([head, png])
}

/** What lies at the root of the site, by its name. An iPhone paints what is transparent black, so its icon has a ground and a margin. */
export async function iconsOf(svg: string): Promise<Record<string, Buffer>> {
  const [small, large, mark] = await Promise.all([48, 192, 124].map((size) => pictureOf(svg, size)))
  const touch = await sharp(mark).extend({ top: 28, bottom: 28, left: 28, right: 28, background: '#101114' }).flatten({ background: '#101114' }).png().toBuffer()
  return { 'favicon.ico': icoOf(small!, 48), 'favicon-192.png': large!, 'apple-touch-icon.png': touch }
}

export const iconTags = [
  { tag: 'link' as const, attrs: { rel: 'icon', href: '/favicon.ico', sizes: '48x48' } },
  { tag: 'link' as const, attrs: { rel: 'icon', href: '/favicon-192.png', type: 'image/png', sizes: '192x192' } },
  { tag: 'link' as const, attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
]
