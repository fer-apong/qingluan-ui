<template>
  <nav v-if="items.length > 1" class="docs-toc" aria-label="本页目录">
    <span class="docs-toc__title">本页</span>
    <ul class="docs-toc__list">
      <li
        v-for="item in items"
        :key="item.id"
        :class="`docs-toc__item docs-toc__item--h${item.level}`"
      >
        <a
          class="docs-toc__link"
          :class="{ 'docs-toc__link--active': item.id === activeId }"
          :href="`#${item.id}`"
        >{{ item.text }}</a>
      </li>
    </ul>
  </nav>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";

/* ============================================================
   右页内导航
   ------------------------------------------------------------
   条目从页面里的 h2 / h3 生成，不另维护一份目录 —— 标题改了
   目录自动跟着变。

   滚动高亮用 IntersectionObserver 而不是 scroll 事件：后者每帧
   都要算位置，长页面里会掉帧。

   ⚠️ h2 的 id 由 main.ts 在挂载前补写（标题原文里没有 id）。
   ============================================================ */

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

const items = ref<TocItem[]>([]);
const activeId = ref("");

let observer: IntersectionObserver | null = null;

onMounted(() => {
  /* ⚠️ 排除演示区里的标题。演示内容里的 h2/h3（如「安装」）是文章内部
     结构，不是页面章节 —— 放进目录会多出一个点进去没内容的假条目。
     用 :not([data-demo] *) 整片排除，不点名单个类。 */
  const headings = Array.from(
    document.querySelectorAll<HTMLElement>(
      ".container h2:not([data-demo] *), .container h3:not([data-demo] *)",
    ),
  );

  items.value = headings
    .filter((h) => h.id)
    .map((h) => ({
      id: h.id,
      text: (h.textContent ?? "").trim(),
      level: h.tagName === "H3" ? 3 : 2,
    }));

  if (items.value.length === 0) return;

  /* 视口上方 20% 处作为"当前"判定线 */
  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) activeId.value = visible[0].target.id;
    },
    { rootMargin: "-15% 0px -70% 0px", threshold: 0 },
  );

  for (const item of items.value) {
    const el = document.getElementById(item.id);
    if (el) observer.observe(el);
  }
});

onUnmounted(() => {
  observer?.disconnect();
});
</script>
