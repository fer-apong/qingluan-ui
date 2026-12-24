<template>
  <Teleport to="body">
    <dialog
      ref="dialogEl"
      class="command-palette"
      :class="{ 'command-palette--closing': closing }"
      :aria-label="t('commandPalette.label')"
      @cancel.prevent="handleCancel"
      @click="handleBackdropClick"
    >
      <input
        ref="inputEl"
        v-model="query"
        type="text"
        class="command-palette__input"
        role="combobox"
        :aria-expanded="open ? 'true' : 'false'"
        aria-autocomplete="list"
        :aria-controls="listId"
        :aria-activedescendant="activeDescendantId"
        :placeholder="placeholder || t('commandPalette.placeholder')"
        @keydown="handleKeydown"
      >

      <div :id="listId" class="command-palette__list u-overscroll-contain" role="listbox">
        <template v-if="flatItems.length > 0">
          <div
            v-for="group in visibleGroups"
            :key="group.id"
            role="group"
            :aria-labelledby="group.label ? `${listId}-group-${group.id}` : undefined"
          >
            <p v-if="group.label" :id="`${listId}-group-${group.id}`" class="command-palette__group-label">
              {{ group.label }}
            </p>
            <div
              v-for="item in group.items"
              :id="optionId(item)"
              :key="item.id"
              role="option"
              class="command-palette__option"
              :class="{
                'command-palette__option--active': optionId(item) === activeDescendantId,
                'command-palette__option--disabled': isDisabled(item),
              }"
              :aria-selected="optionId(item) === activeDescendantId"
              :aria-current="item.current ? 'page' : undefined"
              :aria-disabled="isDisabled(item) ? 'true' : undefined"
              @pointerenter="activateByOptionId(optionId(item))"
              @click="choose(item)"
            >
              <UiIcon v-if="item.icon" :name="item.icon" :size="16" class="command-palette__option-icon" />
              <span class="command-palette__option-label">{{ item.label }}</span>
            </div>
          </div>
        </template>
        <p v-else class="command-palette__empty" role="status">{{ t("commandPalette.empty") }}</p>
      </div>
    </dialog>
  </Teleport>
</template>

<script lang="ts">
/** 面板里的一行。id 必须全表唯一 —— 过滤与键盘导航都靠它定位。 */
export interface CommandPaletteItem {
  id: string;
  /** 展示文字，也是默认匹配源 */
  label: string;
  /** 不可见的额外匹配词（拼音、英文别名） */
  keywords?: string;
  /** Tabler 图标名 */
  icon?: string;
  /** 置灰不可选（无权限等）。键盘导航跳过 */
  disabled?: boolean;
  /** 当前位置标记：置灰 + aria-current="page"，键盘导航跳过 */
  current?: boolean;
}

export interface CommandPaletteGroup {
  id: string;
  /** 组标题；不传则该组平铺（无标题行） */
  label?: string;
  items: CommandPaletteItem[];
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, toRef, useId, watch } from "vue";
import UiIcon from "./UiIcon.vue";
import { useFocusTrap } from "../composables/useFocusTrap";
import { useScrollLock } from "../composables/useScrollLock";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiCommandPalette —— 命令面板
   ─────────────────────────────────────────────────────────
   ⌘K 式入口：一处汇聚页面导航与高频动作。与 UiModal 同骨架
   （原生 <dialog> + top-layer + Esc 走 cancel 事件），差别在：
     · 落位顶部对齐约 20vh（搜索是高频动作，落得高才够快）
     · 无标题行 —— 输入行即头部
     · 键盘导航用 aria-activedescendant（焦点恒在输入框，
       不在选项上移动 —— 输入框随时可以打字）

   组件只管呈现与交互，不管三件事（见 ⑤ 边界）：
     · ⌘K 全局键是应用层接线（键位冲突属于应用，组件不猜）
     · 数据源与 permission 过滤由调用方给（单一真源在路由表）
     · select 之后的动作由调用方做（组件只报告选择）

   SSR：Teleport + dialog 与 UiModal 同口径；组件不 import CSS。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 是否打开（v-model:open）。全局键开关由应用接线 */
    open: boolean;
    /** 分组数据源。过滤在组件内做（不区分大小写子串） */
    groups?: CommandPaletteGroup[];
    /** 占位提示；缺省用语言包默认文案 */
    placeholder?: string;
    /** Esc 是否关闭，默认 true */
    dismissOnEsc?: boolean;
    /** 点面板外是否关闭，默认 true */
    dismissOnBackdrop?: boolean;
    /** 关闭时是否还原焦点，默认 true */
    restoreFocus?: boolean;
  }>(),
  {
    groups: () => [],
    placeholder: "",
    dismissOnEsc: true,
    dismissOnBackdrop: true,
    restoreFocus: true,
  },
);

const emit = defineEmits<{
  "update:open": [value: boolean];
  /** 选中一项。组件不自动做任何事，导航 / 动作由调用方执行 */
  select: [item: CommandPaletteItem];
}>();

const { t } = useUiLocale();

const dialogEl = ref<HTMLDialogElement | null>(null);
const inputEl = ref<HTMLInputElement | null>(null);
const listId = useId();
const openRef = toRef(props, "open");
const closing = ref(false);

const query = ref("");

/* ---------- 过滤 ---------- */

