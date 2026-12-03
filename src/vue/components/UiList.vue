<template>
  <ul class="list" :class="{ 'list--divided': divided }">
    <li v-for="(item, index) in items" :key="item.id ?? index" class="list__item">
      <!-- 整行可点的是内层这一行，不是 <li>。
           三种元素各用原生语义，不靠 role 冒充：
             href        → <a>，原生导航（Enter、右键新开都由浏览器给）
             interactive → <button>，原生 Enter / Space
             其余        → <div>，纯展示
           ⚠️ role="button" 不能放在 <li> 上：那会顶掉 listitem 角色，
              <ul> 里就没有列表项了，读屏会把整块读成一个空列表。 -->
      <component
        :is="tagOf(item)"
        class="list__row"
        :class="{ 'list__row--interactive': isClickable(item) }"
        :href="item.href || undefined"
        :type="tagOf(item) === 'button' ? 'button' : undefined"
        @click="onActivate(item, index)"
      >
        <UiIcon v-if="item.icon" class="list__icon" :name="item.icon" :size="20" />

        <span class="list__body">
          <span class="list__title">{{ item.title }}</span>
          <span v-if="item.desc" class="list__desc">{{ item.desc }}</span>
        </span>

        <span v-if="item.meta" class="list__meta">{{ item.meta }}</span>
      </component>
    </li>
  </ul>
</template>

<script setup lang="ts">
import UiIcon from "./UiIcon.vue";

/* ============================================================
   UiList —— 列表
   ---------------------------------------------------------
   一项三部分：图标（可选）、主体（标题 + 说明）、右侧元信息（可选）。

   两种「能点」的来源：
     item.href   这一项是链接，点了就跳 —— 不需要 interactive
     interactive 没有 href 的项变成按钮，点 / 回车 / 空格发 select
   可以混用：有 href 的项是链接，其余项是按钮。

   ⚠️ 键盘一律交给原生元素。
      原实现给 <li> 加 tabindex 并自己接 keydown.enter / keydown.space，
      后果是 <li> 的 listitem 角色被 role="button" 顶掉 ——
      <ul> 里一个列表项都没有，读屏读成空列表；Space 还得手动
      preventDefault 防滚动。换成内部 <a> / <button> 后两个问题都不存在。
   ============================================================ */

export interface ListItem {
  /** 唯一标识，用于 key。省略时按下标 */
  id?: string | number;
  /** 标题 */
  title: string;
  /** 说明文字 */
  desc?: string;
  /** 左侧图标名 */
  icon?: string;
  /** 右侧元信息（时间、数量、状态） */
  meta?: string;
  /** 链接地址。给了就渲染成 <a>，点击走原生导航 */
  href?: string;
}

const props = withDefaults(
  defineProps<{
    items: ListItem[];
    /** 是否显示条目间分隔线 */
    divided?: boolean;
    /** 没有 href 的项是否整项可点（点后发 select） */
    interactive?: boolean;
  }>(),
  { divided: true, interactive: false },
);

const emit = defineEmits<{
  /** 点了某一项。链接项也会发，便于做统计或关闭抽屉 */
  select: [item: ListItem, index: number];
}>();

/** 有 href 是链接；否则看 interactive 决定是按钮还是纯展示 */
function tagOf(item: ListItem): "a" | "button" | "div" {
  if (item.href) return "a";
  return props.interactive ? "button" : "div";
}

/** 只要有「点得动」的理由就给悬停与焦点样式 —— 链接项不需要 interactive */
function isClickable(item: ListItem): boolean {
  return Boolean(item.href) || props.interactive;
}

function onActivate(item: ListItem, index: number): void {
  /* 链接项的跳转由浏览器完成，这里只发事件，不拦默认行为 */
  emit("select", item, index);
}
</script>
