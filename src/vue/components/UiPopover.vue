<template>
  <!-- 触发器：所有透传属性（class、aria-* 等）落到这个按钮上。
       ⚠️ 必须显式 v-bind="$attrs" 并关掉自动继承：本组件有 button 与
          Teleport 两个根节点，Vue 的自动透传在 fragment 根上会失效并
          打一条 Extraneous non-props attributes 警告 —— 加上 class 也
          落不到按钮上。显式透传放在前面，构造器自己的 aria-* 覆盖同名属性。 -->
  <button
    ref="triggerEl"
    type="button"
    v-bind="$attrs"
    :aria-expanded="open"
    :aria-haspopup="role === 'menu' ? 'menu' : 'dialog'"
    :aria-controls="panelId"
    @click="toggle"
    @keydown.down.prevent="onArrowDown"
  >
    <slot name="trigger" />
  </button>

  <Teleport to="body">
    <div
      v-if="open"
      :id="panelId"
      ref="floatingEl"
      :class="role === 'menu' ? 'dropdown__panel' : 'popover'"
      :role="role === 'menu' ? 'menu' : role === 'dialog' ? 'dialog' : undefined"
      :style="floatingStyles"
      tabindex="-1"
      @keydown="onPanelKeydown"
      @click="handlePanelClick"
    >
      <slot />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue";
import { autoUpdate, flip, offset, shift, size, useFloating } from "@floating-ui/vue";
import { useDismiss } from "../composables/useDismiss";

defineOptions({ inheritAttrs: false });

/* ============================================================
   UiPopover —— 通用浮层（下拉、气泡、菜单）
   ─────────────────────────────────────────────────────────
   定位交给 @floating-ui/vue。它解决的是我们文档里记录过的坑：
   导航贴视口下缘时向下展开会跑出屏幕。

   中间件：
     offset  间距
     flip    空间不足时翻到另一侧
     shift   横向超出视口时往里推
     size    可用空间不足时压 max-height（而非溢出）

   ⚠️ placement 默认 auto —— 由 flip 决定实际方向。
      写死 'bottom' 只是「首选底部」，flip 仍会在放不下时改向。
      想要完全不翻转就传 flip: false。

   无障碍：
     role="menu" 时，宿主必须用 .dropdown__item 并配合方向键。
     这里只做「↑↓ 在 [role=menuitem] 之间移动 + Home/End」，
      不实现子菜单 —— 子菜单的键盘语义复杂，需要时单独做。

   SSR：Teleport 目标在挂载后才解析；浮层 v-if 控制，
       服务端不会渲染面板内容。
   ============================================================ */

type Placement =
  | "auto"
  | "top"
  | "bottom"
  | "left"
  | "right"
  | "top-start"
  | "top-end"
  | "bottom-start"
  | "bottom-end"
  | "left-start"
  | "left-end"
  | "right-start"
  | "right-end";

