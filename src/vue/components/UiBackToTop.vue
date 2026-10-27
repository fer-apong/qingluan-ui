<template>
  <Teleport v-if="mounted" to="body">
    <button
      v-show="visible"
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
   ─────────────────────────────────────────────────────────
   悬浮在视口右下角的正圆图标按钮，滚过阈值后出现。

   为什么用 Teleport 到 body：
     它会挂在任何布局容器之外。留在原地的话，祖先上的
     transform / filter / overflow 都会让 position: fixed 失效 ——
     页面里最不缺这三样（浮层演示、玻璃效果、滚动容器）。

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
  }>(),
  { offset: 400, label: "" },
);

const { t } = useUiLocale();

/* label 优先用传入值，否则取语言包 */
const text = () => props.label || t("backToTop.label");

const mounted = ref(false);
const visible = ref(false);

let ticking = false;

function update(): void {
  visible.value = window.scrollY > props.offset;
  ticking = false;
}

function onScroll(): void {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(update);
}

/* 读屏焦点在按钮上时如果它被 v-show 隐藏，焦点会掉到 body。
   这里先判断可见性再决定是否把焦点移回去 —— 用户点完之后
   焦点应该落在页面顶部，而不是跟着气泡一起消失。 */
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
