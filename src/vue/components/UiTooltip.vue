<template>
  <span
    ref="referenceEl"
    class="tooltip-ref"
    @mouseenter="showSoon"
    @mouseleave="hideHover"
    @focusin="showNow"
    @focusout="hideFocus"
    @pointerdown="onTriggerPointerdown"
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
      :data-side="side"
      :style="floatingStyles"
    >
      <span ref="arrowEl" class="tooltip__arrow" aria-hidden="true"></span>
      <slot name="content">{{ content }}</slot>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onUpdated, ref, useId, watch } from "vue";
import { autoUpdate, arrow, flip, offset, shift, useFloating } from "@floating-ui/vue";

/* ============================================================
   UiTooltip —— 文字提示
   ─────────────────────────────────────────────────────────
   纯展示，**不支持交互**（不能放按钮、链接，不能点击）。
   需要交互请用 UiPopover。

   触发方式：hover + focus。**键盘也要能触发** ——
   只用 mouseenter/mouseleave 的话，键盘用户永远看不到提示。

   两种触发的节奏不同：hover 等 delay（避免划过一片时全在闪），
   focus 立即出现 —— 键盘用户是按 Tab 到这儿才看到提示，
   再等 200ms 就没有意义了。

   无障碍：
     · role="tooltip"
     · 默认插槽里的第一个可聚焦元素带 aria-describedby 指向提示内容
       （挂在包裹 <span> 上没有用：读屏只念**当前聚焦元素**的描述）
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
    /** hover 显示延迟（毫秒），避免鼠标划过一片时全都在闪。聚焦不受它影响 */
    delay?: number;
  }>(),
  { content: "", placement: "auto", offset: 6, delay: 200 },
);

const referenceEl = ref<HTMLElement | null>(null);
const floatingEl = ref<HTMLElement | null>(null);
const arrowEl = ref<HTMLElement | null>(null);
const tooltipId = useId();

/* 悬停与聚焦各记一份状态，显示条件是「任一成立」。
   只用一个布尔会出问题：鼠标移开时即使焦点还在触发元素上也会关掉，
   反过来聚焦时把鼠标移开又会把提示收走 —— 键盘用户刚 Tab 过来就没了。 */
const hovered = ref(false);
const focused = ref(false);
const touched = ref(false);
const open = computed(() => hovered.value || focused.value || touched.value);

let timer: ReturnType<typeof setTimeout> | null = null;

const placement = computed(() => (props.placement === "auto" ? "top" : props.placement));

const { floatingStyles, placement: side } = useFloating(referenceEl, floatingEl, {
  placement,
  whileElementsMounted: autoUpdate,
  /* getter 形态：arrowEl 在浮层 v-if 渲染后才有值 —— getter 让中间件
     随 ref 重算；arrow 对 null 元素优雅跳过，挂载后自动生效。 */
  middleware: () => [
    offset(props.offset),
    flip({ padding: 8 }),
    shift({ padding: 8 }),
    arrow({ element: arrowEl.value }),
  ],
});

function clearTimer(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

/** hover 用：等 delay 再出现 */
function showSoon(): void {
  clearTimer();
  timer = setTimeout(() => {
    attachDescription();
    hovered.value = true;
  }, props.delay);
}

/** 聚焦用：立即出现，不排队 */
function showNow(): void {
  clearTimer();
  /* 描述同步挂，不等下一轮渲染：读屏在 focus 处理完就去取描述，
     等 Vue 的微任务提交再挂就晚了一步。 */
  attachDescription();
  focused.value = true;
}

/** 触摸用：点按开，再点收。触屏没有 hover —— iOS 上点按按钮
    根本不合成 hover/focus 事件，现有两条路径一条都走不通（欠账 #6）。
    只认 touch/pen 指针，鼠标路径一字不动。不用 preventDefault：
    合成鼠标事件全是幂等 no-op（open 已真则 showNow/hideHover 都不改
    状态），滚动与触发器自身的点击语义零风险。 */
function onTriggerPointerdown(e: PointerEvent): void {
  if (e.pointerType === "mouse") return;
  if (open.value) {
    closeAll();
  } else {
    clearTimer();
    attachDescription();
    touched.value = true;
  }
}

function hideHover(): void {
  clearTimer();
  hovered.value = false;
}

function hideFocus(): void {
  focused.value = false;
}

/** Esc：两种来源一起关。焦点不动，鼠标仍停在上面也不会自己弹回来 */
function closeAll(): void {
  clearTimer();
  hovered.value = false;
  focused.value = false;
  touched.value = false;
}

/* ---------- 把 aria-describedby 挂到真正的触发元素上 ----------
   包裹盒是 <span>，本身不可聚焦。属性写在这里读屏不会念 ——
   它只读当前聚焦元素自己的描述。所以取插槽里的第一个可聚焦后代，
   显示期间把提示 id 并进它的 aria-describedby，关闭时还原。
   不能只挂不管：提示块是 v-if 渲染的，关闭后那个 id 就不存在了，
   留着属性等于指向一个不存在的节点。
   原值可能是调用方自己的描述，必须保留并恢复，不能直接覆盖。 */
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let describedEl: HTMLElement | null = null;
let previousDescribedBy: string | null = null;

function resolveTriggerEl(): HTMLElement | null {
  const root = referenceEl.value;
  if (!root) return null;
  return root.matches(FOCUSABLE_SELECTOR)
    ? root
    : root.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
}

function attachDescription(): void {
  const el = resolveTriggerEl();
  /* 插槽内容换了节点时先还原旧的，再挂新的 */
  if (describedEl && describedEl !== el) detachDescription();
  if (!el || describedEl === el) return;

  describedEl = el;
  previousDescribedBy = el.getAttribute("aria-describedby");
  el.setAttribute(
    "aria-describedby",
    previousDescribedBy ? `${previousDescribedBy} ${tooltipId}` : tooltipId,
  );
}

function detachDescription(): void {
  if (!describedEl) return;
  if (previousDescribedBy) {
    describedEl.setAttribute("aria-describedby", previousDescribedBy);
  } else {
    describedEl.removeAttribute("aria-describedby");
  }
  describedEl = null;
  previousDescribedBy = null;
}

onUpdated(() => {
  /* 插槽内容被换掉时（常见的是 v-if 切换触发元素），旧节点已脱离文档 */
  if (describedEl && !describedEl.isConnected) detachDescription();
});

function onKeydown(event: KeyboardEvent): void {
  if (event.key === "Escape") closeAll();
}

/* 外部点收：面板 pointer-events:none，点它=点穿到底下的元素 ——
   事件目标永远不会落在面板里，所以只查触发器；触发器上的点按
   走 toggle（同一事件先到 span 的 handler，这里 contains 命中跳过）。 */
function onDocPointerdown(e: PointerEvent): void {
  if (e.pointerType === "mouse") return;
  if (!open.value) return;
  if (referenceEl.value?.contains(e.target as Node)) return;
  touched.value = false;
}

watch(open, (value) => {
  /* 打开时描述已在 showSoon / showNow 里同步挂好，这里只管收尾 */
  if (value) {
    document.addEventListener("keydown", onKeydown);
    document.addEventListener("pointerdown", onDocPointerdown);
  } else {
    detachDescription();
    document.removeEventListener("keydown", onKeydown);
    document.removeEventListener("pointerdown", onDocPointerdown);
  }
});

onBeforeUnmount(() => {
  clearTimer();
  detachDescription();
  document.removeEventListener("keydown", onKeydown);
  document.removeEventListener("pointerdown", onDocPointerdown);
});
</script>
