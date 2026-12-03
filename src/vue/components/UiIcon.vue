<template>
  <svg
    class="icon"
    :class="[`icon--${size}`, { 'icon--filled': isFilled }]"
    :viewBox="icon.viewBox"
    :aria-hidden="label ? undefined : 'true'"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :style="showStrokeWidth ? { strokeWidth: String(strokeWidth) } : undefined"
    xmlns="http://www.w3.org/2000/svg"
    v-html="icon.body"
  />
</template>

<script setup lang="ts">
import { computed, watchEffect } from "vue";
import { getIcon } from "../composables/useIconRegistry";
import type { BuiltinIconName } from "../../icons/data.generated";

/* ============================================================
   UiIcon —— 图标
   ─────────────────────────────────────────────────────────
   图标数据来自 src/icons/data.generated.ts，由
   scripts/build-icon-data.mjs 从两套 sprite 生成。自注册的图标
  通过 registerIcons() 进同一张表，查找方式完全一样。

   ⚠️ 为什么把符号内容直接渲染进 DOM，而不是 <use href="…#id">：
      · 库构建时资源被内联成 data URI，而 <use href="data:…#id">
        取不到 symbol —— 实测 bbox 恒为 0×0，图标静默消失
      · 跨文档 fragment 在部分浏览器上支持不稳定
      · <use> 要求使用方把 sprite 文件部署到某个可访问路径，
        组件就做不到「引进来就能用」
   内联渲染同时避开这三点，也不需要任何运行时配置或复制文件。

   代价是图标数据进了 JS 包（约 150 KB 原始），换来的是一条
   最重要的可用性保证：import 就能用。

   描边粗细由 CSS 控制（.icon 1.5 / .icon--48 1.25）：
   生成数据时已剥掉 sprite 里写死的 stroke-width，否则会压过 CSS。

   ⚠️ 填充图标自动识别。默认 .icon 是 fill:none + stroke:currentColor，
      把填充路径按描边渲染会多描一圈边。判定规则：标记里有
      fill="currentColor" 且完全不含 stroke= 。内置的 9 个 -filled
      变体全部命中，330 个线性图标零误判。想在填充路径上强制描边时
      显式传 :filled="false"。

   SSR：纯渲染，无浏览器 API。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 图标名：界面图标用 Tabler 名（'search'），品牌用 Simple Icons 名（'github'） */
    name: BuiltinIconName | (string & {});
    /** 尺寸，对应 .icon--16 / 20 / 24 / 32 / 48 */
    size?: 16 | 20 | 24 | 32 | 48;
    /** 是否品牌 logo（从品牌表查找） */
    brand?: boolean;
    /** 强制按填充渲染。不传时按标记自动判断 */
    filled?: boolean;
    /** 可访问名称。只有图标没有文字时必传，否则读屏软件会跳过 */
    label?: string;
    /** 自定义描边粗细。默认 1.5；48px 大图标建议 1.25 */
    strokeWidth?: number;
  }>(),
  { size: 20, brand: false, filled: undefined, label: "", strokeWidth: undefined },
);

const icon = computed(() => {
  /* 名字写错时返回空字符串：页面上是一个空位，不报错也不崩。 */
  return getIcon(props.name, { brand: props.brand }) ?? { body: "", viewBox: "0 0 24 24" };
});

/* 填充路径没有描边可调 —— 传了 strokeWidth 也不该生效 */
const isFilled = computed(() => {
  if (props.filled !== undefined) return props.filled;
  return (
    icon.value.body.includes('fill="currentColor"') && !icon.value.body.includes("stroke=")
  );
});

const showStrokeWidth = computed(
  () => !isFilled.value && typeof props.strokeWidth === "number",
);

/* 名字查不到时警告一次。默认行为是渲染空白，没有这行日志的话
   拼错和「这个图标本来就这样」在页面上完全一样。 */
const warned = new Set<string>();
watchEffect(() => {
  if (icon.value.body || warned.has(props.name)) return;
  warned.add(props.name);
  console.warn(
    `[ui-standards] 图标 "${props.name}" 未找到${props.brand ? "（brand 表）" : ""}，` +
      `渲染为空。内置图标名见 UiIcon 类型提示或 listIcons()。`,
  );
});
</script>
