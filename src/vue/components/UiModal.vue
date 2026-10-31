<template>
  <Teleport to="body">
    <dialog
      ref="dialogEl"
      class="modal"
      :class="[`modal--${size}`, { 'modal--closing': closing }]"
      :aria-labelledby="titleId"
      :aria-describedby="description ? descId : undefined"
      :aria-busy="okLoading || undefined"
      @cancel.prevent="handleCancel"
      @click="handleBackdropClick"
    >
      <div class="modal__head">
        <div class="modal__heading">
          <h2 :id="titleId" class="modal__title">
            <slot name="title">{{ title }}</slot>
          </h2>
          <p v-if="description" :id="descId" class="modal__desc">{{ description }}</p>
        </div>
        <button
          v-if="closable"
          type="button"
          class="icon-btn icon-btn--sm"
          :aria-label="closeLabel"
          :disabled="okLoading"
          @click="requestClose('close-button')"
        >
          <UiIcon name="x" :size="20" />
        </button>
      </div>

      <div class="modal__body u-overscroll-contain">
        <slot v-if="contentAlive" />
      </div>

      <div v-if="hasFooter" class="modal__foot">
        <!-- 默认底部：取消 + 确定。传了 #footer 就整块替换，
             但「提交中不许关闭」仍由组件守着（ok-loading 为真时
             Esc、遮罩、X、取消全部失效）。 -->
        <slot name="footer">
          <button
            v-if="cancelText"
            type="button"
            class="btn btn--outline"
            :disabled="okLoading"
            @click="requestClose('cancel')"
          >{{ cancelText }}</button>
          <button
            v-if="okText"
            type="button"
            class="btn"
            :class="[okType === 'danger' ? 'btn--danger' : 'btn--primary', { 'btn--loading': okLoading }]"
            :aria-busy="okLoading || undefined"
            @click="requestClose('ok')"
          >{{ okText }}</button>
        </slot>
      </div>
    </dialog>
  </Teleport>
</template>

<script lang="ts">
/* ============================================================
   模块级状态：当前打开的层数
   ------------------------------------------------------------
   ⚠️ 必须写在普通 <script> 里，不能放进 <script setup>。
      <script setup> 顶层的运行时语句会被编译进 setup() 函数，
      每个组件实例各拿一份 —— 三层嵌套时各自都是从 0 开始的计数器，
      「最多两层」这条限制永远触发不了（实测：三层同时打开）。

      只有 import 与类型声明会被提升到模块作用域，所以 let 变量
      必须留在这个块里。
   ============================================================ */
let openCount = 0;
export const MAX_MODAL_STACK = 2;

/** 打开一层；返回 false 表示已到上限，调用方不应打开 */
export function acquireModalSlot(): boolean {
  if (openCount >= MAX_MODAL_STACK) return false;
  openCount += 1;
  return true;
}

/** 关闭一层。带上限保护，避免重复释放把计数压成负数 */
export function releaseModalSlot(): void {
  openCount = Math.max(0, openCount - 1);
}

/** 仅供测试与诊断：当前打开的层数 */
export function getOpenModalCount(): number {
  return openCount;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, toRef, useId, useSlots, watch } from "vue";
import UiIcon from "./UiIcon.vue";
import { useFocusTrap } from "../composables/useFocusTrap";
import { useScrollLock } from "../composables/useScrollLock";

/* ============================================================
   UiModal —— 模态对话框
   ─────────────────────────────────────────────────────────
   用原生 <dialog> + showModal()：
     · 自动进入 top-layer，天然高于任何 z-index
     · 自带 ::backdrop
     · Esc 由浏览器触发 cancel 事件

   组件补的东西（原生不够用）：
     1. 焦点陷阱 —— 原生只把焦点移进来，Tab 仍会跑出去
     2. 滚动锁 —— 打开时背景不能跟着滚
     3. 关闭后还原焦点 —— 焦点要回到触发它的按钮
     4. 进出场动画 —— 原生没有退场动画，关闭前等动画跑完再 close()
     5. 提交锁定 —— ok-loading 为真时任何「用户主动关闭」都失效
     6. 嵌套 —— 最多两层，陷阱按栈工作，只有上层拦 Tab

   确定按钮**不自动关闭**。关闭是「提交成功」的结果，不是点击的结果：
   否则 ok-loading 永远没有显示的机会。父组件在成功之后再置 open = false。

   SSR：dialogEl 在 onMounted 之后才可用；useId() 保证 SSR 与水合时
   两个 id 指向同一个元素。
   ============================================================ */

export type ModalSize = "sm" | "md" | "lg" | "full";

/* 嵌套层数必须放在普通 <script> 块里（见文件上方）。
   这里只留一个类型层面的引用，实际读写走栈模块。 */

/** 关闭原因。区分它才能做「只在用户主动取消时提示未保存」这类判断。 */
export type ModalCloseReason =
  | "esc"
  | "backdrop"
  | "close-button"
  | "cancel"
  | "ok"
  | "programmatic";

