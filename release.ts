// What changes with a release, and only here.

/** Where the site stands, such as 'https://charts.example', without a path. Empty: there is no sitemap, and every page asks search engines to leave it out. */
export const ADDRESS: string = 'https://candlespan.com'

/** False until the packages are on npm. The pages say so, also next to each install command. */
export const RELEASED: boolean = true

/** The tags of older versions that keep their pages, the latest first. Each is built anew from its tag, and stands at '/v0.1.0/'. */
export const OLDER_VERSIONS: readonly string[] = ['v0.1.6', 'v0.1.5', 'v0.1.4', 'v0.1.3', 'v0.1.2', 'v0.1.1', 'v0.1.0']

/** All packages of the library. */
export const NPM = 'https://www.npmjs.com/org/candlespan'

/** The container of Google Tag Manager, which holds the tag of Google Analytics. Empty: nothing is counted, and no visitor is asked. */
export const ANALYTICS: string = 'GTM-PCD7FR2N'

/** Who answers for the data of visitors, as the page about privacy has to say. */
export const CONTACT = { name: 'Arkadiusz Babiarz', mail: 'contact@candlespan.com' }
