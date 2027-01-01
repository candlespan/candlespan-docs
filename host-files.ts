// What the host is told about the files of dist/, in its file _headers.
import { ENDPOINT } from './ask.ts'

/** Files with a hash in their name. A change gives them another name, so a browser never has to ask again. An older version, 'v0.1.0', has a folder of its own. */
export const hashedFolders = (older: readonly string[]) => ['/_astro/', '/examples/assets/', '/examples/script-editor/candlespan-monaco/assets/', ...older.map((tag) => `/${tag}/_astro/`)]

/** `address` is that of the site, without a slash at its end, or empty. */
export function headersText(address: string, older: readonly string[]): string {
  const rules = hashedFolders(older).map((folder) => `${folder}*\n  Cache-Control: public, max-age=31536000, immutable\n`)
  // The frame of the editor is no page to read.
  rules.push('/examples/script-editor/candlespan-monaco/*\n  X-Robots-Tag: noindex\n')
  // The Markdown of a page has the same text. A search engine should show the page, and a file cannot say so itself.
  if (address) rules.push(`/*/index.md\n  Link: <${address}/:splat/>; rel="canonical"\n`)
  // The host joins it with the one above by a comma.
  const link = address && `  Link: <${ENDPOINT}>; rel="search"; type="text/plain"; title="Search ${new URL(address).host}"\n`
  // Not DENY: the page of an example has the example in a frame, and that one has the frames of the scripts and their editor.
  rules.push(`/*\n${link}  Strict-Transport-Security: max-age=31536000\n  X-Frame-Options: SAMEORIGIN\n`)
  return rules.join('\n')
}