const visibleGroups = computed<CommandPaletteGroup[]>(() => {
  const q = query.value.trim().toLowerCase();
  const out: CommandPaletteGroup[] = [];
  for (const group of props.groups) {
    const items = q
      ? group.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            (item.keywords ?? "").toLowerCase().includes(q),
        )
      : group.items;
    if (items.length > 0) out.push({ ...group, items });
  }
  return out;
});

const flatItems = computed(() => visibleGroups.value.flatMap((group) => group.items));

function isDisabled(item: CommandPaletteItem): boolean {
  return item.disabled === true || item.current === true;
}

/* ---------- 键盘导航（aria-activedescendant 模式） ---------- */

const activeIndex = ref(0);

/** 活动项的选项 id。没有可选项（全被禁用或列表空）时为 undefined */
const activeDescendantId = computed(() => {
  const item = flatItems.value[activeIndex.value];
  return item ? optionId(item) : undefined;
});

function optionId(item: CommandPaletteItem): string {
  return `${listId}-opt-${item.id}`;
}

/** 从 from 开始找第一个可选中的下标，找不到返回 -1 */
function firstSelectable(from: number): number {
  const n = flatItems.value.length;
  for (let i = 0; i < n; i += 1) {
    const index = (from + i) % n;
    if (!isDisabled(flatItems.value[index]!)) return index;
  }
  return -1;
}

/** 活动下标归位：列表变化（输入过滤）后落回第一个可选中项 */
watch(
  flatItems,
  () => {
    activeIndex.value = firstSelectable(0);
  },
  { immediate: true },
);

/** 键盘移动一步，跳过禁用项，循环。移动后把选项滚进可视区 */
function move(step: 1 | -1): void {
  const n = flatItems.value.length;
  if (n === 0) return;
  const from = activeIndex.value < 0 ? (step === 1 ? -1 : 0) : activeIndex.value;
  for (let i = 1; i <= n; i += 1) {
    const index = (((from + step * i) % n) + n) % n;
    if (!isDisabled(flatItems.value[index]!)) {
      activeIndex.value = index;
      void nextTick(() => {
        const el = document.getElementById(optionId(flatItems.value[index]!));
        el?.scrollIntoView?.({ block: "nearest" });
      });
      return;
    }
  }
}

function activateByOptionId(id: string): void {
  const index = flatItems.value.findIndex((item) => optionId(item) === id);
  /* 指针悬停不落在禁用项上激活 —— 键盘与指针看到同一个活动项 */
  if (index >= 0 && !isDisabled(flatItems.value[index]!)) activeIndex.value = index;
}

function choose(item: CommandPaletteItem | undefined): void {
  if (!item || isDisabled(item)) return;
  emit("select", item);
  emit("update:open", false);
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    move(1);
    return;
  }
  if (event.key === "ArrowUp") {
    event.preventDefault();
    move(-1);
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    choose(flatItems.value[activeIndex.value]);
  }
}

/* ---------- 开关 ---------- */

function handleCancel(): void {
  if (!props.dismissOnEsc) return;
  emit("update:open", false);
}

function handleBackdropClick(event: MouseEvent): void {
  if (!props.dismissOnBackdrop) return;
  /* 与 UiModal 同判据：点在 <dialog> 自身（::backdrop 区域）才算点外 */
  if (event.target === dialogEl.value) emit("update:open", false);
}

useScrollLock(openRef);
/* autoFocus: false —— 打开后的移焦在 watch 里自己做（要等输入行渲染） */
useFocusTrap(dialogEl, {
  enabled: computed(() => props.open),
  autoFocus: false,
  restoreFocus: props.restoreFocus,
});

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** 等退场动画跑完（与 UiModal 同实现：target 比对 + 超时兜底） */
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
    const onEnd = (event: AnimationEvent): void => {
      if (event.target === el) finish();
    };
    const timer = window.setTimeout(finish, 400);
    el.addEventListener("animationend", onEnd);
  });
}

/* 关闭后焦点回到打开前的元素 —— 与 UiModal 同一笔账：
   陷阱的 restoreFocus 是兜底，这里显式还原是主路径。 */
let previouslyFocused: HTMLElement | null = null;

watch(
  openRef,
  async (open) => {
    await nextTick();
    const el = dialogEl.value;
    if (!el) return;

    if (open) {
      /* id 冲突会让键盘导航与 aria 指向静默错位 —— 明确报出来 */
      const seen = new Set<string>();
      for (const group of props.groups) {
        for (const item of group.items) {
          if (seen.has(item.id)) {
            console.warn(`[ui-standards] UiCommandPalette 存在重复的 item.id "${item.id}" —— 键盘导航会指错项`);
          }
          seen.add(item.id);
        }
      }
      closing.value = false;
      query.value = "";
      previouslyFocused = document.activeElement as HTMLElement | null;
      if (!el.open) el.showModal();
      await nextTick();
      inputEl.value?.focus();
    } else if (el.open) {
      closing.value = true;
      await waitForExit(el);
      el.close();
      closing.value = false;
      if (props.restoreFocus) previouslyFocused?.focus();
      previouslyFocused = null;
    }
  },
  { immediate: true, flush: "post" },
);

onBeforeUnmount(() => {
  const el = dialogEl.value;
  if (el?.open) el.close();
});
</script>
