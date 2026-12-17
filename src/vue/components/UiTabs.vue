<template>
  <div class="tabs" :class="{ 'tabs--pill': variant === 'pill' }">
    <div
      ref="listEl"
      class="tabs__list"
      :class="{
        'tabs__list--pill': variant === 'pill',
        'tabs__list--glide': variant === 'pill' && glideOn,
      }"
      role="tablist"
      :aria-label="label || t('tabs.label')"
    >
      <button
        v-for="(tab, index) in tabs"
        :key="tab.id"
        :id="`${idBase}-tab-${tab.id}`"
        type="button"
        role="tab"
        class="tabs__tab"
        :class="{
          'is-active': tab.id === visualActiveId,
          'tabs__tab--disabled': tab.disabled,
        }"
        :aria-selected="tab.id === activeId"
        :aria-controls="`${idBase}-panel-${tab.id}`"
        :tabindex="tab.id === activeId ? 0 : -1"
        :disabled="tab.disabled || undefined"
        :aria-disabled="tab.disabled || undefined"
        @click="select(tab.id)"
        @keydown="onKeydown($event, index)"
      >
        <UiIcon
          v-if="tab.icon"
          :name="tab.icon"
          :size="16"
          class="tabs__icon"
        />
        <!-- 标签内容：具名插槽 #tab-<id> 优先，否则用 label -->
        <slot v-if="$slots[`tab-${tab.id}`]" :name="`tab-${tab.id}`" />
        <span v-else class="tabs__label">{{ tab.label }}</span>
        <!-- 计数不能只靠视觉：读屏要念「3 项」而不是干巴巴一个数字
             （默认插槽进胶囊配 .u-sr-only，视觉隐藏） -->
        <UiCountBadge v-if="tab.count !== undefined" :value="tab.count" tone="neutral">
          <span class="u-sr-only">项</span>
        </UiCountBadge>
      </button>
    </div>

    <div
      v-for="tab in tabs"
      v-show="tab.id === activeId"
      :id="`${idBase}-panel-${tab.id}`"
      :key="`panel-${tab.id}`"
      role="tabpanel"
      class="tabs__panel"
      :aria-labelledby="`${idBase}-tab-${tab.id}`"
      tabindex="0"
    >
      <!-- 内容优先级：具名插槽 > tab.content > 默认插槽 -->
      <slot v-if="$slots[tab.id]" :name="tab.id" />
      <template v-else-if="tab.content">{{ tab.content }}</template>
      <slot v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { attachGlide, type GlideHandle } from "../composables/useGlide";
import { useUiLocale } from "../i18n";
import UiIcon from "./UiIcon.vue";
import UiCountBadge from "./UiCountBadge.vue";

/* ============================================================
   UiTabs —— 标签页
   ─────────────────────────────────────────────────────────
   无障碍要点（WAI-ARIA Tabs 模式）：
     · role="tablist" / "tab" / "tabpanel"
     · 只有当前 tab 可 Tab 聚焦（roving tabindex）
     · ← → 切换焦点，Home/End 跳首尾
     · 激活即切换面板（不要求先 Enter）
     · 面板带 tabindex="0"，键盘用户能进去读内容

   SSR：useId() 生成稳定前缀，避免水合时 aria-controls 指向错位。

   内容来源三选一，优先级从高到低：
     ① 与 tab.id 同名的具名插槽（复杂结构）
     ② tabs 数组里的 content 字段（纯文字或简单 HTML）
     ③ 默认插槽（所有面板共用同一段内容，演示/占位用）
   ============================================================ */

