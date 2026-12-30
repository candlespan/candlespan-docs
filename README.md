# The website of Candlespan

Promotion, documentation and running examples, as static files. Built with Astro and Starlight.

The library is the submodule `library/`, a checkout of
[candlespan/candlespan](https://github.com/candlespan/candlespan). The commit of it that is
pinned here is the version that the site shows. Guides, API and examples come from there, so
change their text in the library. `pages.ts` lists the pages with their headings and
descriptions, `example-texts.ts` has those of the examples, and `example-stories.ts` what the page
of an example says besides its code. `api-links.ts` lists the guides that explain a name of the API. `/llms.txt` is made of the first two.
`ask.ts` has what the pages tell AI agents about the search that Context7 runs for the site.

```sh
git submodule update --init
npm ci
npm run library   # the packages of the library. Again after a new commit of it
npm run dev       # http://localhost:4321. Start it again after a change of a document
npm run build     # writes dist/, the only place where the search works. Fails on a link to nothing
npm test          # how the pages are made
npm run test:site # the built site in Chromium, Firefox and WebKit
npm run pictures  # after a change of the look: new pictures of the charts. "-- social": only that for links
```

## A new version of the library

The workflow "Release" of the library does all of this in a pull request that merges itself, and then the site goes online.
By hand:

```sh
node raise.ts v0.1.1 # checks out the tag in library/, and puts the version before it in OLDER_VERSIONS of release.ts
npm run library && npm run build && npm test && npm run test:site
git add library release.ts && git commit -m "Candlespan 0.1.1"
```

The newest version is at the root. The guides, the API and the changelog of each one in
`OLDER_VERSIONS` stay at `/v0.1.0/`. Every build makes them anew from the tag, with the code of
this site, so no HTML is kept here. To drop a version, take it out of the list.

`release.ts` has the address of the site. Without one there is no sitemap, and every page asks
search engines to leave it out.

The front page and the examples are there for the newest version only. An older guide leads to
the code of its examples at the tag. `npm run dev` has no older versions.

`dist/` works at the root of any static host. One that reads `_headers` also keeps files with a hash
in their name for a year, and tells search engines which page a Markdown file belongs to.

The sitemap has the date since when the site shows the text of a page. It comes from the commits here
that changed `library/` or what this repository says on that page, so a build needs the whole history of both repositories.

With `indexnow.ts` each deploy tells Bing and others which pages have changed. That fails without stopping the deploy.

## Pull requests

The check **CI ok** is green when the build, `npm test` and `npm run test:site` in each browser are, no
new package has a known security hole, and `.github/` has no mistake. The workflow "Deploy" puts the site online
from `main`, after it has run all of that again. It starts when `release.ts` has changed, and the maintainer can start it by hand.

## Something is wrong or missing

Tell us at [candlespan/candlespan](https://github.com/candlespan/candlespan/issues), also about
a text of the documentation. It is made there.

[Apache-2.0](LICENSE)
