<template>
  <!-- 空路径不渲染任何东西：一个没有内容的 <nav> 是给读屏的噪声，
       而且面包屑不承担布局职责，隐藏它不影响排版。 -->
  <nav v-if="items.length > 0" :aria-label="label">
    <ol class="breadcrumb">
      <li v-for="(item, index) in items" :key="index" class="breadcrumb__item">
        <!-- 最后一项永远是当前页：即使传了 href 也不渲染成链接 -->
        <span
          v-if="isLast(index)"
          class="breadcrumb__current"
          aria-current="page"
        >{{ textOf(item) }}</span>
        <a v-else-if="item.href" class="breadcrumb__link" :href="item.href">{{ textOf(item) }}</a>
        <!-- 中间层没有地址：是分组节点，不是当前页。用中性色，
             不复用 .breadcrumb__current —— 那会让它看起来像当前页。 -->
        <span v-else class="breadcrumb__text">{{ textOf(item) }}</span>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
/* ============================================================
   UiBreadcrumb —— 面包屑
   ---------------------------------------------------------
   用 <nav> + <ol> 语义结构：
     · 读屏软件会念「导航，面包屑」，用户知道这是一条路径
     · 有序列表表达层级顺序
     · 最后一项是当前页，不可点击，带 aria-current="page"

   ⚠️ 不要给分隔符单独包 <span> 塞进 DOM。
      那样读屏会把「斜杠」念出来。用 CSS 伪元素画。

   ⚠️ 层级深时会换行（.breadcrumb 是 flex-wrap: wrap），不做折叠。
      折叠要先决定「折哪几层、省略号能不能点」，属于按场景定的东西 ——
      使用方传裁剪过的 items 更直接。
   ============================================================ */

export interface BreadcrumbItem {
  /** 显示文字。与库内其他列表组件的字段名一致 */
  label?: string;
  /**
   * 显示文字（兼容字段）。两者都给时 label 优先。
   * @deprecated 新代码请用 label
   */
  text?: string;
  /** 链接地址；最后一项不需要（给了也不会渲染成链接） */
  href?: string;
}

const props = withDefaults(
  defineProps<{
    items: BreadcrumbItem[];
    /** 导航的可访问名称 */
    label?: string;
  }>(),
  { label: "面包屑" },
);

/* 显示文字有两个历史字段名，取值集中在一处 ——
   模板里出现两遍 ?? 链的话，加第三个名字时一定漏掉一处。 */
function textOf(item: BreadcrumbItem): string {
  return item.label ?? item.text ?? "";
}

function isLast(index: number): boolean {
  return index === props.items.length - 1;
}
</script>
