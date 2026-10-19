<template>
  <Teleport to="body">
    <dialog
      ref="dialogEl"
      class="drawer"
      :class="`drawer--${side}`"
      :aria-labelledby="titleId"
      @cancel.prevent="handleCancel"
      @click="handleBackdropClick"
    >
      <div class="drawer__head">
        <h2 :id="titleId" class="drawer__title">
          <slot name="title">{{ title }}</slot>
        </h2>
        <button
          v-if="closable"
          type="button"
          class="icon-btn icon-btn--sm"
          :aria-label="closeLabel"
          @click="close"
        >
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

      <div class="drawer__body u-overscroll-contain">
        <slot />
      </div>

      <div v-if="$slots.footer" class="drawer__foot">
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
   UiDrawer —— 侧边抽屉
   ─────────────────────────────────────────────────────────
   与 Modal 同源（都用原生 <dialog> + showModal），差异是：
     · 贴边、满高
     · 内容区独立滚动，并阻止滚动穿透
     · 默认从右侧滑出

   为什么不用 position: fixed + 手写遮罩：
   那样要自己处理 z-index、Esc、焦点陷阱、点击遮罩、
   滚动锁 —— 全部是原生 dialog 已经做好的事。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 是否打开（v-model:open） */
    open: boolean;
    /** 标题文字；也可以用 #title 插槽 */
    title?: string;
    /** 滑出方向，默认右侧 */
    side?: "left" | "right";
    closable?: boolean;
    dismissOnBackdrop?: boolean;
    restoreFocus?: boolean;
    closeLabel?: string;
  }>(),
  {
    title: "",
    side: "right",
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
  close();
}

function handleBackdropClick(event: MouseEvent): void {
  if (!props.dismissOnBackdrop) return;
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
