# karac.dev

Source for [karac.dev](https://karac.dev) — the website for the
[Kāra programming language](https://github.com/karalang/kara).

Built with [Astro](https://astro.build) + [Starlight](https://starlight.astro.build),
deployed to GitHub Pages by [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
on every push to `main` (plus a daily scheduled rebuild — see below).

## Editing the site

Pages are Markdown/MDX under `src/content/docs/`:

- `index.mdx` — the landing page (splash template)
- `guides/` — guide pages, listed in the sidebar configured in `astro.config.mjs`

Local development:

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # production build into dist/
```

## The Kāra Book (`/book/`)

The book's **source does not live in this repo**. It is an mdBook in the
compiler repo at [`karalang/kara`](https://github.com/karalang/kara) under
`docs/book/`, kept next to the compiler so language changes and their
documentation land in the same PR.

At deploy time the workflow checks out that repo (sparse, `docs/book` only),
renders it with a pinned mdBook release into `public/book/`, and Astro ships
the result verbatim at [karac.dev/book/](https://karac.dev/book/).
`public/book/` is gitignored here — never commit rendered book output.

Because the book is rendered from `karalang/kara@main`, book edits reach the
live site on the next deploy after they're pushed there: any website push, a
manual `workflow_dispatch`, or the daily scheduled rebuild.

## Analytics and search impressions

Nothing is tracked until two **repository variables** are set under
*Settings → Secrets and variables → Actions → Variables*. They are variables
rather than secrets because both strings are served to every visitor in the page
source; neither is a credential. Leaving either unset is a supported state — the
corresponding tag is simply omitted, which is also why a local `npm run build`
ships neither and no beacon ever fires from a dev machine.

| Variable | Where it comes from |
|---|---|
| `GOOGLE_SITE_VERIFICATION` | Search Console → *HTML tag* method — the `content="…"` value only, not the whole tag |
| `CLOUDFLARE_ANALYTICS_TOKEN` | Cloudflare Web Analytics → the JS snippet — the value inside `data-cf-beacon='{"token": "…"}'` |

Both reach the site through two paths, because the site has three families of
page and only one of them goes through Astro:

- **Astro/Starlight pages** (`/`, `/guides/*`, `/demos`) — the `analyticsHead`
  block in [`astro.config.mjs`](astro.config.mjs).
- **The book** (`/book/*`, mdBook) and **the demos** (`/prism/`, `/veil/`) —
  static HTML Astro copies verbatim, patched by
  [`scripts/inject-analytics.mjs`](scripts/inject-analytics.mjs), which the
  deploy workflow runs after the book render and before the Astro build. It
  edits `public/**/*.html` in place, so it is meant for the throwaway CI
  checkout; run it locally only if you intend to `git checkout` afterwards.

### Search impressions (Google Search Console)

Impressions in the Search Console sense — how often a page appeared in results,
for which queries, at what position.

1. Verify at [search.google.com/search-console](https://search.google.com/search-console).
   Prefer a **Domain** property (`karac.dev`) verified by DNS TXT record: it
   covers `www`, every subdomain, and both http/https at once, and needs no
   repository variable at all. The `GOOGLE_SITE_VERIFICATION` variable exists
   for the *URL-prefix* alternative, which verifies only the exact origin.
2. Submit `https://karac.dev/sitemap-index.xml` under *Sitemaps*
   (`public/robots.txt` already advertises it).
3. Repeat at [Bing Webmaster Tools](https://www.bing.com/webmasters), which
   imports Search Console verification directly and feeds DuckDuckGo.

Data accrues from the moment of verification and is **not** retroactive, so
verifying early is most of the value.

**The book is not in the sitemap.** `@astrojs/sitemap` only sees Astro routes,
and `/book/*` is rendered by mdBook into `public/` — so those pages are found by
crawling the sidebar link rather than by the sitemap. If book traffic starts to
matter, generate a sitemap for it in the deploy workflow and list it in
`robots.txt`.

### Pageviews (Cloudflare Web Analytics)

1. [dash.cloudflare.com](https://dash.cloudflare.com) → *Web Analytics* → add
   `karac.dev`. The domain does **not** need to use Cloudflare DNS — the beacon
   is a plain script tag, which is what makes it work on GitHub Pages.
2. Copy the token out of the snippet into `CLOUDFLARE_ANALYTICS_TOKEN`.
3. Re-run the deploy (any push to `main`, or a manual `workflow_dispatch`).

Cookieless and page-level, so it needs no consent banner. It cannot see image
data, and the demos' "nothing is uploaded" claim is about the image, which is
untouched by this — but if you would still rather keep those two pages free of
any third-party request, `EXCLUDE` at the top of `scripts/inject-analytics.mjs`
takes them out in one line.

**`/prism/` may not report.** Prism registers a COOP/COEP service worker to get
`crossOriginIsolated` for its threaded WebAssembly, and under
`Cross-Origin-Embedder-Policy: require-corp` a cross-origin script can be
blocked unless it carries a `Cross-Origin-Resource-Policy` header. Whether
Cloudflare's beacon does was not verified. If `/prism/` shows no traffic, open
its DevTools console: a blocked-by-COEP error there is the explanation. Nothing
breaks either way — a blocked beacon costs that one page's pageviews, and
Search Console still covers it.

## Custom domain notes

`public/CNAME` pins the `karac.dev` custom domain. Two GitHub Pages
behaviours that have bitten before:

- Switching the Pages build type (legacy ↔ workflow) **silently clears the
  custom domain** — re-set it afterwards.
- Re-setting the custom domain resets *Enforce HTTPS* to off — re-enable it
  once the certificate validates.
