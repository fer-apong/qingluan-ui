<template>
  <button
    :type="type"
    class="icon-btn"
    :class="{
      'icon-btn--sm': size === 'sm',
      'icon-btn--danger': tone === 'danger',
    }"
    :aria-label="label"
    :disabled="disabled || undefined"
  >
    <UiIcon :name="icon" :size="20" :brand="brand" :filled="filled" />
  </button>
</template>

<script setup lang="ts">
import UiIcon from "./UiIcon.vue";
import type { BuiltinIconName } from "../../icons/data.generated";

/* ============================================================
   UiIconButton —— 纯图标按钮
   ------------------------------------------------------------
   图标本身 20px 太小，必须包一层可点区域。没有这一层时，
   调用方每次都要手写 <button class="icon-btn" aria-label>
   再塞一个 <UiIcon> —— 三行标记、两个易漏点（type 漏了会在
   表单里触发提交，aria-label 漏了读屏只会念「按钮」）。

   本组件把这两件事收进属性：
     · type 默认 "button" —— 不会被误当成提交按钮
     · label 必填 —— 类型层面就不允许静默的纯图标按钮

   ⚠️ label 必填不是麻烦，是约束。图标按钮没有可见文字，
      可访问名称只能来自 aria-label；漏了就是读屏用户点不到。
      旁边已经有文字时不应该用它 —— 那种情况用 .btn + 图标。

   ⚠️ 图标永远 20px，不跟随 size。size 只改按钮盒子
      （40 / 32），图标尺寸在两者里都是 20 —— 切档时图标
      视觉重量保持一致，只有点击区域变小。

   外观走发布类 .icon-btn / --sm / --danger，与直接用 CSS 的
   结果完全一致，没有额外样式层。
   ============================================================ */

withDefaults(
  defineProps<{
    /** 图标名，与 UiIcon 的 name 同一套。内置名有类型提示，自注册的直接写 */
    icon: BuiltinIconName | (string & {});
    /** 可访问名称，必填。没有可见文字时它是唯一的名称来源 */
    label: string;
    /** 按钮盒子尺寸，不影响图标本身（恒为 20px） */
    size?: "md" | "sm";
    /** neutral 中性；danger 用于删除等破坏性操作 */
    tone?: "neutral" | "danger";
    /** 图标来自品牌库（填充路径） */
    brand?: boolean;
    /** Tabler 的实心变体 */
    filled?: boolean;
    disabled?: boolean;
    /** 原生 type，默认 button，避免在表单里误提交 */
    type?: "button" | "submit" | "reset";
  }>(),
  {
    size: "md",
    tone: "neutral",
    brand: false,
    filled: false,
    disabled: false,
    type: "button",
  },
);
</script>
