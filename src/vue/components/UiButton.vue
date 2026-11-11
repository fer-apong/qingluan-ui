<template>
  <component
    :is="href ? 'a' : 'button'"
    class="btn"
    :class="classes"
    :type="href ? undefined : type"
    :href="href || undefined"
    :role="href && disabled ? 'link' : undefined"
    :aria-disabled="href && disabled ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    :aria-label="iconOnly ? label : undefined"
    :title="iconOnly ? title || label : undefined"
    :disabled="!href && disabled ? true : undefined"
  >
    <!-- 前置图标：内置名走 UiIcon，任意 SVG 走 #icon 插槽 -->
    <slot v-if="$slots.icon" name="icon" />
    <UiIcon v-else-if="icon" class="btn__icon" :name="icon" :size="iconPx" />

    <!-- ⚠️ 文字必须包一层：加载态要把文字单独设成透明，不能给整个按钮设 ——
         那会连带把 ::after 的转圈颜色也设成透明。
    ⚠️ 没有默认插槽时**整个 span 都不渲染**。空 span 宽度为 0，但 .btn 有
         gap: 8px —— 它照样参与 flex 排布，于是纯图标按钮的内容宽变成
         图标 + 8px 间隙，居中后图标左偏 4px（实测 左 8 / 右 16）。 -->
    <span v-if="$slots.default" class="btn__label"><slot /></span>

    <UiIcon v-if="trailingIcon" class="btn__icon" :name="trailingIcon" :size="iconPx" />
  </component>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";
import UiIcon from "./UiIcon.vue";

/* ============================================================
   UiButton —— 带文字的按钮
   ---------------------------------------------------------
   与 UiIconButton 的分工是硬的，不是偏好：
     UiIconButton  label 必填、无插槽、图标恒 20px  —— 工具条上的纯图标
     UiButton      有文字、有插槽、图标随档位      —— 页面上的动作

   ⚠️ 两者是**两个组件**，不许合并。合并后 label 变成可选、插槽变成可选，
      于是「有时生效」：纯图标时忘给 label 不会报错，只是读屏用户点不到。
      分开时类型层面就挡住了。

   尺寸与色调与 UiIconButton 对齐（AGENTS.md 的约定）：
     size  sm / md / lg       ← IconButton 只有 sm / md
     tone  primary / secondary / outline / text / danger / ghost
                              ← IconButton 只有 neutral / danger
   IconButton 的 neutral 对应这里的 secondary（同为中性面），danger 同名同色。
   差异来自定位：工具条只需要「中性」与「危险」，页面动作要表达层级。

   ⚠️ 默认 tone 是 secondary，不是 primary。一页只该有一个主操作
      （见「页面形态」页第 07 节）；默认给 primary 会让每个顺手写的按钮
      都变成主色，主次层级立刻失效。

   ⚠️ 有 href 时渲染 <a>，此时 disabled 只能靠 aria-disabled ——
      <a> 没有 disabled 属性。点击与指针由 .btn--disabled-link 拦掉。

   ⚠️ 这里不用 withDefaults。14 个 prop（含两个字面量联合）一起过
      withDefaults 会让 TS 展开成一个无法表示的交叉联合
      （TS2590: union type is too complex）。改用运行时默认值，
      类型仍然完整，只是默认值写在组件选项里。
   ============================================================ */

const props = defineProps({
  /** 色调。默认 secondary —— 主操作必须显式写 primary */
  tone: {
    type: String as () => "primary" | "secondary" | "outline" | "text" | "danger" | "ghost",
    default: "secondary",
  },
  /** 尺寸，与输入框同源：sm 32 / md 40 / lg 48（触摸设备提到 44） */
  size: { type: String as () => "sm" | "md" | "lg", default: "md" },
  /** 前置图标名，与 UiIcon 的 name 同一套。任意 SVG 用 #icon 插槽 */
  icon: { type: String, default: "" },
  /** 后置图标（箭头、外链这类方向性图标） */
  trailingIcon: { type: String, default: "" },
  /** 图标尺寸。不传时随档位取：sm/md → 16，lg → 20。取值与 UiIcon 同一组 */
  iconSize: { type: Number as () => 16 | 20 | 24 | 32 | 48, default: undefined },
  /** 提交中：转圈、拦截点击，读屏念「忙碌」 */
  loading: { type: Boolean, default: false },
  /** 占满整行 */
  block: { type: Boolean, default: false },
  /** 胶囊形（筛选、标签切换场景） */
  pill: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  /** 渲染成链接。给了它就是 <a>，导航走浏览器原生 */
  href: { type: String, default: "" },
  /** 原生 type，默认 button —— 避免在 <form> 里误触发提交 */
  type: { type: String as () => "button" | "submit" | "reset", default: "button" },
  /** 纯图标时的可访问名称。有文字时不用传，名称来自文字 */
  label: { type: String, default: "" },
  /** 纯图标时的悬停提示；不传则取 label */
  title: { type: String, default: "" },
});

const slots = useSlots();

/* 纯图标模式：没有默认插槽内容。这时 label 才有意义 ——
   有文字时名称来自文字，再叠 aria-label 会让读屏念两遍。 */
const iconOnly = computed(() => !slots.default && Boolean(props.icon || slots.icon));

const iconPx = computed<16 | 20 | 24 | 32 | 48>(() => {
  if (props.iconSize) return props.iconSize;
  return props.size === "lg" ? 20 : 16;
});

/* 色调 / 尺寸到类名的显式映射。
   ⚠️ 不用 `btn--${tone}` 模板字符串：tone 是六元联合，模板字符串会让
      TS 展开成巨大的交叉联合。显式映射后类型是有限字面量。 */
const TONE_CLASS = {
  primary: "btn--primary",
  secondary: "btn--secondary",
  outline: "btn--outline",
  text: "btn--text",
  danger: "btn--danger",
  ghost: "btn--ghost",
} as const;

const SIZE_CLASS = { sm: "btn--sm", md: "", lg: "btn--lg" } as const;

const classes = computed(() => [
  TONE_CLASS[props.tone],
  SIZE_CLASS[props.size],
  props.block ? "btn--block" : "",
  props.pill ? "btn--pill" : "",
  props.loading ? "btn--loading" : "",
  iconOnly.value ? "btn--icon" : "",
  props.href && props.disabled ? "btn--disabled-link" : "",
]);
</script>
