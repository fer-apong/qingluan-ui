<template>
  <span
    v-if="dot || text !== ''"
    class="count-badge"
    :class="[`count-badge--${tone}`, { 'count-badge--dot': dot }]"
  >
    <template v-if="!dot">{{ text }}<slot /></template>
  </span>
</template>

<script setup lang="ts">
import { computed } from "vue";

/* ============================================================
   UiCountBadge —— 计数角标
   ------------------------------------------------------------
   未读数、待办数这类「必须一眼看见」的强提示。与「状态标签」
   （UiBadge）是两个东西：标签是状态分类，soft/outline 浅底深字、
   安静；角标是警报——恒为高饱和警示红 + 白字，双模式同值。

   ⚠️ 底色走固定令牌 --badge-count-bg，不引用语义 main：语义色在
      深色会被生成器提亮成浅色（那是为「深色块上的可读文字」服务的），
      白字压提亮红只剩 ~1.8:1，角标就闷成粉块。

   ⚠️ 本体是行内胶囊、不带绝对定位。叠在图标右上角的定位壳由
      使用方提供；行内用法（页签、菜单项）直接放。

   tone 双档：
     danger（默认） 警示红底白字——铃铛未读这类
     neutral        中性灰底——页签/菜单里成排的安静计数
                    （全刷成红就是噪音；红只留给真正要喊人的那个）

   默认插槽进胶囊但视觉隐藏的内容——典型是读屏补单位
   （<span class="u-sr-only"> 项</span>），读屏念「3 项」而非干巴巴「3」。
   ============================================================ */

const props = withDefaults(
  defineProps<{
    /** 计数值；字符串原样显示。空串不渲染。dot 模式下不需要传 */
    value?: number | string;
    /** 截断上限：数值超过时显示「{max}+」。默认不截断——页签/侧栏
        的精确计数（128 项）不能糊成 99+；通知场景显式传 :max="99" */
    max?: number;
    /** danger = 警示红（默认）；neutral = 中性灰（成排的安静计数） */
    tone?: "danger" | "neutral";
    /** 纯点形态：8px 圆点，无数字。「有新的东西」的存在提示——
        数量不重要时用它（页签新消息提示），点本体仍不带定位，
        叠到文字右上角的定位壳由使用方给 */
    dot?: boolean;
  }>(),
  { max: undefined, tone: "danger", dot: false },
);

const text = computed(() => {
  if (typeof props.value === "number" && props.max !== undefined && props.value > props.max) {
    return `${props.max}+`;
  }
  return String(props.value ?? "");
});
</script>
