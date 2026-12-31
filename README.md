# duhongming1990.github.io

个人站点，用 [VitePress](https://vitepress.dev) 构建。本仓库只放站点本身：配置、构建脚本，以及首页和几页自己的笔记。

博客文章不在本仓库 —— 构建时从 [`duhongming1990/blog`](https://github.com/duhongming1990/blog) 取源码渲染，仓库里不保存文章副本（同 [openartifact.github.io](https://github.com/openartifact/openartifact.github.io) 的做法）。

## 本地开发

```sh
bun install
git clone https://github.com/duhongming1990/blog ../blog   # 默认从 ../blog 读文章
bun run dev                                                # http://localhost:5173
```

## 构建

```sh
bun run build     # 输出到 _site/
bun run preview   # 预览 _site/
```

`bun scripts/build.ts --blog=<path>` 指定别的 blog 检出目录；`--keep` 保留临时目录以便排查。

## 结构

```
docs/                      站点自己的页面（首页、bytebytego、IDEA）
.vitepress/config.ts       VitePress 配置；博客侧边栏由 staging 出的 articles.json 生成
.vitepress/blog.ts         从 blog 目录树读取文章标题、摘要、子页面
scripts/site.ts            把 docs/ 与 blog 文章合并到临时目录（SITE_SRC_DIR）
scripts/build.ts           构建入口：staging + vitepress build → _site/
.vitepress/theme/          默认主题 + Comments.vue（giscus 评论）
.github/workflows/pages.yml  CI：checkout blog → 构建 → GitHub Pages
vs/                        各模型生成的对比页（静态 HTML，构建后原样拷到 /vs/）
```

## 订阅

`https://blog.duhongming.top/feed.xml` 是博客文章的 Atom 订阅源：`scripts/feed.ts` 按暂存出的
`articles.json` 生成，`scripts/build.ts` 在构建完成后写入 `_site/feed.xml`（最多 20 篇，新的在前）。
每页 `<head>` 有一条 `<link rel="alternate" type="application/atom+xml">`，页脚也有 RSS 入口。

## 评论

页面评论用 [giscus](https://giscus.app)：每个页面的路径对应本仓库里的一个 GitHub Discussion
（分类 `Announcements`）。配置在 `.vitepress/theme/giscus.ts`，组件
`.vitepress/theme/Comments.vue` 由 `.vitepress/theme/index.ts` 挂在每个内容页底部。

需要在本仓库上安装 [giscus app](https://github.com/apps/giscus)（Install → 选择
`duhongming1990.github.io`），否则控件能显示但发不了评论。单个页面不想带评论区，在它的
front matter 里写 `comments: false`，生成的博客列表页就是这样。

## 发布

推送到 `main` 触发构建。此外每 15 分钟轮询一次 blog 仓库：最新提交与已发布站点的
`source.txt` 不同才重建，所以博客仓库更新后无需在这里做任何操作。也可以在 Actions
里手动 Run workflow。

## 新增一篇文章

在 blog 仓库里新建 `<slug>/README.md`（图片放 `<slug>/assets/` 等子目录，用相对路径引用），
推送后站点会自动出现 `/blog/<slug>/`。子目录里的 `README.md` 也会成为页面，
并挂在对应文章的侧边栏下。
