<template>
  <!-- 触发器：元素类型由 as 决定，所有透传属性（class、aria-* 等）落到它上面。
       ⚠️ 必须显式 v-bind="$attrs" 并关掉自动继承：本组件有触发器与
          Teleport 两个根节点，Vue 的自动透传在 fragment 根上会失效并
          打一条 Extraneous non-props attributes 警告 —— 加上 class 也
          落不到触发器上。显式透传放在前面，构造器自己的 aria-* 覆盖同名属性。

       ⚠️ 默认是 <button>，但不能写死：使用方的触发器内容里可能已经有
          自己的按钮（UiMultiSelect 的「移除标签」×），套在 <button> 里
          就是嵌套按钮 —— 非法 HTML，浏览器解析行为不可预测。
          这类场景传 as="div"。 -->
  <component
    :is="as"
    ref="triggerEl"
    v-bind="$attrs"
    :type="as === 'button' ? 'button' : undefined"
    :role="as === 'button' ? undefined : 'button'"
    :tabindex="as === 'button' ? undefined : 0"
    :disabled="as === 'button' ? disabled : undefined"
    :aria-disabled="as !== 'button' && disabled ? 'true' : undefined"
    :aria-expanded="open"
    :aria-haspopup="hasItems || role === 'menu' ? 'menu' : role === 'dialog' ? 'dialog' : undefined"
    :aria-controls="panelId"
    @click="onTriggerClick"
    @keydown="onTriggerKeydown"
  >
    <slot name="trigger" />
  </component>

  <Teleport to="body">
    <div
      v-if="open"
      :id="panelId"
      ref="floatingEl"
      :class="panelClass"
      :role="panelRole"
      :data-side="side"
      :style="floatingStyles"
      tabindex="-1"
      @keydown="onPanelKeydown"
      @click="handlePanelClick"
    >
      <!-- items 给了就由组件渲染菜单项：图标列、对齐、禁用、链接项
           都由组件保证。没给就走默认插槽（任意内容，行为与以前一致）。 -->
      <template v-if="hasItems">
        <template v-for="entry in renderEntries" :key="entry.key">
          <hr
            v-if="entry.kind === 'divider'"
            class="dropdown__divider"
            role="separator"
          />

          <div
            v-else-if="entry.kind === 'group'"
            class="dropdown__group"
            role="group"
            :aria-label="entry.label"
          >
            <div class="dropdown__label" aria-hidden="true">{{ entry.label }}</div>
            <component
              :is="child.href ? 'a' : 'button'"
              v-for="child in entry.children"
              :key="child.key"
              :class="child.class"
              :href="child.href"
              :type="child.href ? undefined : 'button'"
              :role="child.role"
              :aria-disabled="child.disabled || undefined"
              :disabled="child.href ? undefined : child.disabled || undefined"
              :tabindex="child.disabled ? -1 : undefined"
              @click="onItemClick(child, $event)"
            >
              <span v-if="iconColumn" class="dropdown__icon" aria-hidden="true">
                <UiIcon v-if="child.icon" :name="child.icon!" :size="16" />
              </span>
              <span class="dropdown__text">
                <slot :name="`item-${child.key}`" :item="child.source">{{ child.label }}</slot>
              </span>
            </component>
          </div>

          <component
            :is="asLeaf(entry).href ? 'a' : 'button'"
            v-else
            :class="asLeaf(entry).class"
            :href="asLeaf(entry).href"
            :type="asLeaf(entry).href ? undefined : 'button'"
            :role="asLeaf(entry).role"
            :aria-disabled="asLeaf(entry).disabled || undefined"
            :disabled="asLeaf(entry).href ? undefined : asLeaf(entry).disabled || undefined"
            :tabindex="asLeaf(entry).disabled ? -1 : undefined"
            @click="onItemClick(asLeaf(entry), $event)"
          >
            <span v-if="iconColumn" class="dropdown__icon" aria-hidden="true">
              <UiIcon v-if="asLeaf(entry).icon" :name="asLeaf(entry).icon!" :size="16" />
            </span>
            <span class="dropdown__text">
              <slot :name="`item-${asLeaf(entry).key}`" :item="asLeaf(entry).source">{{ asLeaf(entry).label }}</slot>
            </span>
          </component>
        </template>
      </template>

      <slot v-else />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue";
import { autoUpdate, flip, offset, shift, size, useFloating } from "@floating-ui/vue";
import { useDismiss } from "../composables/useDismiss";
import UiIcon from "./UiIcon.vue";

defineOptions({ inheritAttrs: false });

