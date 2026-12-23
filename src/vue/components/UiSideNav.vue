<template>
  <!-- 抽屉遮罩：Teleport 到 body。抽屉态的 nav 带 transform（滑入滑出），
       transform 祖先会劫持 fixed 后代的定位 —— 遮罩必须在 nav 之外。
       渲染条件是 isDrawerForm：手动档（drawer）与 responsive 状态机的
       drawer 档都要有遮罩——漏了 responsive 档，空白点击就关不掉。 -->
  <Teleport to="body">
    <div
      v-if="isDrawerForm"
      class="side-nav__mask"
      :class="{ 'side-nav__mask--open': drawerOpen }"
      :aria-label="t('sideNav.closeNav')"
      @click="requestDrawerClose()"
    ></div>
  </Teleport>
  <nav
    ref="rootEl"
    class="side-nav"
    :class="[
      `side-nav--${effectiveMode}`,
      {
        'side-nav--collapsed': effectiveMode === 'hidden',
        'side-nav--drawer': isDrawerForm,
        'side-nav--drawer-open': isDrawerForm && drawerOpen,
        'side-nav--glide': glideOn,
      },
    ]"
    :aria-label="label"
    :inert="effectiveMode === 'hidden'"
  >
    <!-- 品牌区。
         mini 形态可用 #brand-compact 换一份方形素材 —— 整张横排字标缩进
         56px 宽里只剩几像素高，等于看不见（实测 400×56 的图渲染成 47×7）。
         两个素材都缺一个时互相回退，避免出现空品牌位：
           · 只给 #brand            → mini 也用它（行为与没有 compact 之前一致）
           · 只给 #brand-compact    → full 也用它
           · 都没给、只传 brand 字符串 → 用默认色块 + 文字，mini 下文字隐藏 -->
    <div v-if="$slots.brand || $slots['brand-compact'] || brand" class="side-nav__brand">
      <slot v-if="effectiveMode === 'mini' && $slots['brand-compact']" name="brand-compact" />
      <slot v-else-if="$slots.brand" name="brand" />
      <slot v-else-if="$slots['brand-compact']" name="brand-compact" />
      <template v-else>
        <span class="side-nav__brand-mark" aria-hidden="true"></span>
        <span class="side-nav__brand-text">{{ brand }}</span>
      </template>
    </div>

    <!-- 分组 -->
    <div class="side-nav__scroll">
      <template v-for="group in groups" :key="group.id">
      <div class="side-nav__group">
        <!-- ⚠️ 判档用 effectiveMode 而不是 mode：responsive 态下 mode
             归组件管（props.mode 停在默认值），分组标题 / 节点形态若读
             mode，图标栏档会出现「栏已收窄、内容还是展开态」的两份真相。 -->
        <span v-if="group.title && effectiveMode === 'full'" class="side-nav__group-title">
          {{ group.title }}
        </span>

        <ul class="side-nav__list">
          <li v-for="item in group.items" :key="item.id">
      <SideNavNode
        :item="item"
        :depth="0"
        :active-id="activeId"
        :visual-active-id="visualActiveId"
        :mode="effectiveMode"
        :default-icon="defaultIcon"
        :open-ids="openIds"
        :expanded-ids="expandedIds"
        @navigate="onNavigate"
        @toggle="onNodeToggle"
      />
          </li>
        </ul>
      </div>
      </template>
    </div>

    <!-- 底部：模式切换（可选）。
         抽屉形态不渲染：抽屉里没有 full / mini 之分，一个点不动的
         按钮比没有按钮更糟。 -->
    <div v-if="showModeToggle && !isDrawerForm" class="side-nav__foot">
      <button
        type="button"
        class="side-nav__mode-btn"
        :aria-label="modeButtonLabel"
        :title="modeButtonLabel"
        @click="toggleMode"
      >
        <!-- 图标 16 对齐轨道图标（shadcn size-4）：20→16 补漏，
             上轮 20→16 清扫只改了菜单项没扫到本钮（2026-12-23 走查） -->
        <UiIcon :name="effectiveMode === 'mini' ? 'layout-sidebar-left-expand' : 'layout-sidebar-left-collapse'" :size="16" />
        <span v-if="effectiveMode === 'full'" class="side-nav__mode-text">{{ modeLabel }}</span>
      </button>
    </div>

    <!-- 底部落款插槽（裁定四）：滚动区外、固定不滚的坑位。壳层负责
         定位与随形态联动的内边距（--side-nav-pad 在 mini 自动收窄）；
         内容样式归使用方——mini 态的文本收敛由其按根上的
         side-nav--mini 判档。抽屉态照常渲染：抽屉是临时形态，落款
         跟着走。不设显示开关——不想要就不传插槽。 -->
    <div v-if="$slots.foot" class="side-nav__foot-brand">
      <slot name="foot" />
    </div>

    <!-- 隐藏态下的唤出把手由使用方提供：
         组件只在 hidden 时把自身宽度收成 0，并保留一个可聚焦的占位。 -->
  </nav>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { attachGlide, type GlideHandle } from "../composables/useGlide";
