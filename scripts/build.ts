// Builds the site into _site/: this repository's pages and the articles of a
// checkout of duhongming1990/blog (see scripts/site.ts for the staging).
//
// Usage: bun scripts/build.ts [--blog=<path>] [--dev] [--keep]
//   --blog   blog checkout to publish (default $BLOG_SRC or ../blog)
//   --dev    run the VitePress dev server on the staged tree instead
//   --keep   keep the staged tree after the build, and print its path
import { rmSync } from 'node:fs'
import { resolve } from 'node:path'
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

// A dev server cannot start without a staged tree, but its run does not end here.
if (!dev && !flag('keep')) rmSync(stage, { recursive: true, force: true })
if (dev || flag('keep')) console.log(`staged tree kept at ${stage}`)
process.exit(result.exitCode ?? 1)
