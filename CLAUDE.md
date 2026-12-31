# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This Repo Is

A GitHub Pages site for duhongming1990, built with VitePress. The repository holds
only the site itself — configuration, build scripts and a few pages of its own
(`docs/`). The blog articles are **not** here: they live in
[`duhongming1990/blog`](https://github.com/duhongming1990/blog) and are rendered
from a checkout of it at build time, the way
[openartifact.github.io](https://github.com/openartifact/openartifact.github.io)
publishes the OpenArtifact docs.

## Architecture

```
docs/                    pages this repository owns (home, bytebytego, IDEA)
.vitepress/config.ts     VitePress config; blog sidebar built from articles.json
.vitepress/blog.ts       reads article titles, summaries and sub-pages from a tree
scripts/site.ts          stages docs/ + the blog checkout into a temp dir (SITE_SRC_DIR)
scripts/build.ts         build entrypoint: stage, then `vitepress build` into _site/
scripts/feed.ts          Atom feed of the articles (written to _site/feed.xml at build time)
.vitepress/theme/        default theme extended with Comments.vue (giscus)
.github/workflows/pages.yml  CI: check out the blog, build, deploy to Pages
vs/                      per-model comparison HTML pages, copied to /vs/ after the build
```

- `scripts/feed.ts` renders the Atom feed from the same `articles.json`; `feed.xml`
  is part of the published site, so new articles show up in it after a rebuild.

**Key flow:** `scripts/build.ts` → `scripts/site.ts` copies `docs/` and every
`<article>/README.md` of the blog checkout into a temporary tree, writes
`blog/index.md` and `blog/articles.json` there → VitePress builds that tree
(`srcDir` from `SITE_SRC_DIR`, `README.md` rewritten to `index.md`) → `_site/`,
published by `actions/deploy-pages`.

## Development

```sh
bun install
git clone https://github.com/duhongming1990/blog ../blog   # default article source
bun run dev                                                # staged tree + dev server
bun run build                                              # → _site/
bun scripts/build.ts --blog=<path> --keep                  # other checkout, keep staging
```

No build step beyond VitePress; nothing to lint.

## Conventions

- Never copy articles into this repository. If the blog needs different rendering,
  change `scripts/site.ts` (the staging) or `.vitepress/`, not the blog checkout.
- An article is `<slug>/README.md` plus its asset directories, matching its GitHub
  layout, so relative image links work unchanged. Sub-directories that also hold a
  `README.md` become pages under that article.
- Staging skips `.git`, `.github`, hidden files (except `.env.example`), `*.pem`
  and `*.key`: nothing private reaches the published site.
- Pages this repository owns go in `docs/`; add a `nav` entry in
  `.vitepress/config.ts` for anything that should be reachable.
- Community accounts (CSDN, 微博, 哔哩哔哩, 公众号) appear twice: as `themeConfig.socialLinks`
  in `.vitepress/config.ts` (marks from `simple-icons`) and as links on `docs/about.md`.
  Change both together.
- Comments are on for every content page. A page opts out with `comments: false`
  in its front matter (the generated blog index does); the widget is giscus, one
  GitHub Discussion per page path, configured in `.vitepress/theme/giscus.ts`.
  Posting needs the giscus GitHub App installed on this repository.
- `vs/` is plain HTML with its own `topics.js`: `scripts/build.ts` copies it to
  `_site/vs/` after the VitePress build, and the nav links to it with `target="_self"`
  because it is not a route of the VitePress app.

## Publishing

Push to `main`. The workflow also runs every 15 minutes and rebuilds only when the
blog's newest commit differs from the `source.txt` fingerprint of the published
site, so blog changes reach this site without a commit here. A push to the `rebuild`
branch forces a rebuild.