import UiIcon from "./UiIcon.vue";
import SideNavNode from "./SideNavNode.vue";
import { useUiLocale } from "../i18n";

/* ============================================================
   UiSideNav —— 后台式侧边导航
   ------------------------------------------------------------
   只负责「显示 + 交互」。三条刻意的解耦：

   ① 不认识路由：当前项由 activeId 传入，点击只发 navigate 事件。
      跳转是 router.push 还是 location.href，由使用方决定。
   ② 不认识权限：组件不做任何过滤。使用方按自己的权限规则裁剪好
      groups 再传进来 —— 把权限塞进组件，换一套模型就得改组件。
   ③ 不加载数据：groups 就是最终要显示的树，没有异步、没有缓存。

   三种形态（mode）：
     full   图标 + 文字 + 角标，分组标题可见，子级缩进内联展开
     mini   只留图标，宽度约 56px；子级在点击弹出的浮层里
     hidden 宽度收成 0，不占位；唤出按钮由使用方负责

   ⚠️ mini 的浮层由**点击**打开（不是 hover）。触摸设备照样能用，
      但浮层比内联列表多一步，窄屏或触摸设备仍建议切回 full。
      组件不做「什么算触摸设备」的判断 —— 那是产品决策。

   ⚠️ 底部的形态切换按钮只在 full ↔ mini 之间往返。hidden 不能由它
      进入：按钮在侧栏内部，宽度归零后用户点不到，也没有任何入口
      把它叫回来。hidden 的唤出入口必须在侧栏之外（工具条、悬浮把手），
      由使用方提供。
   ============================================================ */

export interface SideNavItem {
  /** 唯一标识。navigate 事件会把它原样抛回 */
  id: string;
  /** 显示文字 */
  label: string;
  /** Tabler 图标名 */
  icon?: string;
  /** 可选链接。有 href 时渲染成 <a>，同时仍发 navigate */
  href?: string;
  /** 角标（数量、状态） */
  badge?: string | number;
  /** 禁用：不可点击、不可聚焦（Tab 会跳过），读屏仍会读到 */
  disabled?: boolean;
  /**
   * 子级。层数不限，但两种形态的表达能力不同：
   *   full  内联展开，层数由缩进表达 —— 建议不超过三层，再深就该重排导航
   *   mini  浮层里逐层向下展开，缩进固定 12px
   */
  children?: SideNavItem[];
}

export interface SideNavGroup {
  id: string;
  /** 分组标题。mini 模式下隐藏 */
  title?: string;
  items: SideNavItem[];
}

export type SideNavMode = "full" | "mini" | "hidden" | "drawer";

const props = withDefaults(
  defineProps<{
    /** 导航树。已按权限裁剪好的最终结果 */
    groups: SideNavGroup[];
    /** 当前项 id */
    activeId?: string;
    /** 形态 */
    mode?: SideNavMode;
    /** 品牌名。也可用 #brand 插槽 */
    brand?: string;
    /** 导航的可访问名称 */
    label?: string;
    /** 是否显示底部的形态切换按钮。只在 full 与 mini 之间切换 */
    showModeToggle?: boolean;
    /**
     * 一级项的兜底图标。某项没配 icon 时用它。
     * mini 形态只剩图标，没有兜底就整栏空白 —— 也顺便提示使用者该配图标。
     */
    defaultIcon?: string;
    /** 抽屉形态：组件脱离文档流挂成 fixed 覆盖层（off-canvas 隐藏），
     *  由使用方的视口断点驱动（窄屏置 true）。抽屉态恒以 full 形态渲染，
     *  建议同时把 mode 置 full。 */
    drawer?: boolean;
    /** 抽屉是否滑入（v-model:drawerOpen）。仅 drawer 态有意义；
     *  遮罩点击 / Esc / 抽屉里点导航项都会把它置回 false。 */
    drawerOpen?: boolean;
    /** 响应式状态机：组件按内建断点自动切换三态（≥1024 full、
     *  640–1023 mini、<640 drawer）。置 true 后 mode 由组件管理并经
     *  update:mode 通知，不要再传 mode——两份真相会让形态按钮失灵。 */
    responsive?: boolean;
    /** 折叠档记忆（2026-12-22 裁定八，opt-in）：传入 localStorage 键后，
     *  宽档（≥1024）内用户切出的 full / mini 会写进该键，挂载与断点
     *  回到宽档时恢复——刷新与跨档往返都不丢。窄档两态由断点接管，
     *  记忆不参与也不写入。只在 responsive 态有意义（受控消费方自持
     *  状态，可自接存储）。不传则不读写存储，行为与从前一致；键由
     *  使用方给，同源多壳各用各键不串。 */
    storageKey?: string;
  }>(),
  {
    activeId: "",
    mode: "full",
    brand: "",
    label: "主导航",
    showModeToggle: false,
    defaultIcon: "circle",
    drawer: false,
    drawerOpen: false,
    responsive: false,
  },
);

