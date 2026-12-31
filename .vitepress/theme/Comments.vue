<script setup lang="ts">
// Comments of a page, backed by GitHub Discussions through giscus. Shown on every
// content page; opt out with `comments: false` in a page's front matter (the
// generated blog index does that) and on the home layout.
import { nextTick, onMounted, ref, watch } from 'vue'
import { useData, useRoute } from 'vitepress'
import { category, categoryId, repo, repoId } from './giscus'

const { frontmatter, isDark } = useData()
const route = useRoute()
const holder = ref<HTMLElement>()

const enabled = () => frontmatter.value.comments !== false && frontmatter.value.layout !== 'home'
const theme = () => (isDark.value ? 'dark' : 'light')

function mount(): void {
  const element = holder.value
  if (!element) return
  element.innerHTML = ''
  if (!enabled()) return

  const script = document.createElement('script')
  script.src = 'https://giscus.app/client.js'
  script.async = true
  script.crossOrigin = 'anonymous'
  const attributes: Record<string, string> = {
    'data-repo': repo,
    'data-repo-id': repoId,
    'data-category': category,
    'data-category-id': categoryId,
    'data-mapping': 'pathname',
    'data-strict': '0',
    'data-reactions-enabled': '1',
    'data-emit-metadata': '0',
    'data-input-position': 'top',
    'data-theme': theme(),
    'data-lang': 'zh-CN',
    'data-loading': 'lazy',
  }
  for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value)
  element.appendChild(script)
}

onMounted(mount)
// giscus reads the page URL when its script runs, and this site navigates without
// a reload: a new script is what loads the discussion of the new page.
watch(() => route.path, () => nextTick(mount))
// Switching the color mode of the site switches the widget with it.
watch(isDark, (dark) => {
  const frame = holder.value?.querySelector<HTMLIFrameElement>('iframe.giscus-frame')
  frame?.contentWindow?.postMessage(
    { giscus: { setConfig: { theme: dark ? 'dark' : 'light' } } },
    'https://giscus.app',
  )
})
</script>

<template>
  <section v-if="enabled()" class="comments">
    <h2 class="comments-title">评论</h2>
    <p class="comments-hint">
      评论使用 GitHub Discussions 存放在
      <a :href="`https://github.com/${repo}/discussions`" target="_blank" rel="noreferrer">本仓库</a>，登录 GitHub 后即可留言。
    </p>
    <div ref="holder" class="comments-holder"></div>
  </section>
</template>
