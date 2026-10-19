<template>
  <Teleport to="body">
    <dialog
      ref="dialogEl"
      class="modal"
      :aria-labelledby="titleId"
      @cancel.prevent="handleCancel"
      @click="handleBackdropClick"
    >
      <div class="modal__head">
        <h2 :id="titleId" class="modal__title">
          <slot name="title">{{ title }}</slot>
        </h2>
        <button
          v-if="closable"
          type="button"
          class="icon-btn icon-btn--sm"
          :aria-label="closeLabel"
          @click="close"
        >
          <!-- 内联 SVG，不依赖外部 sprite：
               组件要能在任何项目里独立工作，不能假设使用方也部署了
               general/icons.svg。等图标包正式发布后再改为统一引用。 -->
          <svg
            class="icon icon--20"
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div class="modal__body">
        <slot />
      </div>

      <div v-if="$slots.footer" class="modal__foot">
        <slot name="footer" />
      </div>
    </dialog>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, toRef, useId, watch } from "vue";
import { useFocusTrap } from "../composables/useFocusTrap";
import { useScrollLock } from "../composables/useScrollLock";

/* ============================================================
   UiModal —— 模态对话框
   ─────────────────────────────────────────────────────────
   用原生 <dialog> + showModal()：
     · 自动进入 top-layer，天然高于任何 z-index
     · 自带 ::backdrop
     · Esc 由浏览器触发 cancel 事件

   组件额外补三件事（原生不够用）：
     1. 焦点陷阱 —— 原生只把焦点移进来，Tab 仍会跑出去
     2. 滚动锁 —— 打开时背景不能跟着滚
     3. 关闭后还原焦点 —— 焦点要回到触发它的按钮

   SSR：dialogEl 在 onMounted 之后才可用；useId() 保证
   SSR 与水合时 aria-labelledby 指向同一个 id。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 是否打开（v-model:open） */
    open: boolean;
    /** 标题文字；也可以用 #title 插槽 */
    title?: string;
    /** 是否显示右上角关闭按钮，默认 true */
    closable?: boolean;
    /** 点击遮罩是否关闭，默认 true */
    dismissOnBackdrop?: boolean;
    /** 关闭时是否还原焦点，默认 true */
    restoreFocus?: boolean;
    /** 关闭按钮的可访问名称，默认「关闭」 */
    closeLabel?: string;
  }>(),
  {
    title: "",
    closable: true,
    dismissOnBackdrop: true,
    restoreFocus: true,
    closeLabel: "关闭",
  },
);

const emit = defineEmits<{
  "update:open": [value: boolean];
  close: [];
}>();

const dialogEl = ref<HTMLDialogElement | null>(null);
const titleId = useId();
const openRef = toRef(props, "open");
const enabled = computed(() => props.open);

let previouslyFocused: HTMLElement | null = null;

useScrollLock(openRef);
useFocusTrap(dialogEl, { enabled });

function close(): void {
  emit("update:open", false);
  emit("close");
}

function handleCancel(): void {
  // 拦截原生 Esc 的默认关闭，统一走 v-model，避免状态不同步
  close();
}

function handleBackdropClick(event: MouseEvent): void {
  if (!props.dismissOnBackdrop) return;
  // 只有点在 <dialog> 自身（即遮罩区域）才算背景点击；
  // 点内容时 target 是内部元素，会冒泡到这里但 target 不同。
  if (event.target === dialogEl.value) close();
}

watch(
  openRef,
  async (open) => {
    await nextTick();
    const el = dialogEl.value;
    if (!el) return;

    if (open) {
      previouslyFocused = document.activeElement as HTMLElement | null;
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
      if (props.restoreFocus) previouslyFocused?.focus();
    }
  },
  { immediate: true, flush: "post" },
);

onBeforeUnmount(() => {
  const el = dialogEl.value;
  if (el?.open) el.close();
});
</script>
