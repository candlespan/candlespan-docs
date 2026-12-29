// www.candlespan.com has no pages: every address leads to the same one without "www", so search engines see each page once.
export default {
  fetch(request: Request): Response {
    const { pathname, search } = new URL(request.url)
    return Response.redirect(`https://candlespan.com${pathname}${search}`, 301)
  },
}