const props = withDefaults(
  defineProps<{
    /** 首选方向。默认 auto（交给 flip 与 shift 决定） */
    placement?: Placement;
    /** 与触发器的间距（px） */
    offset?: number;
    /** 是否允许翻转到另一侧，默认 true */
    flip?: boolean;
    /** 是否在横向越界时平移，默认 true */
    shift?: boolean;
    /**
     * 面板最大高度的**上限**（px）。
     * 实际高度由内容决定，只有超出视口可用空间时才被压到可用高。
     * 不传则不设人为上限，完全交给视口。
     */
    maxHeight?: number;
    /** 面板语义：menu 会带 role="menu" 与方向键导航 */
    role?: "menu" | "dialog" | "none";
    /** 受控打开状态（可选）。不传则组件自管 */
    modelValue?: boolean;
  }>(),
  {
    placement: "auto",
    offset: 8,
    flip: true,
    shift: true,
    maxHeight: undefined,
    role: "none",
    modelValue: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

const triggerEl = ref<HTMLElement | null>(null);
const floatingEl = ref<HTMLElement | null>(null);
const panelId = useId();
const internalOpen = ref(false);

const open = computed(() => props.modelValue ?? internalOpen.value);

function setOpen(value: boolean): void {
  internalOpen.value = value;
  emit("update:modelValue", value);
}

function toggle(): void {
  setOpen(!open.value);
}

/** floating-ui 的 placement 不接受 "auto"，映射成 preferred + flip */
const floatingPlacement = computed(() =>
  props.placement === "auto" ? "bottom" : props.placement,
);

const { floatingStyles } = useFloating(triggerEl, floatingEl, {
  placement: floatingPlacement,
  whileElementsMounted: autoUpdate,
  middleware: [
    offset(props.offset),
    props.flip ? flip({ padding: 8 }) : null,
    props.shift ? shift({ padding: 8 }) : null,
    size({
      padding: 8,
      apply({ availableHeight, elements }) {
        /* maxHeight 是「上限」而不是固定高度：
           没传时完全按可用空间；传了取两者较小值。
           高度本身由内容决定 —— 菜单只有 3 项时不该撑到 320px。

           ⚠️ 滚动条要按「内容是否真的超过上限」判断，不能按
              `limit < availableHeight`：没传 maxHeight 时两者恒等，
              那一条件永远为假，于是内容被裁到可用高度却不能滚，
              超出视口的菜单项点不到。十六项主题菜单就是这种情况。
           用 scrollHeight 实测：先写 maxHeight 再读，读到的是内容
           被压前的真实高度。 */
        const limit =
          props.maxHeight === undefined
            ? availableHeight
            : Math.min(availableHeight, props.maxHeight);

        const node = elements.floating;
        node.style.maxHeight = `${limit}px`;
        node.style.overflowY = "visible";
        const overflows = node.scrollHeight > node.clientHeight + 1;
        node.style.overflowY = overflows ? "auto" : "";
      },
    }),
  ].filter((m): m is NonNullable<typeof m> => m !== null),
});

useDismiss({
  reference: triggerEl,
  floating: floatingEl,
  onDismiss: () => setOpen(false),
  escape: true,
  outside: true,
});

/** 打开后把焦点移入面板（菜单必须；普通气泡也顺手）
 *
 * ⚠️ 必须 preventScroll: true。
 *    面板是 tabindex="-1" 且通过 Teleport 挂在 body 上，
 *    位于视口外时 focus() 会让浏览器把它滚进视口 —— 整页跳走。
 *    在侧栏底部点开浮层时表现为「点了菜单，主内容回跳到页顶」。
 *    焦点仍然移入（键盘可用），但不再改变滚动位置。 */
watch(open, async (value) => {
  if (!value) return;
  await nextTick();
  if (props.role === "menu") {
    focusItem(0);
    return;
  }
  /* dialog 语义下把焦点交给面板里的第一个可交互元素（比如多选下拉的搜索框），
     没有就退回到面板本身。焦点停在 tabindex="-1" 的容器上时，用户还得先按
     Tab 才能操作 —— 打开即能输入更符合预期。 */
  const first =
    props.role === "dialog"
      ? floatingEl.value?.querySelector<HTMLElement>(
          '[data-autofocus], input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
        )
      : null;
  (first ?? floatingEl.value)?.focus({ preventScroll: true });
});

function items(): HTMLElement[] {
  const root = floatingEl.value;
  if (!root) return [];
  /* menuitemradio / menuitemcheckbox 同样是菜单里的可选项 ——
     只认 [role=menuitem] 会让单选项菜单无法用方向键移动。 */
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([aria-disabled="true"]), ' +
        '[role="menuitemradio"]:not([aria-disabled="true"]), ' +
        '[role="menuitemcheckbox"]:not([aria-disabled="true"])',
    ),
  );
}

function focusItem(index: number): void {
  const list = items();
  if (list.length === 0) return;
  const clamped = ((index % list.length) + list.length) % list.length;
  list[clamped]?.focus({ preventScroll: true });
}

function onArrowDown(): void {
  setOpen(true);
}

/** 关闭并把焦点还给触发器。
 *
 * ⚠️ 只用于「键盘 / 选择」这类用户主动结束菜单的操作。
 *    点击外部关闭时不能调用 —— 那会把焦点从用户刚点的元素上抢走。
 *    菜单项在面板里，面板 v-if 一移除，焦点就落到 body，读屏与键盘
 *    用户会「迷路」。 */
async function closeAndRestore(): Promise<void> {
  setOpen(false);
  await nextTick();
  triggerEl.value?.focus({ preventScroll: true });
}

function onPanelKeydown(event: KeyboardEvent): void {
  if (props.role !== "menu") return;
  const list = items();
  if (list.length === 0) return;
  const current = list.indexOf(document.activeElement as HTMLElement);

  switch (event.key) {
    case "ArrowDown":
      event.preventDefault();
      focusItem(current + 1);
      break;
    case "ArrowUp":
      event.preventDefault();
      focusItem(current - 1);
      break;
    case "Home":
      event.preventDefault();
      focusItem(0);
      break;
    case "End":
      event.preventDefault();
      focusItem(list.length - 1);
      break;
    case "Escape":
      /* useDismiss 也会关，但它在 document 上，不会还焦点。
         这里先关再还焦点，重复的 setOpen(false) 是幂等的。 */
      event.preventDefault();
      void closeAndRestore();
      break;
    default:
      break;
  }
}

/** 点击菜单项后关闭，并把焦点还给触发器（菜单按钮模式） */
function handlePanelClick(event: MouseEvent): void {
  const target = (event.target as HTMLElement | null)?.closest(
    '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]',
  );
  if (target) void closeAndRestore();
}

defineExpose({ open, close: () => setOpen(false) });
</script>
