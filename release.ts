// What changes with a release, and only here.

/** Where the site stands, such as 'https://charts.example', without a path. Empty: there is no sitemap, and every page asks search engines to leave it out. */
export const ADDRESS: string = 'https://candlespan.com'

/** False until the packages are on npm. The pages say so, also next to each install command. */
export const RELEASED: boolean = true

/** All packages of the library. */
export const NPM = 'https://www.npmjs.com/org/candlespan'

/** The container of Google Tag Manager, which holds the tag of Google Analytics. Empty: nothing is counted, and no visitor is asked. */
export const ANALYTICS: string = 'GTM-PCD7FR2N'
