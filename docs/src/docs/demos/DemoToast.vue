<template>
  <div class="cdemo__row cdemo__row--inline">
    <template v-if="variant === 'options'">
      <button class="btn btn--outline btn--sm" type="button" @click="withDescription">
        带说明
      </button>
      <button class="btn btn--outline btn--sm" type="button" @click="sticky">
        常驻不消失
      </button>
      <button class="btn btn--outline btn--sm" type="button" @click="short">
        1.5 秒
      </button>
    </template>

    <template v-else>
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
      <button class="btn btn--outline btn--sm" type="button" @click="withDescription">
        带说明
      </button>
    </template>
  </div>

  <p class="mdemo__hint" style="margin-top: var(--space-3)">
    <template v-if="variant === 'options'">
      三个参数组合：说明文字、常驻不消失、缩短停留时间。
    </template>
    <template v-else>
      点按钮推入真实提示，出现在窗口右下角，默认 4 秒后自己消失。
    </template>
  </p>

  <!-- 容器整页只放一个，放在第一个演示岛里。
       推送参数演示岛共用它 —— 这也正是文档里「容器只放一次」的做法：
       多个推送点、一个容器。 -->
  <UiToast v-if="variant !== 'options'" />
</template>

<script setup lang="ts">
import { onBeforeUnmount } from "vue";
import { UiToast, useToast } from "@/vue";

/* ============================================================
   UiToast 演示岛
   ------------------------------------------------------------
   演示必须由真实组件渲染：静态地画几个 .toast 只能看外观，
   看不到「点一下真的出现在右下角、4 秒后自己消失」这些行为。

   两个变体：
     gallery  ① 外观：四种语气 + 带说明
     options  ③ 推送参数：说明 / 常驻 / 缩短停留
   ============================================================ */

withDefaults(defineProps<{ variant?: "gallery" | "options" }>(), {
  variant: "gallery",
});

const toast = useToast();

/* ---------- 推送参数：说明文字 ---------- */
function withDescription(): void {
  toast.success("提交成功", {
    description: "我们会在 3 个工作日内与您联系",
  });
}

/* ---------- 推送参数：常驻，直到用户手动关闭 ---------- */
function sticky(): void {
  toast.error("同步中断", {
    description: "检查网络后重试",
    duration: 0,
  });
}

/* ---------- 推送参数：缩短停留时间 ---------- */
function short(): void {
  toast.info("已复制到剪贴板", { duration: 1500 });
}

/* 软导航切页时演示岛会卸载，但队列是模块级单例 ——
   不清空的话，回到本页会看到上一轮残留的提示。 */
onBeforeUnmount(() => toast.clear());
</script>