const props = withDefaults(
  defineProps<{
    /** 是否打开（v-model:open） */
    open: boolean;
    /** 标题文字；也可以用 #title 插槽 */
    title?: string;
    /** 标题下方的一句说明。存在时接进 aria-describedby */
    description?: string;
    /** 宽度档位，默认 md（560px） */
    size?: ModalSize;
    /** 是否显示右上角关闭按钮，默认 true */
    closable?: boolean;
    /** 点击遮罩是否关闭，默认 true */
    dismissOnBackdrop?: boolean;
    /** Esc 是否关闭，默认 true */
    dismissOnEsc?: boolean;
    /** 关闭时是否还原焦点，默认 true */
    restoreFocus?: boolean;
    /** 关闭按钮的可访问名称，默认「关闭」 */
    closeLabel?: string;
    /** 确定按钮文字。为空时不渲染确定按钮 */
    okText?: string;
    /** 取消按钮文字。为空时不渲染取消按钮 */
    cancelText?: string;
    /** 确定按钮的语气：danger 用于删除等不可逆操作 */
    okType?: "primary" | "danger";
    /**
     * 提交中。为真时：确定按钮转圈、取消与关闭按钮禁用、
     * Esc 与点遮罩失效。父组件在请求结束后置回 false。
     */
    okLoading?: boolean;
    /** 关闭后销毁内容（下次打开是全新状态），默认 true */
    destroyOnClose?: boolean;
    /**
     * 关闭前询问。返回 false 或 Promise<false> 时不关闭。
     * 用于「有未保存的修改」这类场景。
     */
    beforeClose?: (reason: ModalCloseReason) => boolean | Promise<boolean>;
    /**
     * 初始焦点。传 CSS 选择器；不传时自动选第一个表单控件，
     * 没有表单控件才退回第一个可聚焦元素。
     */
    initialFocus?: string;
  }>(),
  {
    title: "",
    description: "",
    size: "md",
    closable: true,
    dismissOnBackdrop: true,
    dismissOnEsc: true,
    restoreFocus: true,
    closeLabel: "关闭",
    okText: "",
    cancelText: "取消",
    okType: "primary",
    okLoading: false,
    destroyOnClose: true,
    beforeClose: undefined,
    initialFocus: "",
  },
);

const emit = defineEmits<{
  "update:open": [value: boolean];
  /** 关闭完成。reason 说明这次是谁发起的关闭 */
  close: [reason: ModalCloseReason];
  /** 点击确定。组件不自动关闭，由父组件决定何时关 */
  ok: [];
  /** 用户放弃（取消按钮 / Esc / 遮罩 / 关闭按钮） */
  cancel: [reason: ModalCloseReason];
}>();

/* 嵌套上限：两层。第三层在弹窗里再开弹窗的场景本来就少见，
   再深既表达不清，也会让「关闭后焦点回到哪」变得难以预测。
   计数器在文件顶部的普通 <script> 块里（`acquireModalSlot`）。 */

const dialogEl = ref<HTMLDialogElement | null>(null);
const titleId = useId();
const descId = useId();
const openRef = toRef(props, "open");
const enabled = computed(() => props.open);
const closing = ref(false);

/* destroyOnClose 时内容只在打开期间存在。closing 期间必须留着，
   否则退场动画会拍到一块空壳。 */
const contentAlive = ref(props.open);

/* ⚠️ 必须把 #footer 插槽算进来。
   只认 okText / cancelText 时，用插槽画底部的调用方会得到一个完全
   不渲染的底部 —— 传进去的按钮消失，且没有任何报错。
   插槽在 setup 里拿不到「有没有内容」的布尔值，所以用 useSlots() 判断键。 */
const slots = useSlots();
const hasFooter = computed(
  () => Boolean(slots.footer) || Boolean(props.okText) || Boolean(props.cancelText),
);

let previouslyFocused: HTMLElement | null = null;

/* 这次关闭是谁发起的。空表示父组件自己置的 open = false（programmatic），
   或者根本没经过 requestClose。 */
let pendingReason: ModalCloseReason | null = null;

useScrollLock(openRef);
/* autoFocus: false —— 弹窗要到 showModal 之后、内容渲染之后才知道该落哪。
   移焦由下面的 watch 在 nextTick 之后自己做（见 open 分支）。 */
useFocusTrap(dialogEl, {
  enabled,
  autoFocus: false,
  restoreFocus: props.restoreFocus,
});

