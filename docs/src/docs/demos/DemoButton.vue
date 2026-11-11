<template>
  <!-- 六种色调：默认是 secondary，主操作必须显式写 primary -->
  <div v-if="variant === 'tone'" class="bdemo__row bdemo__row--inline">
    <UiButton tone="primary">立即购买</UiButton>
    <UiButton>查看详情</UiButton>
    <UiButton tone="outline">加入对比</UiButton>
    <UiButton tone="text">了解更多</UiButton>
    <UiButton tone="danger">删除</UiButton>
    <UiButton tone="ghost" class="bdemo__on-dark">联系我们</UiButton>
  </div>

  <!-- 三档尺寸：与输入框同源，同档必然等高 -->
  <div v-else-if="variant === 'size'" class="bdemo__row bdemo__row--inline">
    <UiButton tone="primary" size="sm">小 32px</UiButton>
    <UiButton tone="primary">默认 40px</UiButton>
    <UiButton tone="primary" size="lg">大 48px</UiButton>
  </div>

  <!-- 图标：前置 / 后置 / 纯图标 -->
  <div v-else-if="variant === 'icon'" class="bdemo__row bdemo__row--inline">
    <UiButton tone="primary" icon="plus">新建</UiButton>
    <UiButton tone="outline" icon="download">导出</UiButton>
    <UiButton trailing-icon="arrow-right">下一步</UiButton>
    <UiButton icon="search" label="搜索" />
    <UiButton icon="trash" label="删除这条记录" tone="danger" />
  </div>

  <!-- 状态：加载 / 禁用 / 链接 -->
  <div v-else-if="variant === 'state'" class="bdemo__row bdemo__row--inline">
    <UiButton tone="primary" :loading="saving" @click="save">
      {{ saving ? "提交中" : "提交" }}
    </UiButton>
    <UiButton tone="primary" disabled>不可用</UiButton>
    <UiButton href="#">渲染成 &lt;a&gt;</UiButton>
    <UiButton href="#" disabled>链接但禁用</UiButton>
  </div>

  <!-- 布局：占满整行 / 胶囊 -->
  <div v-else-if="variant === 'layout'" class="bdemo__stack">
    <UiButton tone="primary" block>占满整行的主操作</UiButton>
    <div class="bdemo__row bdemo__row--inline">
      <UiButton pill tone="primary">全部</UiButton>
      <UiButton pill>进行中</UiButton>
      <UiButton pill tone="outline" icon="filter">筛选</UiButton>
    </div>
  </div>

  <!-- 事件与插槽：点击真的会累加，#icon 插槽真的换掉图标 -->
  <div v-else class="bdemo__row bdemo__row--inline">
    <UiButton tone="primary" @click="onSave">
      {{ justSaved ? `已保存 · 第 ${count} 次` : "保存" }}
    </UiButton>

    <UiButton tone="outline">
      <template #icon>
        <svg
          class="icon"
          viewBox="0 0 24 24"
          width="16"
          height="16"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M4 20h16" />
        </svg>
      </template>
      自定义图标
    </UiButton>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiButton } from "@/vue";

/* ============================================================
   UiButton 演示岛
   ------------------------------------------------------------
   五个变体，对应组件页五段代码：

     tone   六种色调（默认 secondary）
     size   三档尺寸
     icon   前置 / 后置 / 纯图标
     state  加载 / 禁用 / 链接 / 链接禁用
     layout 整行 / 胶囊

   ⚠️ 演示里不放说明文字：它属于组件页正文。放进来以后
      「演示 + 紧接着的代码块」就对不上 —— 读者看到的是带解释的
      组合，而代码块只给组件本身。

   ⚠️ 加载态是真的会转：点「提交」后 1.6 秒复原。按钮要能演示
      「点了之后发生什么」，否则那一格只是三张静态图。
   ============================================================ */

withDefaults(
  defineProps<{ variant?: "tone" | "size" | "icon" | "state" | "layout" | "event" }>(),
  { variant: "tone" },
);

const saving = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

function save() {
  if (saving.value) return;
  saving.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => (saving.value = false), 1600);
}

/* 事件演示：点击真的会累加，且「已保存」1.2 秒后自己退回。
   演示的重点不是计数，而是「点击回调拿得到、状态能反馈」——
   一格静态截图证明不了这件事。 */
const count = ref(0);
const justSaved = ref(false);
let savedTimer: ReturnType<typeof setTimeout> | undefined;

function onSave() {
  count.value += 1;
  justSaved.value = true;
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => (justSaved.value = false), 1200);
}
</script>

<style scoped>
.bdemo__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}
.bdemo__stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}
/* ghost 是给深色面准备的，摆在浅色演示台上要给它一个深底，
   否则白字白底看不见。 */
.bdemo__on-dark {
  background: var(--surface-dark, #1c1c1c);
}
</style>