/* ============================================================
   UiPopover —— 通用浮层（下拉、气泡、菜单）
   ---------------------------------------------------------
   定位交给 @floating-ui/vue。它解决的是我们文档里记录过的坑：
   锚点贴视口下缘时向下展开会跑出屏幕。

   中间件：
     offset  间距
     flip    空间不足时翻到另一侧
     shift   横向超出视口时往里推
     size    可用空间不足时压 max-height（而非溢出）

   两种内容模式：
     · items 给了 → 组件渲染菜单项（图标列对齐、禁用、链接项、
       分组、分隔线都由组件保证）
     · items 没给 → 默认插槽，任意内容（和以前一样）

   ⚠️ placement 默认 auto —— 由 flip 决定实际方向。
      写死 'bottom' 只是「首选底部」，flip 仍会在放不下时改向。
      想完全不翻转就传 flip: false。
      四个方向 × 三种对齐 = 12 个值全部可用：
        bottom-start / bottom / bottom-end
        top-start    / top    / top-end
        left-start   / left   / left-end
        right-start  / right  / right-end
      （不带后缀的那个就是 center）

   ⚠️ start / end 在上下方向指**横向**对齐，在左右方向指**纵向**对齐。
      同一组词在两个方向上是两个轴，写文档时务必分开说。

   无障碍：
     role="menu" 时支持 ↑↓ 在菜单项之间移动、Home/End 跳首尾。
     不做嵌套子菜单 —— 菜单只一层。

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

/** 菜单项角色。默认 menuitem */
export type PopoverItemRole = "menuitem" | "menuitemradio" | "menuitemcheckbox";

export interface PopoverItem {
  /**
   * 可省略。写出来只是为了在「项 / 分隔线 / 分组」三种数据混排时
   * 让类型收窄有依据 —— 省略时也按普通项处理。
   */
  type?: "item";
  key: string;
  label: string;
  /**
   * Tabler 图标名。
   * **只要有一项带图标，整列都会留出图标位**，没图标的项只是空位 ——
   * 这样所有标签的左边缘才对得齐。
   */
  icon?: string;
  disabled?: boolean;
  /** 危险操作（删除等），红字 */
  danger?: boolean;
  /** 有值时渲染成 <a>，没有渲染成 <button>。链接项不拦截导航 */
  href?: string;
  /** 菜单项角色，默认 menuitem。勾选型菜单用 menuitemradio / menuitemcheckbox */
  role?: PopoverItemRole;
}

export interface PopoverDivider {
  type: "divider";
  key?: string;
}

export interface PopoverGroup {
  type: "group";
  key?: string;
  label: string;
  items: PopoverItem[];
}

export type PopoverEntry = PopoverItem | PopoverDivider | PopoverGroup;

/** 触发器元素。默认 button；触发内容里已经有按钮时必须换掉 */
export type PopoverTriggerAs = "button" | "div" | "span";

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
     * 不传则完全不设上限，交给视口。
     */
    maxHeight?: number;
    /** 面板语义：menu 会带 role="menu" 与方向键导航 */
    role?: "menu" | "dialog" | "none";
    /** 受控打开状态（可选）。不传则组件自管 */
    modelValue?: boolean;
    /** 触发器元素类型。默认 button */
    as?: PopoverTriggerAs;
    /** 禁用整个浮层：不响应点击，面板不打开 */
    disabled?: boolean;
    /** 菜单数据。传了就由组件渲染菜单项，忽略默认插槽 */
    items?: PopoverEntry[];
  }>(),
  {
    placement: "auto",
    offset: 8,
    flip: true,
    shift: true,
    maxHeight: undefined,
    role: "none",
    modelValue: undefined,
    as: "button",
    disabled: false,
    items: undefined,
  },
);

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  /** 点了某个菜单项（禁用项不触发）。链接项在导航前触发 */
  select: [key: string, item: PopoverItem];
}>();

const triggerEl = ref<HTMLElement | null>(null);
const floatingEl = ref<HTMLElement | null>(null);
const panelId = useId();
const internalOpen = ref(false);

const open = computed(() => props.modelValue ?? internalOpen.value);
const hasItems = computed(() => Array.isArray(props.items) && props.items.length > 0);

/* items 模式下默认就是菜单语义 —— 让使用方少写一个 role，
   也避免「渲染了 menuitem 但面板是 role=none」这种不一致。 */
const panelRole = computed(() => {
  if (props.role !== "none") return props.role;
  return hasItems.value ? "menu" : undefined;
});

const panelClass = computed(() =>
  hasItems.value || props.role === "menu" ? "dropdown__panel" : "popover",
);

/** 只要有一项带图标，就为整列留出图标位 —— 否则「有的有图标、有的没有」
    时标签左边缘参差不齐，这是菜单里最常见的对齐问题。 */
const iconColumn = computed(() =>
  hasItems.value && collectIcons(props.items ?? []).some(Boolean),
);

function collectIcons(entries: PopoverEntry[]): Array<string | undefined> {
  const out: Array<string | undefined> = [];
  for (const entry of entries) {
    if (entry.type === "divider") continue;
    if (entry.type === "group") {
      for (const child of entry.items) out.push(child.icon);
      continue;
    }
    out.push(entry.icon);
  }
  return out;
}

