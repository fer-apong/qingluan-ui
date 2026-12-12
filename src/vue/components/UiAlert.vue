<template>
  <div class="alert" :class="`alert--${tone}`" :role="tone === 'error' ? 'alert' : 'status'">
    <UiIcon
      v-if="!noIcon"
      class="alert__icon"
      :name="icon || TONE_ICON[tone]"
      :size="16"
      aria-hidden="true"
    />
    <div class="alert__body">
      <p v-if="title || $slots.title" class="alert__title">
        <slot name="title">{{ title }}</slot>
      </p>
      <div class="alert__text">
        <slot>{{ text }}</slot>
      </div>
    </div>
    <div v-if="$slots.actions" class="alert__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup lang="ts">
import UiIcon from "./UiIcon.vue";

/* ============================================================
   UiAlert —— 行内提示
   ---------------------------------------------------------
   页面内的常驻提示（表单提交失败、系统通知横幅）。与 UiToast
   的分工：toast 是「操作后的即时反馈」，自己会消失；alert 是
   「页面状态的一部分」，停在原地直到情况变化 —— 错误摘要、
   需要用户处理的事项用 alert，保存成功用 toast。

   读屏语义按语气分两档：
     · error → role="alert"（assertive，立即打断播报 —— 出错
       是用户必须马上知道的事）
     · 其余  → role="status"（polite，等当前播报结束再说）

   图标按语气自动给，icon 换、noIcon 去掉。颜色配对沿用语义
   四档的既定口径：底用 bg 档、字用 text 档（已校验 ≥4.5:1）。
   ============================================================ */

export type AlertTone = "info" | "success" | "warning" | "error";

const props = withDefaults(
  defineProps<{
    /** 语气。error 用打断式播报，其余三档是礼貌播报 */
    tone?: AlertTone;
    /** 标题；也可用 #title 插槽 */
    title?: string;
    /** 正文；也可用默认插槽 */
    text?: string;
    /** 自定义图标（Tabler 图标名）。不传按语气自动给 */
    icon?: string;
    /** 不渲染图标 */
    noIcon?: boolean;
  }>(),
  { tone: "info", title: "", text: "", icon: "", noIcon: false },
);

const TONE_ICON: Record<AlertTone, string> = {
  info: "info-circle",
  success: "circle-check",
  warning: "alert-triangle",
  error: "circle-x",
};
</script>
