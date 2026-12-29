// Google's snippet for the head of every page. Its container is there from the start, and it stays idle until somebody has said yes: then `startCounting` runs.
import { ANALYTICS } from './release.ts'

/** The one file of somebody else that a page loads. Empty without an ID. */
export const CONTAINER = ANALYTICS && `https://www.googletagmanager.com/gtm.js?id=${ANALYTICS}`

export const KEY = 'candlespan-analytics'

declare global {
  interface Window {
    /** 'yes', 'no', or nothing yet. */
    counting?: string
    startCounting?: () => void
  }
}

// An answer is asked for again after half a year. Storage can be forbidden: then the question comes on every page.
const SNIPPET = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
function startCounting() {
  gtag('consent', 'update', { analytics_storage: 'granted' });
  gtag('js', new Date());
}
try {
  var kept = (localStorage.getItem('${KEY}') || '').split(' ');
  if (Date.now() - Number(kept[1]) < ${180 * 86_400_000}) window.counting = kept[0];
} catch (e) {}
if (window.counting === 'yes') startCounting();
`

export const analyticsHead = () =>
  CONTAINER
    ? [
        { tag: 'script' as const, content: SNIPPET },
        { tag: 'script' as const, attrs: { async: true, src: CONTAINER } },
      ]
    : []