const emit = defineEmits<{
  /** 用户点了一项。href 也在 payload 里，跳不跳由使用方定 */
  navigate: [item: SideNavItem];
  /** 形态变化（仅在 showModeToggle 时发出，只在 full ↔ mini 之间） */
  "update:mode": [mode: SideNavMode];
  /** 抽屉滑入状态变化：遮罩点击 / Esc / 抽屉里点导航项时组件会请求关闭 */
  "update:drawerOpen": [value: boolean];
}>();

const { t } = useUiLocale();


/* 已展开的父级 id 集合。
   v2.1 起支持多层：文档站的组件导航是「页面 → 分类 → 组件」三层。
   用集合而不是单个 id —— 展开一个分类不该收掉另一个。 */
/* 初始展开项。
   ⚠️ 默认展开一级分组（side-nav 的「组件」这一项），但不展开它的二级分类。
   原因：组件页有五十多个、分 8 个二级分类，若全部默认收起，读者想找一个
   组件要先猜它在哪一类、再点开 —— 而「找不到灯箱」正是这么发生的。
   展开一级之后至少能看到「浮层与反馈 / 结构 / 主题」这些分类名，
   读者知道该往哪点。

   二级分类仍保持收起：53 个子项一次铺开会把侧栏撑成一屏目录，
   反而更难扫。 */
const expandedIds = ref<string[]>(props.groups.map((g) => g.id));

/** mini 模式浮层里打开的子级父项 —— 由 SideNavNode 控制 */
const openIds = ref<string[]>([]);

/* ⚠️ 按钮文案读 effectiveMode：responsive 态下档位归组件管，
   读 props.mode 会停在默认值，图标栏档下按钮文字是错的。 */
const modeLabel = computed(() =>
  effectiveMode.value === "mini" ? t("sideNav.expand") : t("sideNav.collapse"),
);

const modeButtonLabel = computed(() =>
  effectiveMode.value === "mini" ? t("sideNav.expand") : t("sideNav.collapse"),
);

/* 只在 full ↔ mini 之间切换。
   hidden 不给按钮走到：按钮自己在侧栏里，一旦收起就跟着看不见，
   用户没有任何入口把它叫回来。hidden 的唤出入口必须由使用方放在
   侧栏之外（工具条、悬浮把手），所以这里不越界代办。
   同时按钮的文字与动作才对得上 —— 它在 mini 下写着「展开导航」，
   就应该展开回 full，而不是继续收成 hidden。

   responsive 态下档位归组件管，只发事件等于没发（按钮失灵）——
   这里把宽档内的 full ↔ mini 直接写回状态机：断点决定「哪一档」，
   宽档内展开还是收窄是用户偏好，两者叠加；断点跨越时 apply() 会
   重写回断点档，偏好随之让位（这是刻意的设计：跟手不如跟窗）。
   传了 storageKey 的消费者例外：宽档回跳时记忆恢复用户选择——
   断点仍决定档位，偏好只在档位内生效（见 apply 的宽档读记忆）。
   抽屉态没有 full / mini 之分，整段不响应。 */
function toggleMode(): void {
  if (isDrawerForm.value) return;
  const next = effectiveMode.value === "full" ? "mini" : "full";
  if (props.responsive) responsiveMode.value = next;
  /* 折叠档记忆：写只发生在用户 toggle 这一条路径上——断点 apply()
     是机器决策不是用户选择，不写（否则 resize 跨档会把机器档盖成
     「用户偏好」）。 */
  if (props.storageKey) writeModeMemory(next);
  emit("update:mode", next);
}

