<template>
  <Teleport to="body">
    <dialog
      ref="dialogEl"
      class="drawer"
      :class="[`drawer--${side}`, `drawer--${size}`, { 'drawer--closing': closing }]"
      :aria-labelledby="titleId"
      :aria-describedby="description ? descId : undefined"
      :aria-busy="okLoading || undefined"
      @cancel.prevent="handleCancel"
      @click="handleBackdropClick"
    >
      <div class="drawer__head">
        <div class="drawer__heading">
          <h2 :id="titleId" class="drawer__title">
            <slot name="title">{{ title }}</slot>
          </h2>
          <p v-if="description" :id="descId" class="drawer__desc">{{ description }}</p>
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

      <div class="drawer__body u-overscroll-contain">
        <slot v-if="contentAlive" />
      </div>

      <div v-if="hasFooter" class="drawer__foot">
        <!-- 默认底部：取消 + 确定。传了 #footer 就整块替换，
             但「提交中不许关闭」仍由组件守着。 -->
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

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, toRef, useId, useSlots, watch } from "vue";
import UiIcon from "./UiIcon.vue";
import { useFocusTrap } from "../composables/useFocusTrap";
import { useScrollLock } from "../composables/useScrollLock";

/* ============================================================
   UiDrawer —— 侧边抽屉
   ---------------------------------------------------------
   与 Modal 同源（都用原生 <dialog> + showModal），差异是：
     · 贴边、满高
     · 内容区独立滚动，并阻止滚动穿透
     · 默认从右侧滑出

   为什么不用 position: fixed + 手写遮罩：
   那样要自己处理 z-index、Esc、焦点陷阱、点击遮罩、
   滚动锁 —— 全部是原生 dialog 已经做好的事。

   ⚠️ 与 UiModal 的区别是**语义**不是能力：抽屉不阻断主流程
      （可以边看列表边改筛选），模态框要求先处理完这件事。
      但抽屉同样需要提交锁定 —— 应用筛选也要发请求，
      请求在飞时关掉会丢结果。

   ⚠️ 这里刻意**没有**做嵌套上限：抽屉不阻断主流程，
      在抽屉里再开一个详情抽屉是合理用法。Modal 那边限两层，
      是因为模态叠模态时焦点归属无法预测。

   SSR：dialogEl 在 onMounted 之后才可用；useId() 保证 SSR 与水合时
   两个 id 指向同一个元素。
   ============================================================ */

export type DrawerSide = "left" | "right";
export type DrawerSize = "sm" | "md" | "lg" | "xl";

/** 关闭原因。与 UiModal 同名同义，便于两者共用处理逻辑。 */
export type DrawerCloseReason =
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
    /** 滑出方向，默认右侧 */
    side?: DrawerSide;
    /** 宽度档位，默认 md（480px）；xl=600。窄屏（≤640px）四档都改为
        全宽贴底的 bottom sheet，桌面档只约束 ≥641px */
    size?: DrawerSize;
    /** 是否显示关闭按钮 */
    closable?: boolean;
    /** 点遮罩是否关闭 */
    dismissOnBackdrop?: boolean;
    /** Esc 是否关闭 */
    dismissOnEsc?: boolean;
    /** 关闭时是否还原焦点 */
    restoreFocus?: boolean;
    /** 关闭按钮的可访问名称 */
    closeLabel?: string;
    /** 确定按钮文字。为空时不渲染确定按钮 */
    okText?: string;
    /** 取消按钮文字。为空时不渲染取消按钮 */
    cancelText?: string;
    /** 确定按钮语气 */
    okType?: "primary" | "danger";
    /** 提交中：按钮转圈，所有主动关闭失效 */
    okLoading?: boolean;
    /**
     * 关闭后销毁内容。默认 **false** —— 与 UiModal 相反：
     * 抽屉常用来「边看边改」，关掉再开时保留上次的筛选条件是有用的。
     */
    destroyOnClose?: boolean;
    /** 关闭前询问。返回 false 时不关闭 */
    beforeClose?: (reason: DrawerCloseReason) => boolean | Promise<boolean>;
    /** 初始焦点的 CSS 选择器 */
    initialFocus?: string;
  }>(),
  {
    title: "",
    description: "",
    side: "right",
    size: "md",
    closable: true,
    dismissOnBackdrop: true,
    dismissOnEsc: true,
    restoreFocus: true,
    closeLabel: "关闭",
    okText: "",
    cancelText: "",
    okType: "primary",
    okLoading: false,
    destroyOnClose: false,
    beforeClose: undefined,
    initialFocus: "",
  },
);

const emit = defineEmits<{
  "update:open": [value: boolean];
  /** 关闭完成。reason 说明这次是谁发起的关闭 */
  close: [reason: DrawerCloseReason];
  /** 点击确定。组件不自动关闭 */
  ok: [];
  /** 用户放弃（取消 / Esc / 遮罩 / 关闭按钮） */
  cancel: [reason: DrawerCloseReason];
}>();

const dialogEl = ref<HTMLDialogElement | null>(null);
const titleId = useId();
const descId = useId();
const openRef = toRef(props, "open");
const enabled = computed(() => props.open);
const closing = ref(false);

/* destroyOnClose 时内容只在打开期间存在；closing 期间留着，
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
let pendingReason: DrawerCloseReason | null = null;

useScrollLock(openRef);
/* autoFocus: false —— 与 UiModal 同一个原因：要等内容渲染之后再移焦，
   否则只能查到头部那个关闭按钮。 */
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
  return (
    root.querySelector<HTMLElement>(
      ".drawer__body input:not([disabled]):not([type='hidden']), " +
        ".drawer__body select:not([disabled]), " +
        ".drawer__body textarea:not([disabled]), " +
        ".drawer__body [contenteditable]:not([contenteditable='false'])",
    ) ??
    root.querySelector<HTMLElement>(".drawer__foot .btn--outline:not([disabled])") ??
    root.querySelector<HTMLElement>(
      "button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
    )
  );
}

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

/* 提交中只拦「用户主动关闭」。父组件自己置 open = false 不拦。 */
const BLOCKED_WHEN_LOADING: DrawerCloseReason[] = [
  "esc",
  "backdrop",
  "close-button",
  "cancel",
];

async function requestClose(reason: DrawerCloseReason): Promise<void> {
  if (props.okLoading && BLOCKED_WHEN_LOADING.includes(reason)) return;

  /* 确定不经过 beforeClose：那个钩子是「你要丢掉修改吗」 */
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
  if (!props.dismissOnEsc) return;
  void requestClose("esc");
}

function handleBackdropClick(event: MouseEvent): void {
  if (!props.dismissOnBackdrop) return;
  if (event.target === dialogEl.value) void requestClose("backdrop");
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** 等退场动画跑完。减动效时直接返回。 */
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
    /* ⚠️ 必须比对 target：动画事件会从子元素冒泡上来。 */
    const onEnd = (event: AnimationEvent): void => {
      if (event.target === el) finish();
    };
    const timer = window.setTimeout(finish, 500);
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
      contentAlive.value = true;
      closing.value = false;
      previouslyFocused = document.activeElement as HTMLElement | null;
      if (!el.open) el.showModal();
      /* 等渲染把内容插进 DOM 再移焦 */
      await nextTick();
      focusInitial();
    } else if (el.open) {
      closing.value = true;
      await waitForExit(el);
      el.close();
      closing.value = false;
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
  if (el?.open) el.close();
});
</script>
