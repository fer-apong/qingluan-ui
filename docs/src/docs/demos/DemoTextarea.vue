<template>
  <!-- 默认 · 4 行 -->
  <UiTextarea
    v-if="variant === 'md'"
    v-model="a"
    label="咨询内容"
    placeholder="请描述您的需求，例如：想了解适合中小团队的项目协作方案"
  />

  <!-- 少行数 -->
  <UiTextarea
    v-else-if="variant === 'rows-2'"
    v-model="b"
    label="简短说明"
    :rows="2"
    placeholder="一两句话即可"
  />

  <!-- 多行数 -->
  <UiTextarea
    v-else-if="variant === 'rows-8'"
    v-model="c"
    label="详细描述"
    :rows="8"
    placeholder="可以把背景、目标、约束都写在这里"
  />

  <!-- 带字数限制 -->
  <UiTextarea
    v-else-if="variant === 'maxlength'"
    v-model="d"
    label="备注"
    :maxlength="200"
    hint="选填，最多 200 字"
  />

  <!-- 只显示计数，不限制 -->
  <UiTextarea v-else-if="variant === 'count'" v-model="e" label="反馈" show-count hint="不限制字数" />

  <!-- 错误态 -->
  <UiTextarea
    v-else-if="variant === 'error'"
    v-model="f"
    label="留言"
    required
    error="内容不能为空"
    placeholder="请描述您的需求"
  />

  <!-- 禁用 -->
  <UiTextarea
    v-else-if="variant === 'disabled'"
    v-model="g"
    label="处理意见"
    disabled
    hint="归档后不可修改"
  />

  <!-- 只读 -->
  <UiTextarea
    v-else-if="variant === 'readonly'"
    v-model="h"
    label="合同摘要"
    readonly
    hint="只读，可选中复制"
  />
</template>

<script setup lang="ts">
import { ref } from "vue";
import { UiTextarea } from "@/vue";

/* ============================================================
   UiTextarea 演示岛（单形式）
   ------------------------------------------------------------
   每种外观是一个独立演示岛，由 index.ts 按 variant 注册 ——
   这样「① 外观」能做到「左演示 + 右代码」成对出现。

   ⚠️ 新增形式时同步改三处：模板、variant 取值、index.ts 的注册名。
   ============================================================ */

withDefaults(
  defineProps<{
    variant?:
      | "md"
      | "rows-2"
      | "rows-8"
      | "maxlength"
      | "count"
      | "error"
      | "disabled"
      | "readonly";
  }>(),
  { variant: "md" },
);

const a = ref("");
const b = ref("");
const c = ref("");
const d = ref("希望了解交付周期");
const e = ref("");
const f = ref("");
const g = ref("已确认，按方案 B 执行。");
const h = ref("本合同自双方签字盖章之日起生效，有效期为一年。");
</script>