/* ============================================================
   抽屉：焦点与关闭
   ------------------------------------------------------------
   抽屉是带遮罩的模态表面：滑入时焦点进导航（第一个可聚焦项）、
   Tab 在导航内圈闭；关闭（遮罩 / Esc / 点导航项）时焦点回到
   打开抽屉的那个元素（一般是侧栏外的把手）。开合状态归使用方
   （v-model:drawerOpen），组件只负责「请求关闭」。
   ============================================================ */
let previouslyFocused: HTMLElement | null = null;

function requestDrawerClose(): void {
  emit("update:drawerOpen", false);
}

function focusFirstItem(): void {
  const root = rootEl.value;
  if (!root) return;
  const target =
    root.querySelector<HTMLElement>(".side-nav__list a[href], .side-nav__list button:not([disabled])") ??
    root.querySelector<HTMLElement>(".side-nav__mode-btn");
  if (target) {
    target.focus();
    return;
  }
  if (!root.hasAttribute("tabindex")) root.setAttribute("tabindex", "-1");
  root.focus();
}

function onDrawerKeydown(e: KeyboardEvent): void {
  if (e.key === "Escape") {
    requestDrawerClose();
    return;
  }
  /* Tab 圈闭：遮罩后面的内容不该被 Tab 摸到 */
  if (e.key !== "Tab") return;
  const root = rootEl.value;
  if (!root) return;
  const focusables = [...root.querySelectorAll<HTMLElement>(
    "a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])",
  )];
  if (focusables.length === 0) return;
  const first = focusables[0]!;
  const last = focusables[focusables.length - 1]!;
  const active = document.activeElement as HTMLElement | null;
  if (e.shiftKey && (active === first || !root.contains(active))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (active === last || !root.contains(active))) {
    e.preventDefault();
    first.focus();
  }
}

/* 抽屉里点导航项：导航照发，抽屉顺手收掉——内容已切换，遮罩该撤了 */
function onNavigate(item: SideNavItem): void {
  emit("navigate", item);
  if (isDrawerForm.value && props.drawerOpen) emit("update:drawerOpen", false);
}

/* ============================================================
   responsive 状态机：内建断点驱动三态
   ------------------------------------------------------------
   ≥1024 full、640–1023 mini、<640 drawer。置 responsive 后 mode
   由组件管理（经 update:mode 通知），断点切换跨档时顺手收抽屉。
   断点是常量不是属性——默认值组件可推导（侧栏宽 + 正文最低可读），
   覆盖留给第二个真需要不同值的消费者（抄两遍判据）。
   ============================================================ */
const responsiveMode = ref<SideNavMode>("full");

/* 视觉当前项：语义（activeId / aria-current）点击即更新，
   视觉选中样式等胶囊滑到位（onArrive）才交接 —— 避免「目标项先变色、
   滑块再压过去」的重影。飞行途中两者皆空 = 全灰，只有胶囊是主题色。 */
const visualActiveId = ref(props.activeId);

const effectiveMode = computed<SideNavMode>(() =>
  props.responsive ? responsiveMode.value : props.mode,
);

/* 抽屉形态的两个入口：手动档（drawer 属性）或 responsive 状态机 */
const isDrawerForm = computed(
  () => props.drawer || effectiveMode.value === "drawer",
);

let unbindResponsive: (() => void) | undefined;

/* 折叠档记忆的读 / 写。与 useTheme 同口径：SSR 不碰 window、
   隐私模式 localStorage 抛错吞掉、读到的值不在合法集内视为没记。
   只承载宽档的 full / mini——窄档两态是断点的，不在合法集里。 */
function readModeMemory(): "full" | "mini" | null {
  if (!props.storageKey || typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(props.storageKey);
    return raw === "full" || raw === "mini" ? raw : null;
  } catch {
    return null;
  }
}

function writeModeMemory(next: "full" | "mini"): void {
  if (!props.storageKey || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(props.storageKey, next);
  } catch {
    /* 隐私模式写入可能抛错，忽略 */
  }
}