export interface TabItem {
  /** 唯一标识，同时用作插槽名 */
  id: string;
  /** 显示文字。用 #tab-<id> 插槽时可以省略 */
  label?: string;
  /**
   * 禁用这一项。禁用项不可点、不可键盘到达（Tab 与方向键都跳过），
   * 但仍然渲染出来 —— 读者需要知道「有这一项，只是现在不能用」。
   * ⚠️ 当前项恰好被禁用时自动退到第一个可用项，见 selectable 的注释。
   */
  disabled?: boolean;
  /**
   * 面板内容（可选）。纯文字或简单 HTML 直接写这里，
   * 复杂结构用同名具名插槽 —— 插槽优先级高于本字段。
   */
  content?: string;
  /** 图标名（Tabler）。渲染在文字前 */
  icon?: string;
  /** 计数角标。读屏会念成「N 项」 */
  count?: number;
}

const { t } = useUiLocale();

const props = withDefaults(
  defineProps<{
    tabs: TabItem[];
    /** 受控的当前项 */
    modelValue?: string;
    /** tablist 的可访问名称。不传时取语言包 */
    label?: string;
    /**
     * 外观：underline 下划线式（内容型切换）
     *       pill     药丸式（筛选场景，可带图标与计数）
     */
    variant?: "underline" | "pill";
  }>(),
  { modelValue: undefined, label: "", variant: "underline" },
);

const emit = defineEmits<{
  "update:modelValue": [value: string];
}>();

const idBase = useId();

/* 可用项：禁用项不参与「当前项」的推导，也不参与方向键循环。
   ⚠️ 不用 props.tabs[0] 当初始值 —— 第一项可能是禁用的。 */
const selectable = computed(() => props.tabs.filter((tab) => !tab.disabled));

const internal = ref(selectable.value[0]?.id ?? "");

/**
 * 当前项。
 *
 * ⚠️ 受控值指向禁用项（或指向一个不存在的 id）时**不能直接用** ——
 *    那会让界面停在一个点不动、看不出在哪的标签上，而所有面板都
 *    匹配不上。这里先看受控值是否落在一个可用项上，不是就用内部值。
 *    watcher 会把 internal 同步到第一个可用项并发事件通知父级。
 */
const activeId = computed(() => {
  const wanted = props.modelValue ?? internal.value;
  const target = props.tabs.find((tab) => tab.id === wanted);
  if (target && !target.disabled) return wanted;
  const usable = selectable.value;
  if (usable.length === 0) return wanted;
  return usable.some((tab) => tab.id === internal.value)
    ? internal.value
    : usable[0]!.id;
});

/**
 * 当前项失效时退到第一个可用项。
 *
 * ⚠️ 三种「失效」都要管：
 *   ① 当前项被移除了（列表变了）
 *   ② 当前项被禁用（受控值指向一个刚被禁用的标签）
 *   ③ 一个可用项都没有（全禁用了）—— 此时不退，否则会把 activeId
 *      改成空串，所有面板都隐藏、所有 tab 都退出 Tab 顺序。
 *
 * 第 ② 条是本轮补的：受控值来自接口或权限过滤，首帧出现「当前项
 * 恰好被禁用」是必然的，不退就会停在一个点不动、看不出在哪的标签上。
 */
watch(
  () => props.tabs,
  (list) => {
    const usable = list.filter((tab) => !tab.disabled);
    if (usable.length === 0) return;

    /* 受控值落在可用项上吗？只看 activeId 不够 —— 它现在会自己回退，
       回退之后永远「可用」，watcher 就永远发现不了受控值本身有问题。
       所以要直接判 props.modelValue。 */
    const wanted = props.modelValue;
    const wantedOk =
      wanted === undefined
        ? usable.some((tab) => tab.id === internal.value)
        : usable.some((tab) => tab.id === wanted);
    if (wantedOk) return;

    internal.value = usable[0]!.id;
    /* 受控模式下也要通知出去 —— 否则父级的 modelValue 还停在
       那个禁用项上，下次渲染又被打回来。 */
    if (wanted !== undefined) emit("update:modelValue", usable[0]!.id);
  },
  { immediate: true, deep: true },
);

