// The pages of the API: one for each entry point in the reports of api/.
import type { EntryPoint } from './packages.ts'
import type { Group, Page } from './pages.ts'

const shortOf = (name: string) => name.replace('@candlespan/', '')

/** What the README says of an entry point. One without a row belongs to another one, and those of the core are for modules. */
function rowOf(name: string, rows: readonly EntryPoint[]): Pick<EntryPoint, 'about' | 'guide'> {
  const [row] = rows.filter((each) => name === each.name || name.startsWith(`${each.name}/`)).sort((a, b) => b.name.length - a.name.length)
  if (row?.name === name) return row
  if (row && row.name !== '@candlespan/core') return { ...row, about: `Belongs to ${row.name}.` }
  return { about: 'For authors of modules.', guide: 'docs/modules.md' }
}

/** A package with one page needs no group in a menu or a list. */
export const isSingle = ({ pages }: Group) => pages.length === 1

/** A group for each package, in the order of the README. `reports` are the paths of the reports: 'api/core.md'. */
export function apiOf(reports: readonly string[], rows: readonly EntryPoint[], read: (path: string) => string): Group[] {
  const names = [...new Set(rows.map(({ name }) => name.split('/')[1]!))]
  const placeOf = ({ label }: Group) => (names.includes(label) ? names.indexOf(label) : names.length)
  return reports
    .map((from) => ({
      label: /([\w-]+)\.md$/.exec(from)![1]!,
      pages: [...read(from).matchAll(/^## (@candlespan\/\S+)$/gm)].map(([, title]): Page => {
        const { about, guide = 'docs/options.md' } = rowOf(title!, rows)
        // Starlight writes every address in small letters: that of i18n/zh-CN too.
        return { path: `/api/${shortOf(title!).toLowerCase()}/`, from, sections: [title!], title: title!, label: shortOf(title!), heading: `${title} API reference`, description: /[.!]$/.test(about) ? about : `${about}.`, guide }
      }),
    }))
    .sort((a, b) => placeOf(a) - placeOf(b))
}