onMounted(() => {
  if (!props.responsive || typeof window === "undefined") return;
  const lg = window.matchMedia("(min-width: 1024px)");
  const sm = window.matchMedia("(min-width: 640px)");
  const apply = (): void => {
    /* 宽档先读记忆：用户上次切出的 full / mini 恢复回来（刷新与
       跨档往返都不丢）；没传键或没记过才落回 full。窄档两态仍由
       断点接管，记忆不参与。 */
    const next: SideNavMode = lg.matches
      ? (readModeMemory() ?? "full")
      : sm.matches
        ? "mini"
        : "drawer";
    responsiveMode.value = next;
    /* 跨出抽屉档时顺手收抽屉（仅当前开着才发，不给初值误发 false） */
    if (next !== "drawer" && props.drawerOpen) emit("update:drawerOpen", false);
    /* 初值也发：使用方不需要猜组件当前处于哪一档 */
    emit("update:mode", next);
  };
  apply();
  lg.addEventListener("change", apply);
  sm.addEventListener("change", apply);
  unbindResponsive = () => {
    lg.removeEventListener("change", apply);
    sm.removeEventListener("change", apply);
  };
});
onBeforeUnmount(() => {
  unbindResponsive?.();
});

watch(
  () => isDrawerForm.value && props.drawerOpen,
  (open) => {
    if (typeof window === "undefined") return;
    if (open) {
      window.addEventListener("keydown", onDrawerKeydown);
      previouslyFocused = document.activeElement as HTMLElement | null;
      void nextTick().then(() => focusFirstItem());
    } else {
      window.removeEventListener("keydown", onDrawerKeydown);
      previouslyFocused?.focus();
      previouslyFocused = null;
    }
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  if (typeof window !== "undefined") window.removeEventListener("keydown", onDrawerKeydown);
});


function toggleGroup(id: string): void {
  const index = expandedIds.value.indexOf(id);
  if (index === -1) expandedIds.value = [...expandedIds.value, id];
  else expandedIds.value = expandedIds.value.filter((x) => x !== id);
}

/* mini 浮层内的展开状态。与 expandedIds 分开：
   浮层关掉后侧栏本身没有展开列表，混用会让「收起侧栏再展开」时
   出现意外的内联展开。 */
function toggleFlyout(id: string): void {
  const index = openIds.value.indexOf(id);
  if (index === -1) openIds.value = [...openIds.value, id];
  else openIds.value = openIds.value.filter((x) => x !== id);
}

/** SideNavNode 的 toggle 事件：full 下是内联展开，mini 下是浮层内展开。
    ⚠️ 判档用 effectiveMode —— responsive 的图标栏档里 props.mode
    停在默认值，读它会把「该弹浮层」判成「内联展开」，子级撑破窄栏。 */
function onNodeToggle(id: string): void {
  if (effectiveMode.value === "mini") toggleFlyout(id);
  else toggleGroup(id);
}

/* 当前项在某个分类下时，自动展开那一层 —— 否则用户进来只看到收起的大类。
   mini 的 openIds 也一起填：打开浮层时直接停在当前页所在的那一层，
   不必自己再点开分类找。 */
watch(
  () => [props.activeId, props.groups] as const,
  () => {
    const path = new Set<string>();
    const walk = (items: SideNavItem[], ancestors: string[]): boolean => {
      for (const item of items) {
        if (item.id === props.activeId) {
          ancestors.forEach((id) => path.add(id));
          return true;
        }
        if (item.children && walk(item.children, [...ancestors, item.id])) return true;
      }
      return false;
    };
    for (const group of props.groups) walk(group.items, []);

    /* ⚠️ 一级分组也默认展开 —— 而且必须在**这个** watch 里补，
       不能只在 `expandedIds` 的初始值里给。
       原因：挂载时 groups 还是空数组（侧栏分组由外层 computed 异步算出），
       初始值取到的是 `[]`；只写初始值的话，实际一个都展不开，
       而代码读起来却像「已默认展开」。
       实测：改初始值之后「浮层与反馈」仍是 open: false。 */
    const topLevel = props.groups.map((g) => g.id);
    expandedIds.value = [...new Set([...expandedIds.value, ...topLevel])];

    if (path.size > 0) {
      expandedIds.value = [...new Set([...expandedIds.value, ...path])];
      openIds.value = [...new Set([...openIds.value, ...path])];
    }
    /* 数据通常是异步来的：挂载时 groups 还是空数组，activeId 先到、
       groups 后到，之后 activeId 不再变化 —— 只监听 activeId 的话，
       滚动永远不会发生。 */
    void syncActiveIntoView();
  },
  { immediate: true, deep: true },
);

