<template>
  <div class="cdemo__row cdemo__row--inline">
    <button class="btn btn--outline btn--sm" type="button" @click="toast.success('提交成功')">
      成功
    </button>
    <button class="btn btn--outline btn--sm" type="button" @click="toast.warning('库存不足')">
      警告
    </button>
    <button class="btn btn--outline btn--sm" type="button" @click="toast.error('提交失败')">
      错误
    </button>
    <button class="btn btn--outline btn--sm" type="button" @click="toast.info('已同步 12 条记录')">
      信息
    </button>
    <button class="btn btn--outline btn--sm" type="button" @click="pushWithDescription">
      带说明
    </button>
  </div>

  <p class="mdemo__hint" style="margin-top: var(--space-3)">
    点按钮推入真实提示，出现在窗口右下角，默认 4 秒后自己消失。
  </p>

  <!-- 容器只在应用根布局放一次。演示页里也只放这一个 ——
       多放一个会出现两条容器叠加，这是组件页边界里写明的事。 -->
  <UiToast />
</template>

<script setup lang="ts">
import { onBeforeUnmount } from "vue";
import { UiToast, useToast } from "@/vue";

/* ============================================================
   UiToast 演示岛
   ------------------------------------------------------------
   演示必须由真实组件渲染：静态地画三个 .toast 只能看外观，
   看不到「点一下真的出现在右下角、4 秒后自己消失」这些行为，
   而且手写的结构与组件实际渲染的 DOM 迟早分叉。

   五个按钮对应组件页 ① 的五行 useToast 调用。
   ============================================================ */

const toast = useToast();

function pushWithDescription(): void {
  toast.success("提交成功", {
    description: "我们会在 3 个工作日内与您联系",
  });
}

/* 软导航切页时演示岛会卸载，但队列是模块级单例 ——
   不清空的话，回到本页会看到上一轮残留的提示。 */
onBeforeUnmount(() => toast.clear());
</script>