function resolveInitialFocus(): HTMLElement | null {
  const root = dialogEl.value;
  if (!root) return null;
  if (props.initialFocus) {
    return root.querySelector<HTMLElement>(props.initialFocus);
  }
  /* 顺序是有讲究的，别简化成「第一个可聚焦元素」：
     ① 正文里的第一个表单控件 —— 表单弹窗打开就能直接输入
     ② 底部的取消按钮 —— 确认类弹窗的落点应该是「最不危险」那一个，
        落在「删除」上等于给误触铺路
     ③ 兜底第一个可聚焦元素（通常是右上角关闭按钮） */
  return (
    root.querySelector<HTMLElement>(
      ".modal__body input:not([disabled]):not([type='hidden']), " +
        ".modal__body select:not([disabled]), " +
        ".modal__body textarea:not([disabled]), " +
        ".modal__body [contenteditable]:not([contenteditable='false'])",
    ) ??
    root.querySelector<HTMLElement>(".modal__foot .btn--outline:not([disabled])") ??
    root.querySelector<HTMLElement>(
      "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
    )
  );
}

/** 打开后把焦点放到该落的地方。内容已渲染，选择器能命中。 */
function focusInitial(): void {
  const root = dialogEl.value;
  if (!root) return;
  const target = resolveInitialFocus();
  if (target) {
    target.focus();
    return;
  }
  if (!root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
  root.focus();
}

/* 提交中只拦「用户主动关闭」。programmatic（父组件自己置 false）
   不拦 —— 一次请求结束后父组件本来就要关，拦它等于关不掉。 */
const BLOCKED_WHEN_LOADING: ModalCloseReason[] = [
  "esc",
  "backdrop",
  "close-button",
  "cancel",
];

async function requestClose(reason: ModalCloseReason): Promise<void> {
  if (props.okLoading && BLOCKED_WHEN_LOADING.includes(reason)) return;

  /* 确定不经过 beforeClose：那个钩子是「你要丢掉修改吗」，
     正在点确定的人不是要丢，而是要交。 */
  if (reason !== "ok" && props.beforeClose) {
    const allowed = await props.beforeClose(reason);
    if (!allowed) return;
  }

  if (reason === "ok") {
    emit("ok");
    return;
  }

  pendingReason = reason;
  emit("cancel", reason);
  emit("update:open", false);
}

function handleCancel(): void {
  /* 拦截原生 Esc 的默认关闭，统一走 requestClose：
     原生会直接关掉 dialog，v-model 还停在 true，状态不同步。 */
  if (!props.dismissOnEsc) return;
  void requestClose("esc");
}

function handleBackdropClick(event: MouseEvent): void {
  if (!props.dismissOnBackdrop) return;
  /* 只有点在 <dialog> 自身（即遮罩区域）才算背景点击；
     点内容时 target 是内部元素，会冒泡到这里但 target 不同。 */
  if (event.target === dialogEl.value) void requestClose("backdrop");
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** 等退场动画跑完。减动效时直接返回，不要白等一帧。 */
function waitForExit(el: HTMLElement): Promise<void> {
  if (prefersReducedMotion()) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      el.removeEventListener("animationend", onEnd);
      window.clearTimeout(timer);
      resolve();
    };
    /* ⚠️ 必须比对 target：动画事件会从子元素冒泡上来，
       弹窗内容里任何一次有限动画（骨架屏除外，它无限循环）
       都会被误当成「自己的退场动画结束」。 */
    const onEnd = (event: AnimationEvent): void => {
      if (event.target === el) finish();
    };
    /* animationend 不是万无一失（元素被隐藏、动画被浏览器跳过），
       用超时兜底，避免 dialog 卡在「关了但没关」的状态。 */
    const timer = window.setTimeout(finish, 400);
    el.addEventListener("animationend", onEnd);
  });
}

watch(
  openRef,
  async (open) => {
    await nextTick();
    const el = dialogEl.value;
    if (!el) return;

    if (open) {
      if (!acquireModalSlot()) {
        console.warn(
          `[ui-standards] UiModal 最多嵌套 ${MAX_MODAL_STACK} 层，第三层不会打开。` +
            "更深的流程请改成抽屉或分步页面。",
        );
        emit("update:open", false);
        return;
      }
      contentAlive.value = true;
      closing.value = false;
      previouslyFocused = document.activeElement as HTMLElement | null;
      if (!el.open) el.showModal();
      /* 等这一轮渲染把 contentAlive 的内容真正插进 DOM，再移焦。
         提前移焦只能查到头部那个关闭按钮 —— 那正是「打开表单弹窗，
         焦点却在 X 上」的成因（实测过）。 */
      await nextTick();
      focusInitial();
    } else if (el.open) {
      closing.value = true;
      await waitForExit(el);
      el.close();
      closing.value = false;
      releaseModalSlot();
      if (props.destroyOnClose) contentAlive.value = false;
      if (props.restoreFocus) previouslyFocused?.focus();
      previouslyFocused = null;
      emit("close", pendingReason ?? "programmatic");
      pendingReason = null;
    }
  },
  { immediate: true, flush: "post" },
);

onBeforeUnmount(() => {
  const el = dialogEl.value;
  if (el?.open) {
    el.close();
    releaseModalSlot();
  }
});
</script>
