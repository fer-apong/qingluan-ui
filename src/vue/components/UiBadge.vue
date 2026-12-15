<template>
  <span
    class="tag"
    :class="[
      tone === 'neutral' ? '' : `tag--${tone}`,
      variant === 'outline' ? 'tag--outline' : '',
    ]"
  >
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

   两种形态（variant）：
     soft（默认） 语义浅底 + 语义色文字 —— 现状，零回归
     outline      透明底 + currentColor 描边 —— 列表里大量重复的
                  状态用它：正常态安静下来，异常态靠语义色可辨
                  （shadcn-admin 对齐，2026-12-15 裁定）。
   图标 + 文字直接放默认插槽组合（图标用语义色 currentColor 自动
   跟随 tone），组件不为图标单独加 API。

   ⚠️ 状态必须带文字。标签的色彩只是辅助信号 —— 红绿色盲分不出
      成功与错误两档底色，读到的信息要落在文字上。
   ============================================================ */

export type BadgeTone = "neutral" | "brand" | "success" | "warning" | "error" | "info";
export type BadgeVariant = "soft" | "outline";

withDefaults(
  defineProps<{
    /** 语义语气。neutral 默认灰；brand 随主色变（用于「属于当前
        品牌」的中性强调）；其余四档是固定语义色 */
    tone?: BadgeTone;
    /** 文字；也可用默认插槽 */
    text?: string;
    /** 形态。soft = 语义浅底（默认）；outline = 透明底 + 同色描边 */
    variant?: BadgeVariant;
  }>(),
  { tone: "neutral", text: "", variant: "soft" },
);
</script>