function select(id: string): void {
  const tab = props.tabs.find((t) => t.id === id);
  if (!tab || tab.disabled) return;
  internal.value = id;
  emit("update:modelValue", id);
}

/* 滑块家族（中）：pill 变体的选中底色挪到滑行的指示器上
   （机制见 useGlide 顶部注释，）。
   underline 变体不参与 —— 下划线是内容型切换的样式语言，不是胶囊。
   --glide 类挂载后才加上：无 JS / SSR 首屏的选中态仍是标签自带的实心底。 */
const listEl = ref<HTMLElement | null>(null);
const glideOn = ref(false);
/* 视觉选中项：语义（aria-selected / 面板切换）点击即更新，
   选中底色等胶囊到位才交接 —— 飞行途中目标标签保持灰度 */
const visualActiveId = ref(activeId.value);
let glide: GlideHandle | null = null;

function glideOptions() {
  return {
    getContainer: () => listEl.value,
    selectors: ['.tabs__tab[aria-selected="true"]'],
    pillClass: "tabs__glide",
    followScroll: true,
    onArrive: () => {
      visualActiveId.value = activeId.value;
    },
  };
}

onMounted(async () => {
  if (props.variant !== "pill") return;
  await nextTick();
  glideOn.value = true;
  await nextTick();
  glide = attachGlide(glideOptions());
});

/* 激活变化 → 滑行（同一列表内，无跨层级的概念）。连点时 useGlide
   从当前插值位置重新起滑 —— 可中断重定向。
   非胶囊变体没有滑块，视觉选中直接跟随语义。 */
watch(activeId, async () => {
  if (props.variant !== "pill") {
    visualActiveId.value = activeId.value;
    return;
  }
  visualActiveId.value = "";
  await nextTick();
  glide?.move(true);
});

/* 结构变化（标签增删）与变体切换：跳切，不与滑行叠加。
   变体离开 pill 时整个指示器退场，回来时重建。 */
watch(
  () => props.tabs,
  async () => {
    await nextTick();
    glide?.move(false);
  },
  { deep: true },
);

watch(
  () => props.variant,
  async (variant) => {
    await nextTick();
    if (variant !== "pill") {
      glideOn.value = false;
      glide?.detach();
      glide = null;
      visualActiveId.value = activeId.value;
      return;
    }
    if (!glide) {
      glideOn.value = true;
      await nextTick();
      glide = attachGlide(glideOptions());
    }
    glide.move(false);
  },
);

onBeforeUnmount(() => {
  glide?.detach();
  glide = null;
});

/**
 * 方向键在**可用项**之间循环。
 *
 * ⚠️ 不能只在 props.tabs 上取模：那样会停到一个禁用的标签上 ——
 *    它的 tabindex 是 -1、点不动，焦点一落过去，读者既切不了面板
 *    也看不出为什么。WAI-ARIA 的 tabs 模式也要求跳过禁用项。
 */
function onKeydown(event: KeyboardEvent, index: number): void {
  const list = props.tabs;
  const usable = selectable.value;
  if (usable.length === 0) return;

  /* 当前焦点在 usable 里的位置。它一定找得到 —— 禁用项拿不到焦点。 */
  const currentId = list[index]?.id;
  const at = usable.findIndex((tab) => tab.id === currentId);
  if (at === -1) return;

  let next = at;
  switch (event.key) {
    case "ArrowRight":
      next = (at + 1) % usable.length;
      break;
    case "ArrowLeft":
      next = (at - 1 + usable.length) % usable.length;
      break;
    case "Home":
      next = 0;
      break;
    case "End":
      next = usable.length - 1;
      break;
    default:
      return;
  }

  event.preventDefault();
  const target = usable[next];
  if (!target) return;
  select(target.id);

  // 焦点跟着走（roving tabindex）
  const el = document.getElementById(`${idBase}-tab-${target.id}`);
  el?.focus();
}
</script>
