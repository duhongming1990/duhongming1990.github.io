// Atom feed of the blog articles, written next to the built site by scripts/build.ts.
// One <entry> per article, newest first: the articles are already ordered by the
// date their directory last changed in the blog repository.

export interface FeedArticle {
  slug: string
  title: string
  summary: string
  date: string
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Atom document for the newest `limit` articles; `origin` has no trailing slash. */
export function renderFeed(articles: FeedArticle[], origin: string, limit = 20): string {
  const site = origin.replace(/\/?$/, '')
  const updated = articles[0]?.date ? `${articles[0].date}T00:00:00Z` : new Date().toISOString()

  const entries = articles
    .slice(0, limit)
    .map((article) => {
      const url = `${site}/blog/${article.slug}/`
      const stamp = article.date ? `${article.date}T00:00:00Z` : updated
      return `  <entry>
    <title>${escapeXml(article.title)}</title>
    <link href="${escapeXml(url)}"/>
    <id>${escapeXml(url)}</id>
    <updated>${stamp}</updated>
${article.summary ? `    <summary>${escapeXml(article.summary)}</summary>\n` : ''}  </entry>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="zh-CN">
  <title>杜莱恩特 · 博客</title>
  <link href="${site}/"/>
  <link rel="self" href="${site}/feed.xml"/>
  <id>${site}/blog/</id>
  <updated>${updated}</updated>
  <author><name>杜莱恩特</name></author>
  <generator uri="https://vitepress.dev">VitePress</generator>
${entries}
</feed>
`
}
