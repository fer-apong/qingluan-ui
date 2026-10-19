<template>
  <span
    ref="referenceEl"
    class="tooltip-ref"
    :aria-describedby="open ? tooltipId : undefined"
    @mouseenter="show"
    @mouseleave="hide"
    @focusin="show"
    @focusout="hide"
  >
    <slot />
  </span>

  <Teleport to="body">
    <div
      v-if="open"
      :id="tooltipId"
      ref="floatingEl"
      class="tooltip"
      role="tooltip"
      :style="floatingStyles"
    >
      <slot name="content">{{ content }}</slot>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from "vue";
import { autoUpdate, flip, offset, shift, useFloating } from "@floating-ui/vue";

/* ============================================================
   UiTooltip —— 文字提示
   ─────────────────────────────────────────────────────────
   纯展示，**不支持交互**（不能放按钮、链接，不能点击）。
   需要交互请用 UiPopover。

   触发方式：hover + focus。**键盘也要能触发** ——
   只用 mouseenter/mouseleave 的话，键盘用户永远看不到提示。

   无障碍：
     · role="tooltip"
     · 触发元素带 aria-describedby 指向提示内容
     · Esc 可关闭（鼠标用户不需要，但键盘用户需要）

   ⚠️ Tooltip 里不要放关键信息。
      触摸设备没有 hover，这些信息永远看不到。
      重要内容应该直接显示在页面上。

   SSR：Teleport 在挂载后解析，浮层 v-if 不服务端渲染。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 提示文字；也可用 #content 插槽 */
    content?: string;
    /** 首选方向，默认 auto（由 flip 决定） */
    placement?: "auto" | "top" | "bottom" | "left" | "right";
    /** 与触发元素的间距 */
    offset?: number;
    /** 显示延迟（毫秒），避免鼠标划过一片时全都在闪 */
    delay?: number;
  }>(),
  { content: "", placement: "auto", offset: 6, delay: 200 },
);

const referenceEl = ref<HTMLElement | null>(null);
const floatingEl = ref<HTMLElement | null>(null);
const tooltipId = useId();
const open = ref(false);

let timer: ReturnType<typeof setTimeout> | null = null;

const placement = computed(() => (props.placement === "auto" ? "top" : props.placement));

const { floatingStyles } = useFloating(referenceEl, floatingEl, {
  placement,
  whileElementsMounted: autoUpdate,
  middleware: [offset(props.offset), flip({ padding: 8 }), shift({ padding: 8 })],
});

function show(): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    open.value = true;
  }, props.delay);
}

function hide(): void {
  if (timer) clearTimeout(timer);
  open.value = false;
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") hide();
}

watch(open, (value) => {
  if (value) document.addEventListener("keydown", onKeydown);
  else document.removeEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
  document.removeEventListener("keydown", onKeydown);
});
</script>
