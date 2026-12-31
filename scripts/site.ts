// Stages the pages of a build: this repository's docs/ plus the articles of the
// blog repository, which are not part of this repository.
//
// The staged tree is what VitePress builds (SITE_SRC_DIR). Staging keeps the two
// repositories apart: no article is ever copied into this repository, and the
// blog checkout is never written to. It is the same trick openartifact.github.io
// uses for the trees of older releases (git archive into a temporary directory).
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join, relative, resolve, sep } from 'node:path'
import { readArticles } from '../.vitepress/blog'

const BLOG_REPO = 'duhongming1990/blog'
// Never published: version control, CI config, and key material.
const SKIP_DIRS = new Set(['.git', '.github', '.idea', '.vscode', 'node_modules'])
const SKIP_SUFFIXES = new Set(['.pem', '.key'])
// Hidden files stay out as well, apart from templates that are meant to be read.
const ALLOWED_HIDDEN = new Set(['.env.example'])

/** Copy filter: everything of an article except what must not be published. */
function publishable(base: string) {
  return (source: string): boolean => {
    const rel = relative(base, source)
    if (!rel) return true
    for (const part of rel.split(sep)) {
      if (SKIP_DIRS.has(part)) return false
      if (part.startsWith('.') && !ALLOWED_HIDDEN.has(part)) return false
    }
    return !SKIP_SUFFIXES.has(extname(rel).toLowerCase())
  }
}

/** Last commit date of an article in the blog checkout; empty outside git. */
function lastCommit(blogDir: string, path: string): string {
  const result = Bun.spawnSync(['git', '-C', blogDir, 'log', '-1', '--format=%cs', '--', path], {
    stdout: 'pipe',
    stderr: 'ignore',
  })
  return result.exitCode === 0 ? result.stdout.toString().trim() : ''
}

function blogIndex(articles: { slug: string; title: string; summary: string; date: string }[]): string {
  const lines = [
    '---',
    // The list is a table of contents, not a page to discuss.
    'comments: false',
    '---',
    '',
    '# 博客',
    '',
    `这里的文章同步自 [${BLOG_REPO}](https://github.com/${BLOG_REPO})：构建站点时从博客仓库取源码渲染，`
      + '本站仓库里不保存文章副本，博客更新后站点会自动重新发布。',
    '',
    '## 文章',
    '',
  ]
  if (!articles.length) lines.push('暂未同步到文章。')
  for (const article of articles) {
    const when = article.date ? `${article.date} · ` : ''
    lines.push(`- ${when}**[${article.title}](/blog/${article.slug}/)**`)
    if (article.summary) lines.push('', `  ${article.summary}`)
    lines.push('')
  }
  return `${lines.join('\n').trimEnd()}\n`
}

/**
 * Builds the tree VitePress renders and returns its path:
 *
 *   <stage>/            this repository's docs/
 *   <stage>/blog/       articles of the blog checkout, README.md kept as is
 *   <stage>/blog/index.md, articles.json
 */
export function stageSite(blogDir: string): string {
  const pages = resolve('docs')
  if (!existsSync(join(pages, 'index.md'))) throw new Error(`${pages}/index.md not found`)
  if (!existsSync(blogDir)) throw new Error(`blog checkout not found: ${blogDir} (pass --blog=<path>)`)

  const stage = mkdtempSync(join(tmpdir(), 'duhongming1990-site-'))
  cpSync(pages, stage, { recursive: true })

  const dates = new Map<string, string>()
  for (const entry of readdirSync(blogDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue
    if (!existsSync(join(blogDir, entry.name, 'README.md'))) continue
    dates.set(entry.name, lastCommit(blogDir, entry.name))
  }

  const articles = readArticles(blogDir, dates)
  if (!articles.length) throw new Error(`no article found in ${blogDir}: expected <article>/README.md`)

  const out = join(stage, 'blog')
  mkdirSync(out, { recursive: true })
  const meta: { slug: string; title: string; summary: string; date: string; pages: unknown }[] = []
  for (const article of articles) {
    const source = join(blogDir, article.slug)
    cpSync(source, join(out, article.slug), { recursive: true, filter: publishable(source) })
    meta.push({
      slug: article.slug,
      title: article.title,
      summary: article.summary,
      date: dates.get(article.slug) ?? '',
      pages: article.pages,
    })
  }

  writeFileSync(join(out, 'articles.json'), `${JSON.stringify(meta, null, 2)}\n`)
  writeFileSync(join(out, 'index.md'), blogIndex(meta))
  return stage
}
