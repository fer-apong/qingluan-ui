<template>
  <span class="tag" :class="tone === 'neutral' ? '' : `tag--${tone}`">
    <slot>{{ text }}</slot>
  </span>
</template>

<script setup lang="ts">
/* ============================================================
   UiBadge —— 状态标签
   ---------------------------------------------------------
   状态列的彩色小标签（Active / 待审 / 驳回这类）。样式直接用
   Foundation 的 .tag 类 —— 颜色系统只有一套：语义四档「底用 bg
   档、字用 text 档」（白字压 main 在警告档只有 3.70:1，不达标，
   见颜色页），组件不做第二套配色。

   ⚠️ 状态必须带文字。标签的色彩只是辅助信号 —— 红绿色盲分不出
      成功与错误两档底色，读到的信息要落在文字上。
   ============================================================ */

export type BadgeTone = "neutral" | "brand" | "success" | "warning" | "error" | "info";

withDefaults(
  defineProps<{
    /** 语义语气。neutral 默认灰；brand 随主色变（用于「属于当前
        品牌」的中性强调）；其余四档是固定语义色 */
    tone?: BadgeTone;
    /** 文字；也可用默认插槽 */
    text?: string;
  }>(),
  { tone: "neutral", text: "" },
);
</script>