/* ---------- 渲染模型 ----------
   类型收窄在模板里做不干净：PopoverEntry 是联合类型，`v-if="entry.type === …"`
   在模板的表达式上下文里经常收不到正确的分支（会收成 never）。
   所以在脚本里先归一化成「带 kind 判别字段的渲染列表」，模板只认 kind。
   顺带把 class / role / key 的默认值在这里算好，模板里不再写兜底。 */
interface RenderItem {
  kind: "item";
  key: string;
  label: string;
  icon?: string;
  href?: string;
  disabled: boolean;
  role: PopoverItemRole;
  class: string;
  source: PopoverItem;
}

type RenderEntry =
  | RenderItem
  | { kind: "divider"; key: string }
  | { kind: "group"; key: string; label: string; children: RenderItem[] };

function toRenderItem(item: PopoverItem, fallbackKey: string): RenderItem {
  return {
    kind: "item",
    key: item.key ?? fallbackKey,
    label: item.label,
    icon: item.icon,
    href: item.href,
    disabled: Boolean(item.disabled),
    role: item.role ?? "menuitem",
    class: ["dropdown__item", item.danger ? "dropdown__item--danger" : ""]
      .filter(Boolean)
      .join(" "),
    source: item,
  };
}

/** 模板里 v-else 分支拿不到联合类型的收窄，统一从这个入口取叶子项。
    运行时它只会被「非 divider / 非 group」的分支调用。 */
function asLeaf(entry: RenderEntry): RenderItem {
  return entry as RenderItem;
}

const renderEntries = computed<RenderEntry[]>(() => {
  const list = props.items ?? [];
  return list.map((entry, index) => {
    if (entry.type === "divider") {
      return { kind: "divider", key: entry.key ?? `divider-${index}` };
    }
    if (entry.type === "group") {
      return {
        kind: "group",
        key: entry.key ?? `group-${index}`,
        label: entry.label,
        children: entry.items.map((child, childIndex) =>
          toRenderItem(child, `${index}-${childIndex}`),
        ),
      };
    }
    return toRenderItem(entry, String(index));
  });
});

function setOpen(value: boolean): void {
  if (value && props.disabled) return;
  internalOpen.value = value;
  emit("update:modelValue", value);
}

function toggle(): void {
  if (props.disabled) return;
  setOpen(!open.value);
}

/** floating-ui 的 placement 不接受 "auto"，映射成 preferred + flip */
const floatingPlacement = computed(() =>
  props.placement === "auto" ? "bottom" : props.placement,
);

const { floatingStyles, placement: resolvedPlacement } = useFloating(
  triggerEl,
  floatingEl,
  {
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
  },
);

/* 实际落在哪一侧 —— 进场动画按它决定从哪个方向位移。
   用解析后的方向而不是首选方向：flip 翻转过之后动画要跟着翻。 */
const side = computed(() => (resolvedPlacement.value ?? "bottom").split("-")[0]);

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
  if (panelRole.value === "menu") {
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
     只认 [role=menuitem] 会让单选项菜单无法用方向键移动。
     禁用的项排除在外：焦点落在点不动的项上等于让用户卡住。 */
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

/* ---------- 触发器事件 ---------- */

function onTriggerClick(): void {
  toggle();
}

/** 非 button 的触发器要自己接管键盘：Enter / Space 等于点击，↓ 直接展开。
 *  button 原生就会把 Enter/Space 转成 click，这里只补 ↓。 */
function onTriggerKeydown(event: KeyboardEvent): void {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    setOpen(true);
    return;
  }
  if (props.as === "button") return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    toggle();
  }
}

/* ---------- 面板事件 ---------- */

function onPanelKeydown(event: KeyboardEvent): void {
  /* Esc 与面板语义无关：里面任何内容按下 Esc 都关闭并把焦点还给触发器。
     插槽模式（如侧栏 mini 浮层）同样适用 —— 面板随 v-if 移除后焦点会落到
     body，键盘用户得从页面开头重新 Tab。
     重复的 setOpen(false) 是幂等的。 */
  if (event.key === "Escape") {
    event.preventDefault();
    void closeAndRestore();
    return;
  }

  if (panelRole.value !== "menu") return;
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
    default:
      break;
  }
}

/** 点菜单项：先发 select，再关闭。
 *
 * 链接项（href）不 preventDefault —— 关闭面板不妨碍浏览器完成导航。 */
function onItemClick(item: PopoverItem, event: MouseEvent): void {
  if (item.disabled) {
    /* 禁用项不该有反应。链接项也要拦住默认跳转。 */
    event.preventDefault();
    return;
  }
  emit("select", item.key, item);
  void closeAndRestore();
}

/** 插槽模式（没有 items）下的点击：命中菜单项就关闭。
    items 模式下这条不会命中 —— 点击已由 onItemClick 处理。 */
function handlePanelClick(event: MouseEvent): void {
  if (hasItems.value) return;
  const target = (event.target as HTMLElement | null)?.closest(
    '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]',
  );
  if (target) void closeAndRestore();
}

defineExpose({ open, close: () => setOpen(false) });
</script>
