// Article metadata read from the blog tree: what the sidebar and the blog index
// need to name and order the pages. The articles themselves are never parsed
// beyond their first heading and first paragraph.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** A page below an article (its README.md is rewritten to index.md). */
export interface BlogPage {
  slug: string
  title: string
}

/** A top-level directory of the blog repository, published under /blog/<slug>/. */
export interface BlogArticle extends BlogPage {
  summary: string
  pages: BlogPage[]
}

const HEADING = /^#\s+(.+?)\s*$/
const SUMMARY_LIMIT = 110

function firstHeading(file: string, fallback: string): string {
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = HEADING.exec(line)
    if (match) return match[1]
  }
  return fallback
}

/** First plain paragraph, used as the teaser on the blog index. */
function firstParagraph(file: string): string {
  let fence = false
  for (const raw of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim()
    if (line.startsWith('```') || line.startsWith('~~~')) fence = !fence
    if (fence || !line) continue
    if ('#-*>|!<'.includes(line[0]) || /^\d+[.)]\s/.test(line)) continue
    const text = line
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/[*_]{1,3}/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (text) return text.length <= SUMMARY_LIMIT ? text : `${text.slice(0, SUMMARY_LIMIT).trimEnd()}…`
  }
  return ''
}

/**
 * Label for the sidebar: the part of a title before its colon when that part
 * already names the article ("本地 HTTPS 实践：mkcert + …" -> "本地 HTTPS 实践").
 * The page itself keeps the full title.
 */
export function shortTitle(title: string): string {
  const [head, ...rest] = title.split('：')
  return rest.length && head.trim().length >= 4 ? head.trim() : title
}

/**
 * Articles of the blog tree, newest first when `dates` says so. Directories
 * without a README.md are assets for their article, not pages.
 */
export function readArticles(dir: string, dates: Map<string, string> = new Map()): BlogArticle[] {
  if (!existsSync(dir)) return []
  const articles: BlogArticle[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue
    const root = join(dir, entry.name)
    const readme = join(root, 'README.md')
    if (!existsSync(readme)) continue

    const pages: BlogPage[] = []
    for (const sub of readdirSync(root, { withFileTypes: true })) {
      if (!sub.isDirectory() || sub.name.startsWith('.')) continue
      const nested = join(root, sub.name, 'README.md')
      if (existsSync(nested)) pages.push({ slug: sub.name, title: firstHeading(nested, sub.name) })
    }

    articles.push({
      slug: entry.name,
      title: firstHeading(readme, entry.name),
      summary: firstParagraph(readme),
      pages,
    })
  }
  // Newest first; the blog index and the sidebar share this order.
  return articles.sort(
    (a, b) => (dates.get(b.slug) ?? '').localeCompare(dates.get(a.slug) ?? '') || a.slug.localeCompare(b.slug),
  )
}