/* ============================================================
   把当前项滚进视野
   ------------------------------------------------------------
   侧栏项多了以后（文档站有五十多项），打开页面得先看到自己在哪。

   ⚠️ 不能用 scrollIntoView：它会连**页面**一起滚。侧栏通常装在
      固定高度的外框里，当前项离得远时整页会被拽下去一屏，
      表现为「刚打开页面就跳到了别处」。只动 .side-nav__scroll
      自己的 scrollTop，按「够到就行」的最小距离调整。
   ============================================================ */
const rootEl = ref<HTMLElement | null>(null);

function scrollActiveIntoView(): void {
  const root = rootEl.value;
  const scroller = root?.querySelector<HTMLElement>(".side-nav__scroll");
  const active = root?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!scroller || !active) return;

  const view = scroller.getBoundingClientRect();
  const item = active.getBoundingClientRect();
  if (item.height === 0) return;
  if (item.top < view.top) {
    scroller.scrollTop -= view.top - item.top;
  } else if (item.bottom > view.bottom) {
    scroller.scrollTop += item.bottom - view.bottom;
  }
}

/* 挂载后再对一次：immediate 的那次在 setup 里就跑了，那时 rootEl 还没挂上。
   暴露出去是为了「内容高度稍后才变」（图片加载、异步渲染完毕）这类
   组件无法预知的情况 —— 那时由使用方自己补一次。 */
async function syncActiveIntoView(): Promise<void> {
  await nextTick();
  scrollActiveIntoView();
}

onMounted(() => {
  void syncActiveIntoView();
});

/* ============================================================
   滑块家族（大）：当前项的实心块挪到滑行的指示器上，挂在
   .side-nav__scroll 里随内容滚动。行为规约：
     · 同级滑、跨层切 —— mayAnimate 比较两者是否同一层列表
     · 抽屉态不滑 —— 抽屉出入场是该状态的唯一动效主语
     · 展开 / 收起 / 形态切换 / 抽屉开合之后一律跳切（结构运动优先，
       规约第 1 条）；mini 的浮层有自己的高亮，指示器不出栏
     · 目标选择器分级：真当前项（叶子，aria-current="page"）优先；
       mini 下叶子在浮层里、栏内不可见，指示器落在带 --active 的
       浮层触发器上（当前分支的宏观标记）
   ============================================================ */
const glideOn = ref(false);
let glide: GlideHandle | null = null;

onMounted(async () => {
  await nextTick();
  glideOn.value = true;
  await nextTick();
  const scroller = rootEl.value?.querySelector<HTMLElement>(".side-nav__scroll");
  if (!scroller) return;
  glide = attachGlide({
    getContainer: () =>
      rootEl.value?.querySelector<HTMLElement>(".side-nav__scroll") ?? null,
    selectors: ['[aria-current="page"]', ".side-nav__flyout.side-nav__item--active"],
    pillClass: "side-nav__glide",
    mayAnimate: (from, to) => from.closest("ul") === to.closest("ul"),
    followScroll: true,
    onArrive: () => {
      visualActiveId.value = props.activeId;
    },
  });
});

watch(
  () => props.activeId,
  async () => {
    /* 语义先走，视觉清空等胶囊到位（飞行途中目标项保持灰度） */
    visualActiveId.value = "";
    await nextTick();
    glide?.move(!isDrawerForm.value);
  },
);

/* 结构变化 → 跳切（规约第 1 条）。⚠️ 两个刻意的防误触：
   ① 不监听 props.groups：使用方（文档站）的 groups 是 computed，
      每次软导航都会因链接前缀变化重建对象——监听它会让「激活滑行」
      在每次导航后被结构跳切掐死（实测：胶囊永远瞬移）。
   ② 监听序列化内容而不是数组本身：路径自动展开的 watch 每次导航都会
      重换 expandedIds 数组（内容不变、身份变了），按身份监听同样会
      每次误触。数据几何的真实变化由 useGlide 的 ResizeObserver 兜底。 */
watch(
  () =>
    JSON.stringify([expandedIds.value, openIds.value]) +
    "|" + effectiveMode.value + "|" + String(props.drawerOpen),
  async () => {
    await nextTick();
    glide?.move(false);
  },
);

onBeforeUnmount(() => {
  glide?.detach();
  glide = null;
});

/* 外部开关（顶栏把手）走同一个方法：响应式回写 + 事件都在里面，
   外壳不必也不该自己碰 responsiveMode —— 两份真相的警告依旧成立 */
defineExpose({ scrollActiveIntoView, toggleMode });
</script>
