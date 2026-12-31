// Builds the site into _site/: this repository's pages and the articles of a
// checkout of duhongming1990/blog (see scripts/site.ts for the staging).
//
// Usage: bun scripts/build.ts [--blog=<path>] [--dev] [--keep]
//   --blog   blog checkout to publish (default $BLOG_SRC or ../blog)
//   --dev    run the VitePress dev server on the staged tree instead
//   --keep   keep the staged tree after the build, and print its path
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { renderFeed, type FeedArticle } from './feed'
import { stageSite } from './site'

const argv = process.argv.slice(2)
const flag = (name: string) => argv.some((arg) => arg === `--${name}`)
const blogArg = argv.find((arg) => arg.startsWith('--blog='))?.split('=')[1]
const dev = flag('dev')

const blogDir = resolve(blogArg ?? process.env.BLOG_SRC ?? '../blog')
const stage = stageSite(blogDir)
console.log(`staged ${blogDir} into ${stage}`)

const env = { ...process.env, SITE_SRC_DIR: stage, SITE_OUT_DIR: resolve('_site') }
const result = Bun.spawnSync(['bunx', '--bun', 'vitepress', dev ? 'dev' : 'build'], {
  env,
  stdin: 'inherit',
  stdout: 'inherit',
  stderr: 'inherit',
})

// The per-model comparison pages are plain HTML with their own topics.js: they
// are not VitePress pages, they are copied in next to the built site.
if (!dev && result.exitCode === 0) {
  const comparison = resolve('vs')
  if (existsSync(comparison)) {
    cpSync(comparison, join(resolve('_site'), 'vs'), { recursive: true })
    console.log('copied vs/ into _site/vs')
  }

  // The Atom feed of the articles, from the metadata the staging wrote.
  const articles = JSON.parse(
    readFileSync(join(stage, 'blog', 'articles.json'), 'utf8'),
  ) as FeedArticle[]
  const origin = process.env.SITE_ORIGIN ?? 'https://blog.duhongming.top'
  writeFileSync(join(resolve('_site'), 'feed.xml'), renderFeed(articles, origin))
  console.log(`wrote _site/feed.xml with ${articles.length} article(s)`)
}

// A dev server cannot start without a staged tree, but its run does not end here.
if (!dev && !flag('keep')) rmSync(stage, { recursive: true, force: true })
if (dev || flag('keep')) console.log(`staged tree kept at ${stage}`)
process.exit(result.exitCode ?? 1)
