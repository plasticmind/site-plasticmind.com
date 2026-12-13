# Plasticmind.com v2

Personal blog for Jesse Gardner. Eleventy static site, vanilla CSS, Markdown content.

## Commands

```bash
npm start          # Dev server at localhost:8080
npm run build:prod # Production build
```

## Hosting and deploys

**Cloudflare Pages serves plasticmind.com.** It's the Pages project `plasticmind-com`. In Cloudflare DNS, `plasticmind.com` and `www` are proxied CNAMEs to `plasticmind-com.pages.dev` (confirmed November 11, 2026).

**Netlify doesn't serve this site,** even though it looks like it might:
- A Netlify project named "plasticmind" builds every push to `main` and labels each build "Production." Those builds only update `plasticmind.netlify.app`. No DNS record sends plasticmind.com traffic there.
- `netlify.toml` and `.netlify/` only configure that Netlify project.
- Cloudflare does proxy to Netlify for other subdomains (`books.`, `kiosk.`). That's the source of the "Cloudflare in front of Netlify" mix-up.
- Plan as of November 11, 2026: disconnect the Netlify "plasticmind" project from GitHub so each push builds once.

**Publishing:** commit to `main` and push. Pages usually goes live in about 70 seconds.

**Checking a deploy:**
- Read the "Cloudflare Pages" check on the commit in GitHub, or run `npx wrangler pages deployment list --project-name plasticmind-com`. If Wrangler says "Failed to fetch auth token," run `npx wrangler login`.
- The "pages-build-deployment" GitHub Pages check fails on every commit (Jekyll can't build Nunjucks). Ignore it.
- To confirm which host answers a URL, request `/.netlify/images?url=/assets/i/jesse-gardner.jpg&w=20` on it. Pages returns 404; Netlify returns an image.

**Before you push a renamed file:** `git mv` stages the rename but not edits you made to the file before the move. Run `git add` on the new path, or check `git show HEAD:<path>` after committing.

## Labs

`/labs/` lists experiments from `src/_data/labs.js`, most recently updated first, with a search field at the top. Each lab lives in its own repository and deploys itself. This repository only links to it. To publish a new lab or update one, use the global `plasticmind-labs` skill (`~/.claude/skills/plasticmind-labs/`), which has the steps, templates, and a live checker.

- **How a lab is served:** each lab is a Cloudflare Worker with static assets only, no script. Its `wrangler.jsonc` claims the route `plasticmind.com/labs/<slug>*`. Exact-path routes don't match URLs with a query string, so don't split it. Worker routes take precedence over the Pages custom domain, but only for those paths, so the rest of the site still comes from Pages.
- **Asset paths:** stage the lab's files at `<assets dir>/labs/<slug>/` so paths match the route. The lab must load its files by relative path.
- **What each lab publishes for its card:** `preview.webp`, a 16:10 screen cap, and `lab.json`, `{"updated": "<ISO date>"}`, which the lab's deploy script writes from the author date of the lab's latest commit. Commits that only publish a lab don't count: their subjects start with `Labs:` (or `<type>(labs):`), or they carry a `labs-publish` note in `refs/notes/labs`. The build reads `lab.json` for "Last updated" and sorts the list by it, and a script on `/labs/` refreshes the dates and the order in the browser, so both stay current without a site rebuild. A lab that can't be reached still gets a card, without the date.
- **The page:** the list uses the U.S. Web Design System's Collection pattern (`.c-collection`): hairline rules, no card fill or rounded corners. A search field (`.c-filter`) sits above the list: plain words match a lab's title, kind, description, and tags; a query that starts with `#` matches tags. The five most-used tags appear under it as suggestions that fill the field. The query stays in the URL as `?q=`, and the older `?tag=<slug>` links still work. Reuse existing tags when they fit.
- **Cost:** static asset requests are free and unlimited, so labs don't count against the Workers Paid request quota.
- **To add a lab:** deploy it from its own repository, check `https://plasticmind.com/labs/<slug>/`, then add an entry to `labs.js` and push. Examples: `~/Sites/nys-labs/poc-nys-civ` (a web app) and `~/Sites/labs/extension-stay-pinned` (a landing page for a Chrome extension). Each has a `wrangler.jsonc` and deploys with `scripts/deploy-lab.sh`.
- **Don't** use `wrangler pages project create` for a lab. Wrangler 4.170 turns it into a Workers deploy that auto-detects a folder and uploads everything in it.

## Structure

- `src/content/posts/*.md` - Blog posts (essays)
- `src/content/notes/*.md` - Short notes at `/notes/<slug>/` (see `notes.11tydata.js`)
- `src/content/elsewhere/*.md` - Off-site work (talks, podcasts, releases, awards, press), one file each; no pages of their own (see `elsewhere.11tydata.js`)
- `src/content/topics/` - Topic hubs at `/topics/` and `/topics/<topic>/`
- `src/_includes/layouts/` - Nunjucks templates (base.njk, post.njk)
- `src/_includes/partials/` - Reusable template parts
- `src/assets/css/` - Stylesheets (global.css, tokens-primitive.css, tokens-semantic.css, prism.css)
- `src/_11ty/filters/` - Eleventy filters
- `src/_11ty/collections/` - Custom collections (posts, tagList, categoryList, topicHubs, entries, now)
- `src/_data/` - Global data (site.js, topicMap.json, categoryDescriptions.json, tagDescriptions.json, plus fetched `nysdsReleases.js` and `pdsIssues.js`)
- `.eleventy.js` - Build configuration with plugins
- `public/` - Generated output (don't edit)

## Layout & Navigation

**Shell**: `base.njk` wraps everything in `.l-shell[data-drawer]` → left drawer + `main.l-main` + right drawer + footer.

**Header** (`partials/site-header.njk`): Fixed header with Plasticmind pill logo. Mini-menu dropdown (Journal, Work, Archives). Menu button opens left drawer.

**Drawers** (`partials/drawer-left.njk`, `drawer-right.njk`): Left drawer has nav links + search UI + theme/text controls. Right drawer is settings. Managed by `global.js` via `data-drawer-target` buttons, `inert` attribute, keyboard shortcuts (`[`/`]` to toggle, `Escape` to close).

**Search UI** (already scaffolded, no backend): In `drawer-left.njk` — a bottom drawer (`#search-drawer`) with `<input type="search">`, submit button, and `#search-results` container. Styled as `.l-bottom-drawer` / `.c-search-form`. Needs a search engine wired up.

**Post count**: ~599 posts as of March 2026.

## Key Patterns

**Posts**: Set `draft: true` to hide from build. URLs publish to `/journal/[slug]/`.

**CSS tokens**: Use semantic tokens (`--color-text`, `--color-link`) not primitives. Brand pink is `--coral-500`.

**Templates**: Nunjucks. Access posts via `collections.posts`.

**Theme system**: Three modes (light/system/dark) stored in localStorage. `data-theme` on `<html>` is resolved value, `data-theme-pref` is user preference.

**Code blocks**: Prism.js via `@11ty/eleventy-plugin-syntaxhighlight` for fenced Markdown blocks. Legacy `<pre><code>` blocks (from WP migration) get client-side highlighting via `prism-legacy.js` — only loaded on pages that need it. Auto-detects CSS, JS, or markup.

**SVG icons**: Use `currentColor` for adaptive fills, `var(--color-surface)` for knockout areas.

## Taxonomy

**Topics** (v3): six professional topics plus Life, defined in `src/_data/topicMap.json` (`ai-agents`, `accessibility`, `design-systems`, `leadership-teams`, `publishing-platforms`, `web-craft`, `life`). Each post lists `topics: [primary, ...]` in front matter; the first is its home. A post without the line gets topics from the map: personal posts go to Life, professional ones follow their tags and category. Hubs at `/topics/<slug>/`.

**Categories** (17) and **tags** (15) stay in front matter. Their old pages no longer build: `/category/<slug>/` and `/tags/<slug>/` redirect to the topic hub the map names, with narrow ones as a filter (`?c=<category>` or `?t=<tag>`). Life uses the old personal categories as filters.

**Journal page**: `/journal/` (renamed from `/blog/`). Shows title + hashtag category + subtitle + date. `/blog/` redirects to `/journal/`.

## Post Frontmatter

- `slug` - Permalink (falls back to slugified title)
- `primary_category` - Main category, uppercase (bold in footer, displayed lowercase)
- `tags` - Array of tags, always lowercase
- `context` - "personal" or "professional" (affects archive banner)
- `archive` - Set `true` for older posts needing caveat banner
- `featured_image_url` - Hero image, also the share-card image (falls back to the post's first image, then the logo)
- `meta_description` - Search snippet. Falls back to `excerpt`, then `subtitle`, then the post's opening text
- `seo_title` - Overrides the whole `<title>` (use it to tell apart posts that share a title)
- `tier` - `featured` (a topic's start-here pick), `kept` (the default), `archived` (noindex, still in site search and the archive), or `retired` (doesn't build; its URL redirects to its topic hub, and the file stays so it can come back). Set on every post in milestone 0 (December 2026)
- `topics` - Array of topic slugs, primary first (see Taxonomy)
- `noindex: true` - Keeps the post on the site and in site search, but out of search engines and the sitemap. Set on 81 short personal posts from 2015 and earlier
- `crawl: "false"` - Hides the page from search engines, the sitemap, and site search

## Assets

Post images go flat in `src/assets/i/` (served at `/assets/i/`). No subdirectories except `logos/`.

**After adding a JPEG or PNG, run `node scripts/optimize-images.js`** and commit what it writes. It makes WebP copies (full size and `-800w`) and updates `src/_11ty/image-manifest.json`. The `pictures` transform in `.eleventy.js` uses the manifest to wrap images in `<picture>` and set width and height. An image missing from the manifest still works, without WebP. Give every content image alt text. WP assets dump at `/tmp/plasticmind-com-assets/` for reference. Run `node scripts/asset-check.js --missing-only` to find broken image refs.

## Gotchas

**YAML**: Always quote `title`, `subtitle`, `excerpt`, `meta_description`. Special chars (`: * | # &`) break unquoted values.

**Markdown**: Headings must start at column 1 (no leading whitespace). HTML block elements (`<blockquote>`, `<img>`, `<div>`) need blank lines before and after them or Markdown won't process adjacent content.

**Eleventy data files**: Use JSON not YAML. Avoid naming collisions with frontmatter fields (use `tagDescriptions.json` not `tags.json`).

**Redirects**: hand-written rules live in `src/_11ty/redirects-manual.txt`. The build writes `public/_redirects` from them plus generated rules for categories, tags, retired posts, and journal list pages past the end, and rewrites every target to its final URL so nothing redirects twice (`src/_11ty/redirects.js`). **Cloudflare Pages applies a matching redirect even when a file exists at that path**, so a rule must never name a page the site builds. `scripts/check-urls.js` runs after every build and fails it if any of the v2 site's URLs (`scripts/v2-urls.txt`) ends in a 404 or two redirects, or if a redirect hides a built page. Eleventy doesn't empty `public/`, so to check locally, build into an empty folder (`npx eleventy --output=<dir>`) and run `node scripts/check-urls.js <dir>`. Limits: 2,000 static rules and 100 dynamic ones, statics first.

## Filters & Collections

**Filters** (`src/_11ty/filters/`): `excludeDrafts`, `excludeFuture`, `excludeNoIndex` (crawl: "false"), `relatedPosts` (by tags/categories), `postsByMonthYear`, date formatters (`dateISO`, `dateFull`, `dateShort`).

**Collections** (`src/_11ty/collections/`): `posts.js` (filtered, sorted newest-first), `tagList.js`, `categoryList.js`, `sitemapHubs.js` (topic and section pages for the sitemap), `topicHubs.js` (each topic with its posts and start-here picks), and `entries.js`: `entries` merges essays, notes, labs, elsewhere files, fetched NYSDS releases, and fetched PDS issues into one shape, and `now` applies the Now digest rules (pinned first, then at most two per type and six in all, 60 days, notes 14). `/entries.json` writes both.

**Fetched data**: `nysdsReleases.js` (GitHub API) and `pdsIssues.js` (PDS RSS) use Eleventy Fetch with a one-day cache in `.cache/`. A source that's down drops out of the build instead of failing it. `.github/workflows/daily-rebuild.yml` rebuilds the site each morning through a Cloudflare Pages deploy hook (secret `CF_PAGES_DEPLOY_HOOK`), so Now expires entries without a commit.

## Non-Obvious

- `ELEVENTY_ENV` controls dev vs prod (affects site URL)
- Post images go in `src/assets/i/`
- Permalink generation in `src/content/posts/posts.11tydata.js`
- Archive banner dismissal stored in localStorage as `archive-banner-dismissed-{slug}`
- Header z-index 150, archive banner z-index 200
- `.u-visually-hidden` hides visually but keeps accessible to screen readers
- `global.js` handles drawer state, theme toggle, text size/line-height controls
- Fonts: Bricolage Grotesque (headings), Instrument Sans (body), Roboto Mono (code). Self-hosted in `src/assets/fonts/` (`fonts.css`), not loaded from Google Fonts
- Structured data (Person, BlogPosting, ProfilePage) lives in `partials/structured-data.njk`; the bio and profile links it uses are `site.author` in `src/_data/site.js`
- Google Analytics loads after the page's `load` event (see `head-meta.njk`)
- Spacing tokens: `--space-xs` through `--space-xl`; border radius: `--radius-sm`, `--radius-lg`, `--radius-round`
