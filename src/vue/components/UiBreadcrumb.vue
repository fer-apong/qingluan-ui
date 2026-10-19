<template>
  <nav :aria-label="label">
    <ol class="breadcrumb">
      <li v-for="(item, index) in items" :key="item.href ?? item.text" class="breadcrumb__item">
        <a
          v-if="item.href && index < items.length - 1"
          class="breadcrumb__link"
          :href="item.href"
        >{{ item.text }}</a>
        <span
          v-else
          class="breadcrumb__current"
          :aria-current="index === items.length - 1 ? 'page' : undefined"
        >{{ item.text }}</span>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
/* ============================================================
   UiBreadcrumb —— 面包屑
   ─────────────────────────────────────────────────────────
   用 <nav> + <ol> 语义结构：
     · 读屏软件会念「导航，面包屑」，用户知道这是一条路径
     · 有序列表表达层级顺序
     · 最后一项是当前页，不可点击，带 aria-current="page"

   ⚠️ 不要给分隔符单独包 <span> 塞进 DOM。
      那样读屏会把「斜杠」念出来。用 CSS 伪元素画。

   ⚠️ 层级超过 4 级时，中间层要折叠成省略号。
      移动端一行放不下，滚动比换行更难用。
   ============================================================ */

export interface BreadcrumbItem {
  /** 显示文字 */
  text: string;
  /** 链接地址；最后一项不需要 */
  href?: string;
}

withDefaults(
  defineProps<{
    items: BreadcrumbItem[];
    /** 导航的可访问名称 */
    label?: string;
  }>(),
  { label: "面包屑" },
);
</script>
