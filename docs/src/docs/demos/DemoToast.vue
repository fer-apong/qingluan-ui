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

    <template v-else-if="variant === 'clear'">
      <button class="btn btn--outline btn--sm" type="button" @click="pushThree">
        推入三条
      </button>
      <button class="btn btn--outline btn--sm" type="button" @click="toast.clear()">
        全部清空
      </button>
      <button class="btn btn--outline btn--sm" type="button" @click="sticky">
        推入一条常驻
      </button>
    </template>

    <template v-else-if="variant === 'pause'">
      <button class="btn btn--outline btn--sm" type="button" @click="toast.success('把鼠标停在提示上')">
        推入一条
      </button>
      <button class="btn btn--outline btn--sm" type="button" @click="toast.info('按 Tab 聚焦关闭按钮也能暂停')">
        再推一条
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
    <template v-if="variant === 'clear'">
      <code>clear()</code> 一次清空整个队列，并清掉它们的定时器。
      最后一个容器卸载时组件会自动清空队列；想在运行中中途清掉才需要调它。
    </template>
    <template v-else-if="variant === 'pause'">
      鼠标停在提示上、或键盘聚焦到它的关闭按钮上，自动关闭会暂停；
      移开 / 移走后继续走剩下的时间（不是重新计满）。
    </template>
    <template v-if="variant === 'options'">
      三个参数组合：说明文字、常驻不消失、缩短停留时间。
    </template>
    <template v-else>
      点按钮推入真实提示，出现在窗口右下角，默认 4 秒后自己消失。
    </template>
  </p>

  <!-- 容器整页只放一个，放在主演示岛里；clear / pause 两个岛只调
       useToast() —— 队列是模块级单例，提示照样出现在这个容器里。
       多个推送点、一个容器，正是文档里「容器只放一次」的用法。
       （这一页有 4 个演示岛，就算各挂一个容器也不会渲染多份 ——
       组件只让最早挂载的容器渲染，见 useToast 的容器注册 ——
       但提示会落到第一个岛头上，所以仍按推荐用法演示。） -->
  <UiToast v-if="variant === 'gallery'" />
</template>

<script setup lang="ts">
import { UiToast, useToast } from "@/vue";

/* ============================================================
   UiToast 演示岛
   ------------------------------------------------------------
   演示必须由真实组件渲染：静态地画几个 .toast 只能看外观，
   看不到「点一下真的出现在右下角、4 秒后自己消失」这些行为。

   四个变体：
     gallery  ① 外观：四种语气 + 带说明
     options  ③ 推送参数：说明 / 常驻 / 缩短停留
     clear    clear()：推三条整体清掉、推一条常驻再清
     pause    悬停 / 聚焦暂停计时
   ============================================================ */

withDefaults(
  defineProps<{ variant?: "gallery" | "options" | "clear" | "pause" }>(),
  {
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

/** clear() 演示：一次推三条，看它们被整体清掉 */
function pushThree(): void {
  toast.success("第 1 条：已保存");
  toast.info("第 2 条：已同步 12 条记录");
  toast.warning("第 3 条：库存不足");
}

/* 软导航切页时演示岛卸载，容器随之卸载 —— 队列由组件自动清空
   （最后一个容器卸载时清队列与定时器），这里不用手动 clear()。 */
</script>
