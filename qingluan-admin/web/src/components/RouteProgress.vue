<script setup lang="ts">
import { onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";

/* ============================================================
   导航进度条（2026-12-24 形态裁定五，admin 胶水件）
   ------------------------------------------------------------
   视口顶 fixed 通栏 2px、z 高于顶栏；路由导航期 → 爬行
   （indeterminate），afterEach / onError → 冲线淡出。
   色 --color-primary-500 + 尾迹阴影；装饰性信号不进 3:1 断言
   （进度由页面变化自证），浅深两态目验。
   数据加载不接线 —— 页面骨架屏有自己的语义（v3.13.2 起约定），
   路由钩子只盖 chunk 与路由期。
   减动效：1ms 跳变不动画（12-09 规约）；pointer-events:none
   （盲区 #23 纪律 —— 信号层永不参与命中测试）。
   ============================================================ */

const router = useRouter();
const active = ref(false);
const done = ref(false);
let hideTimer: ReturnType<typeof setTimeout> | undefined;

function start(): void {
  if (hideTimer !== undefined) {
    window.clearTimeout(hideTimer);
    hideTimer = undefined;
  }
  done.value = false;
  active.value = true;
}

function complete(): void {
  if (!active.value) return;
  done.value = true;
  /* 冲线后淡出（CSS 300ms），随后整条撤下 —— 不给下一次导航留残影 */
  hideTimer = window.setTimeout(() => {
    active.value = false;
    done.value = false;
    hideTimer = undefined;
  }, 350);
}

const offStart = router.beforeEach(start);
const offDone = router.afterEach(complete);
const offError = router.onError(complete);

onUnmounted(() => {
  offStart();
  offDone();
  offError();
  if (hideTimer !== undefined) window.clearTimeout(hideTimer);
});
</script>

<template>
  <div
    v-if="active"
    class="route-progress"
    :class="{ 'route-progress--done': done }"
    aria-hidden="true"
  ></div>
</template>

<style scoped>
/* 固定顶条：inset 顶 0 通栏；z 90 高于顶栏（顶栏无 z 值、常规流内）
   且不与 toast 打架（toast 走 --z-toast）。 */
.route-progress {
  position: fixed;
  inset-block-start: 0;
  inset-inline: 0;
  height: 2px;
  z-index: 90;
  width: 0;
  background: var(--color-primary-500);
  box-shadow: 0 0 6px color-mix(in srgb, var(--color-primary-500) 60%, transparent);
  pointer-events: none;
  animation: route-progress-crawl 2.2s var(--ease-standard) infinite;
}

@keyframes route-progress-crawl {
  from {
    width: 8%;
  }
  to {
    width: 85%;
  }
}

/* 冲线：满宽 + 淡出（300ms；元素由 JS 在 350ms 时撤下） */
.route-progress--done {
  width: 100%;
  opacity: 0;
  transition: opacity 300ms var(--ease-standard);
  animation: none;
}

/* 减动效：跳变不动画 —— 1ms 走完爬行，观感即「直接出现」 */
@media (prefers-reduced-motion: reduce) {
  .route-progress {
    animation-duration: 1ms;
  }
}
</style>
