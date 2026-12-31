// Build parameters, all from the environment, so the same config builds the site
// from a staged tree:
//
//   SITE_SRC_DIR  pages to build (scripts/site.ts stages docs/ and the blog here)
//   SITE_OUT_DIR  output directory                       (default _site)
//   SITE_ORIGIN   canonical origin for the sitemap       (default the Pages host)
//
// The blog articles are not part of this repository: scripts/site.ts copies them
// out of a checkout of duhongming1990/blog into the staged tree before the build.
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { siBilibili, siCsdn, siSinaweibo, siWechat } from 'simple-icons'
import { defineConfig, type DefaultTheme } from 'vitepress'
import { shortTitle, type BlogArticle } from './blog'

const srcDir = resolve(process.env.SITE_SRC_DIR ?? 'docs')
const outDir = resolve(process.env.SITE_OUT_DIR ?? '_site')
const origin = (process.env.SITE_ORIGIN ?? 'https://blog.duhongming.top').replace(/\/?$/, '')
const base = process.env.SITE_BASE ?? '/'

const siteRepo = 'https://github.com/duhongming1990/duhongming1990.github.io'
const blogRepo = 'https://github.com/duhongming1990/blog'

// The default theme only ships GitHub, X and a few others. The community accounts
// are drawn from simple-icons, so each link carries its own mark.
function brand({ title, path }: { title: string; path: string }): { svg: string } {
  return {
    svg: `<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>${title}</title><path d="${path}" fill="currentColor"/></svg>`,
  }
}

// Written by scripts/site.ts next to the staged articles: the index and the
// sidebar are ordered by it (newest first).
function readArticles(): BlogArticle[] {
  const file = join(srcDir, 'blog', 'articles.json')
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as BlogArticle[]) : []
}

const blogSidebar: DefaultTheme.SidebarItem[] = [
  { text: '全部文章', link: '/blog/' },
  ...readArticles().map((article) =>
    article.pages.length
      ? {
          text: shortTitle(article.title),
          link: `/blog/${article.slug}/`,
          collapsed: false,
          items: article.pages.map((page) => ({
            text: page.title,
            link: `/blog/${article.slug}/${page.slug}/`,
          })),
        }
      : { text: shortTitle(article.title), link: `/blog/${article.slug}/` },
  ),
]

export default defineConfig({
  title: '杜莱恩特',
  titleTemplate: ':title | 杜莱恩特',
  description: 'AI 模型输出对比、系统设计笔记与博客文章',
  lang: 'zh-CN',
  base,
  srcDir,
  outDir,
  cacheDir: '.vitepress/cache',
  cleanUrls: true,
  // An article is a directory with a README.md, like on GitHub: rewrite it to the
  // directory index so /blog/<article>/ is the page and its sibling links work.
  rewrites: {
    'blog/:article/README.md': 'blog/:article/index.md',
    'blog/:article/:page/README.md': 'blog/:article/:page/index.md',
  },
  sitemap: { hostname: origin },
  head: [
    // Lets readers and aggregators find the feed from any page.
    ['link', { rel: 'alternate', type: 'application/atom+xml', title: '杜莱恩特 · 博客', href: '/feed.xml' }],
    ['meta', { name: 'og:site_name', content: '杜莱恩特' }],
    ['meta', { name: 'og:type', content: 'website' }],
    ['meta', { name: 'twitter:card', content: 'summary' }],
  ],
  markdown: {
    // GitHub's heading ids, so anchors shared from the repository keep working.
    anchor: { slugify: (str: string) => str.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-') },
  },
  vite: {
    // The staged tree lives outside this repository; the dev server has to serve it.
    server: { fs: { allow: [resolve('.'), srcDir] } },
    resolve: {
      // Pages of the staged tree sit outside this repo's node_modules, so the
      // imports VitePress injects into them would not resolve on their own.
      alias: [{ find: /^vue(\/.*)?$/, replacement: `${resolve('node_modules/vue')}$1` }],
    },
  },
  themeConfig: {
    nav: [
      { text: '首页', link: '/' },
      { text: '博客', link: '/blog/' },
      // The comparison pages are copied in after the build, not VitePress routes:
      // the link has to be a full page load.
      { text: 'AI 对比', link: '/vs/', target: '_self' },
      { text: 'bytebytego', link: '/bytebytego' },
      { text: 'IDEA', link: '/IDEA' },
      { text: '关于', link: '/about' },
    ],
    sidebar: { '/blog/': blogSidebar },
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    darkModeSwitchLabel: '外观',
    sidebarMenuLabel: '文章',
    returnToTopLabel: '回到顶部',
    search: { provider: 'local' },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/duhongming1990', ariaLabel: 'GitHub' },
      { icon: brand(siCsdn), link: 'https://blog.csdn.net/sinat_15906013', ariaLabel: 'CSDN' },
      { icon: brand(siSinaweibo), link: 'https://weibo.com/u/2722951993', ariaLabel: '微博' },
      { icon: brand(siBilibili), link: 'https://space.bilibili.com/95736589', ariaLabel: '哔哩哔哩' },
      { icon: brand(siWechat), link: 'https://mp.weixin.qq.com/s/pHWh1347Q-FHs8yB76TesA', ariaLabel: '微信公众号' },
    ],
    footer: {
      message: `本站源码：<a href="${siteRepo}">duhongming1990.github.io</a> · 文章源码：<a href="${blogRepo}">blog</a> · <a href="/feed.xml" target="_blank">RSS</a>`,
      copyright: 'Copyright © 2026 杜莱恩特',
    },
  },
})
