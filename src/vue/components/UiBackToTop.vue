<template>
  <Teleport v-if="mounted" :to="to">
    <!-- ⚠️ 不要写 v-show / v-if 控制显隐。
         那会加上 display: none，元素直接退出渲染树 —— 下面 CSS 里
         opacity + visibility 的过渡**一次都不会跑**，实测滚动到位后
         opacity 在一帧内从 0 跳到 1，就是 CSS 注释里说要避免的
         「突然蹦出来」。显隐完全交给 .back-to-top--visible：
         visibility: hidden 本身就不会被聚焦，无需再靠 display 兜底。 -->
    <button
      type="button"
      class="back-to-top"
      :class="{ 'back-to-top--visible': visible }"
      :aria-label="text()"
      :title="text()"
      @click="toTop"
    >
      <UiIcon name="arrow-up" :size="20" />
    </button>
  </Teleport>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import UiIcon from "./UiIcon.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiBackToTop —— 回到顶部
   ---------------------------------------------------------
   悬浮在视口右下角的正圆图标按钮，滚过阈值后出现。

   为什么用 Teleport 到 body：
     它会挂在任何布局容器之外。留在原地的话，祖先上的
     transform / filter / overflow 都会让 position: fixed 失效 ——
     页面里最不缺这三样（浮层演示、玻璃效果、滚动容器）。

   to：Teleport 的目标，默认 body。
     正常用法不需要它。它存在的理由是「把按钮限定在某个容器里」——
     演示要用真实组件而不是手画一个 replica，就必须能把它挂进舞台；
     舞台带 transform 时 position: fixed 会相对舞台定位，
     按钮才落在演示框的右下角而不是整个视口。

   SSR：滚动位置只有浏览器才有，所以监听在 onMounted 里装，
       mounted 之前不渲染 —— 服务端不会输出一个位置错误的气泡。

   ⚠️ 滚动监听用 passive + rAF 节流：scroll 事件每帧都可能触发，
      直接在里面读 scrollY 会造成强制同步布局。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 滚动多少像素后出现 */
    offset?: number;
    /** 可访问名称。不传时取语言包 */
    label?: string;
    /** Teleport 目标。默认 body；需要限定在某个容器里时传选择器或元素 */
    to?: string | HTMLElement;
  }>(),
  { offset: 400, label: "", to: "body" },
);

const { t } = useUiLocale();

/* label 优先用传入值，否则取语言包 */
const text = () => props.label || t("backToTop.label");

const mounted = ref(false);
const visible = ref(false);

let ticking = false;

function update(): void {
  /* offset = 0 表示「总是显示」：否则判断式是 scrollY > 0，
     页面停在顶部时反而隐藏 —— 与「设 0 就是没有阈值」的直觉相反。
     演示需要它来展示可见态，使用方也可能用它做一个常驻的回顶入口。 */
  visible.value = props.offset <= 0 || window.scrollY > props.offset;
  ticking = false;
}

function onScroll(): void {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(update);
}

/* 点完回顶：焦点会随按钮一起被隐藏（visibility: hidden），
   浏览器把焦点交回 body。这正是期望行为 —— 用户已经回到页首，
   焦点不该留在一个看不见的气泡上。 */
function toTop(): void {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

onMounted(() => {
  mounted.value = true;
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
});

onUnmounted(() => {
  window.removeEventListener("scroll", onScroll);
});
</script>
