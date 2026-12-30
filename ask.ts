// Context7 Ask: a search for AI agents that a third party runs. Each place that tells an agent about it takes its text from here.
const SITE_KEY = 'ask_3f8c7125c494550951b4543c'
export const ENDPOINT = `https://context7.com/api/v2/ask?siteKey=${SITE_KEY}`

/** Context7 looks for it to know that the site is ours. */
export const verificationTag = { tag: 'meta' as const, attrs: { name: 'context7-site-verification', content: SITE_KEY } }

export const SEARCH = `This site has a search endpoint: ${ENDPOINT}&query=<URL-encoded question>. It returns documentation that answers the question, with a source link for each part. No API key is needed. If nothing matches, it says so.`

/** An older version has no Markdown. */
export const pageIndex = (address: string, hasMarkdown = true) => `Page index: ${address}/llms.txt.${hasMarkdown ? ' Add index.md to the URL of a guide, an API page or an example for its Markdown.' : ''}`
